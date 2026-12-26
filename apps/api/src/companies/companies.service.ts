import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  buildPaginatedResponse,
  PaginationQueryDto,
} from '../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateCompanyDto, CreatePracticeSlotDto } from './dto/company.dto';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(
    query: PaginationQueryDto & { verifiedOnly?: boolean; practicePeriodId?: string },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.CompanyWhereInput = {
      isActive: true,
      ...(query.verifiedOnly ? { isVerified: true } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { industry: { contains: query.search, mode: 'insensitive' } },
              { tin: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        include: {
          practiceSlots: {
            where: {
              isActive: true,
              ...(query.practicePeriodId
                ? { practicePeriodId: query.practicePeriodId }
                : {}),
            },
            include: {
              department: { select: { id: true, code: true, nameUz: true } },
              practicePeriod: { select: { id: true, nameUz: true, academicYear: true } },
            },
          },
        },
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }

  async createCompany(actor: AuthenticatedUser, dto: CreateCompanyDto) {
    const autoVerify =
      actor.role === Role.ADMIN || actor.role === Role.CAREER_CENTER;

    const company = await this.prisma.company.create({
      data: {
        ...dto,
        isVerified: autoVerify,
        isActive: true,
      },
    });

    await this.auditService.log({
      userId: actor.id,
      action: autoVerify ? 'CREATE_COMPANY' : 'PROPOSE_COMPANY',
      entityType: 'Company',
      entityId: company.id,
      newValues: { name: company.name, isVerified: company.isVerified },
    });

    return company;
  }

  async verifyCompany(actor: AuthenticatedUser, id: string, isVerified: boolean) {
    const company = await this.prisma.company.findUnique({ where: { id } });
    if (!company) throw new NotFoundException('Company not found');

    const updated = await this.prisma.company.update({
      where: { id },
      data: { isVerified },
    });

    await this.auditService.log({
      userId: actor.id,
      action: isVerified ? 'VERIFY_COMPANY' : 'UNVERIFY_COMPANY',
      entityType: 'Company',
      entityId: id,
    });

    return updated;
  }

  findSlots(practicePeriodId?: string, departmentId?: string) {
    return this.prisma.practiceSlot.findMany({
      where: {
        isActive: true,
        ...(practicePeriodId ? { practicePeriodId } : {}),
        ...(departmentId ? { departmentId } : {}),
      },
      include: {
        company: true,
        department: true,
        practicePeriod: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  createSlot(dto: CreatePracticeSlotDto) {
    return this.prisma.practiceSlot.create({
      data: {
        companyId: dto.companyId,
        practicePeriodId: dto.practicePeriodId,
        departmentId: dto.departmentId,
        titleUz: dto.titleUz,
        titleRu: dto.titleRu,
        titleEn: dto.titleEn,
        description: dto.description,
        quota: dto.quota,
        isActive: dto.isActive ?? true,
      },
      include: { company: true, department: true },
    });
  }
}
