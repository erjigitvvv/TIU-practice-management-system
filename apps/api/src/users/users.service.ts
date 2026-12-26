import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  buildPaginatedResponse,
  PaginationQueryDto,
} from '../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BulkImportUsersDto, CreateUserDto, UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(
    actor: AuthenticatedUser,
    query: PaginationQueryDto & {
      role?: Role;
      facultyId?: string;
      departmentId?: string;
    },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const scopedFilter: Prisma.UserWhereInput = {};
    if (actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId) {
      scopedFilter.departmentId = actor.departmentId;
    } else if (actor.role === Role.DEAN_OFFICE && actor.facultyId) {
      scopedFilter.facultyId = actor.facultyId;
    }

    const where: Prisma.UserWhereInput = {
      ...scopedFilter,
      ...(query.role ? { role: query.role } : {}),
      ...(query.facultyId && actor.role === Role.ADMIN
        ? { facultyId: query.facultyId }
        : {}),
      ...(query.departmentId &&
      (actor.role === Role.ADMIN || actor.role === Role.DEAN_OFFICE)
        ? { departmentId: query.departmentId }
        : {}),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' } },
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          middleName: true,
          phone: true,
          role: true,
          locale: true,
          isActive: true,
          telegramId: true,
          telegramUsername: true,
          facultyId: true,
          departmentId: true,
          companyId: true,
          faculty: { select: { id: true, code: true, nameUz: true } },
          department: { select: { id: true, code: true, nameUz: true } },
          company: { select: { id: true, name: true } },
          studentProfile: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }

  async listSupervisors(actor: AuthenticatedUser) {
    const where: Prisma.UserWhereInput = {
      role: Role.SUPERVISOR,
      isActive: true,
      ...(actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId
        ? { departmentId: actor.departmentId }
        : {}),
      ...(actor.role === Role.DEAN_OFFICE && actor.facultyId
        ? { facultyId: actor.facultyId }
        : {}),
    };

    return this.prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        departmentId: true,
        department: { select: { id: true, nameUz: true, code: true } },
        _count: { select: { supervisedApplications: true } },
      },
      orderBy: { lastName: 'asc' },
    });
  }

  async create(actor: AuthenticatedUser, dto: CreateUserDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException(`User with email ${email} already exists`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          middleName: dto.middleName?.trim(),
          phone: dto.phone?.trim(),
          role: dto.role,
          locale: dto.locale,
          facultyId: dto.facultyId,
          departmentId: dto.departmentId,
          companyId: dto.companyId,
        },
      });

      if (
        dto.role === Role.STUDENT &&
        dto.facultyId &&
        dto.departmentId &&
        dto.studentCode
      ) {
        await tx.studentProfile.create({
          data: {
            userId: user.id,
            studentCode: dto.studentCode.trim(),
            facultyId: dto.facultyId,
            departmentId: dto.departmentId,
            groupName: dto.groupName ?? 'N/A',
            courseYear: dto.courseYear ?? 3,
            gpa: dto.gpa,
          },
        });
      }

      return user;
    });

    await this.auditService.log({
      userId: actor.id,
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: created.id,
      newValues: { email: created.email, role: created.role },
    });

    const { passwordHash: _p, refreshTokenHash: _r, ...safe } = created;
    return safe;
  }

  async update(actor: AuthenticatedUser, id: string, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        phone: dto.phone,
        locale: dto.locale,
        isActive: dto.isActive,
        facultyId: dto.facultyId,
        departmentId: dto.departmentId,
        companyId: dto.companyId,
      },
    });

    await this.auditService.log({
      userId: actor.id,
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: id,
      newValues: dto as unknown as Prisma.InputJsonValue,
    });

    const { passwordHash: _p, refreshTokenHash: _r, ...safe } = updated;
    return safe;
  }

  async bulkImport(actor: AuthenticatedUser, dto: BulkImportUsersDto) {
    let created = 0;
    let skipped = 0;
    const errors: Array<{ email: string; reason: string }> = [];

    for (const item of dto.users) {
      try {
        await this.create(actor, item);
        created += 1;
      } catch (err) {
        skipped += 1;
        errors.push({
          email: item.email,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return { created, skipped, errors };
  }
}
