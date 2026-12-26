import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  ApprovalDecision,
  NotificationType,
  Prisma,
  Role,
} from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  buildPaginatedResponse,
  PaginationQueryDto,
} from '../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';
import { ContractsService } from '../contracts/contracts.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalActionDto, CreateApplicationDto } from './dto/application.dto';

const APPROVAL_STEPS: Array<{
  stepOrder: number;
  role: Role;
  pendingStatus: ApplicationStatus;
}> = [
  { stepOrder: 1, role: Role.SUPERVISOR, pendingStatus: ApplicationStatus.PENDING_SUPERVISOR },
  { stepOrder: 2, role: Role.HEAD_OF_DEPARTMENT, pendingStatus: ApplicationStatus.PENDING_HEAD },
  { stepOrder: 3, role: Role.DEAN_OFFICE, pendingStatus: ApplicationStatus.PENDING_DEAN },
  { stepOrder: 4, role: Role.CAREER_CENTER, pendingStatus: ApplicationStatus.PENDING_CAREER },
  { stepOrder: 5, role: Role.COMPANY_MENTOR, pendingStatus: ApplicationStatus.PENDING_MENTOR },
];

const ROLE_TO_PENDING_STATUS: Partial<Record<Role, ApplicationStatus>> = {
  [Role.SUPERVISOR]: ApplicationStatus.PENDING_SUPERVISOR,
  [Role.HEAD_OF_DEPARTMENT]: ApplicationStatus.PENDING_HEAD,
  [Role.DEAN_OFFICE]: ApplicationStatus.PENDING_DEAN,
  [Role.CAREER_CENTER]: ApplicationStatus.PENDING_CAREER,
  [Role.COMPANY_MENTOR]: ApplicationStatus.PENDING_MENTOR,
};

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contractsService: ContractsService,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
  ) {}

  async create(student: AuthenticatedUser, dto: CreateApplicationDto) {
    const period = await this.prisma.practicePeriod.findUnique({
      where: { id: dto.practicePeriodId },
    });
    if (!period || !period.isActive) {
      throw new BadRequestException('Practice period is not active');
    }
    if (new Date() > period.applicationDeadline) {
      throw new BadRequestException('Application deadline has passed');
    }

    const slot = await this.prisma.practiceSlot.findUnique({
      where: { id: dto.practiceSlotId },
      include: { company: true },
    });
    if (!slot || !slot.isActive) {
      throw new BadRequestException('Practice slot is not available');
    }

    const existing = await this.prisma.application.findUnique({
      where: {
        studentId_practicePeriodId: {
          studentId: student.id,
          practicePeriodId: dto.practicePeriodId,
        },
      },
    });
    if (existing && existing.status !== ApplicationStatus.REJECTED) {
      throw new ConflictException(
        'You already have an active application for this practice period',
      );
    }

    const submit = dto.submitImmediately ?? true;

    const application = await this.prisma.$transaction(async (tx) => {
      if (submit) {
        const updatedCount = await tx.$executeRaw`
          UPDATE "PracticeSlot"
          SET "filledCount" = "filledCount" + 1, "updatedAt" = NOW()
          WHERE "id" = ${slot.id} AND "isActive" = true AND "filledCount" < "quota"
        `;
        if (updatedCount === 0) {
          throw new ConflictException('Selected practice slot quota is full');
        }
      }

      const appData = {
        studentId: student.id,
        practicePeriodId: dto.practicePeriodId,
        practiceSlotId: slot.id,
        companyId: slot.companyId,
        supervisorId: dto.supervisorId ?? null,
        motivation: dto.motivation ?? null,
        rejectionReason: null,
        status: submit
          ? ApplicationStatus.PENDING_SUPERVISOR
          : ApplicationStatus.DRAFT,
        currentStep: 1,
        submittedAt: submit ? new Date() : null,
      };

      const saved = existing
        ? await tx.application.update({
            where: { id: existing.id },
            data: appData,
          })
        : await tx.application.create({ data: appData });

      await tx.approvalStep.deleteMany({ where: { applicationId: saved.id } });
      await tx.approvalStep.createMany({
        data: APPROVAL_STEPS.map((s) => ({
          applicationId: saved.id,
          stepOrder: s.stepOrder,
          role: s.role,
          decision: ApprovalDecision.PENDING,
        })),
      });

      return saved;
    });

    await this.auditService.log({
      userId: student.id,
      action: submit ? 'SUBMIT_APPLICATION' : 'SAVE_APPLICATION_DRAFT',
      entityType: 'Application',
      entityId: application.id,
    });

    return this.findOne(student, application.id);
  }

  async findAll(
    actor: AuthenticatedUser,
    query: PaginationQueryDto & {
      status?: ApplicationStatus;
      pendingForMe?: boolean;
    },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const scopeWhere: Prisma.ApplicationWhereInput = {};
    if (actor.role === Role.STUDENT) {
      scopeWhere.studentId = actor.id;
    } else if (actor.role === Role.SUPERVISOR) {
      scopeWhere.OR = [
        { supervisorId: actor.id },
        {
          supervisorId: null,
          student: { departmentId: actor.departmentId ?? undefined },
        },
      ];
    } else if (actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId) {
      scopeWhere.student = { departmentId: actor.departmentId };
    } else if (actor.role === Role.DEAN_OFFICE && actor.facultyId) {
      scopeWhere.student = { facultyId: actor.facultyId };
    } else if (actor.role === Role.COMPANY_MENTOR && actor.companyId) {
      scopeWhere.companyId = actor.companyId;
    }

    const pendingStatus = query.pendingForMe
      ? ROLE_TO_PENDING_STATUS[actor.role]
      : undefined;

    const where: Prisma.ApplicationWhereInput = {
      ...scopeWhere,
      ...(pendingStatus
        ? { status: pendingStatus }
        : query.status
          ? { status: query.status }
          : {}),
      ...(query.search
        ? {
            OR: [
              {
                student: {
                  firstName: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                student: {
                  lastName: { contains: query.search, mode: 'insensitive' },
                },
              },
              {
                company: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.application.findMany({
        where,
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              faculty: { select: { id: true, code: true, nameUz: true } },
              department: { select: { id: true, code: true, nameUz: true } },
              studentProfile: true,
            },
          },
          company: true,
          practicePeriod: true,
          practiceSlot: true,
          supervisor: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          approvalSteps: { orderBy: { stepOrder: 'asc' } },
          contract: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }

  async findOne(actor: AuthenticatedUser, id: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            faculty: true,
            department: true,
            studentProfile: true,
          },
        },
        company: true,
        practicePeriod: true,
        practiceSlot: true,
        supervisor: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        approvalSteps: {
          include: {
            approver: {
              select: { id: true, firstName: true, lastName: true, role: true },
            },
          },
          orderBy: { stepOrder: 'asc' },
        },
        contract: true,
        finalReport: true,
        evaluation: true,
      },
    });
    if (!app) throw new NotFoundException('Application not found');
    if (actor.role === Role.STUDENT && app.studentId !== actor.id) {
      throw new ForbiddenException('Access denied');
    }
    return app;
  }

  async approveOrReject(
    actor: AuthenticatedUser,
    id: string,
    dto: ApprovalActionDto,
  ) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        approvalSteps: { orderBy: { stepOrder: 'asc' } },
        student: true,
      },
    });
    if (!application) throw new NotFoundException('Application not found');

    const currentStep = application.approvalSteps.find(
      (s) => s.stepOrder === application.currentStep,
    );
    if (!currentStep) {
      throw new BadRequestException('No active approval step found');
    }

    if (actor.role !== Role.ADMIN && currentStep.role !== actor.role) {
      throw new ForbiddenException(
        `This step requires ${currentStep.role}, not ${actor.role}`,
      );
    }

    if (dto.decision === ApprovalDecision.REJECTED && !dto.comment?.trim()) {
      throw new BadRequestException('Rejection reason comment is required');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.approvalStep.update({
        where: { id: currentStep.id },
        data: {
          approverId: actor.id,
          decision: dto.decision,
          comment: dto.comment ?? null,
          decidedAt: new Date(),
        },
      });

      if (dto.decision === ApprovalDecision.REJECTED) {
        await tx.$executeRaw`
          UPDATE "PracticeSlot"
          SET "filledCount" = GREATEST(0, "filledCount" - 1), "updatedAt" = NOW()
          WHERE "id" = ${application.practiceSlotId}
        `;

        return tx.application.update({
          where: { id },
          data: {
            status: ApplicationStatus.REJECTED,
            rejectionReason: dto.comment,
          },
        });
      }

      const nextStepOrder = currentStep.stepOrder + 1;
      const nextStepDef = APPROVAL_STEPS.find(
        (s) => s.stepOrder === nextStepOrder,
      );

      const supervisorUpdate =
        dto.supervisorId &&
        (actor.role === Role.HEAD_OF_DEPARTMENT || actor.role === Role.ADMIN)
          ? { supervisorId: dto.supervisorId }
          : actor.role === Role.SUPERVISOR && !application.supervisorId
            ? { supervisorId: actor.id }
            : {};

      return tx.application.update({
        where: { id },
        data: {
          ...supervisorUpdate,
          currentStep: nextStepDef ? nextStepOrder : currentStep.stepOrder,
          status: nextStepDef
            ? nextStepDef.pendingStatus
            : ApplicationStatus.APPROVED,
          approvedAt: nextStepDef ? null : new Date(),
        },
      });
    });

    await this.auditService.log({
      userId: actor.id,
      action:
        dto.decision === ApprovalDecision.APPROVED
          ? `APPROVE_STEP_${currentStep.stepOrder}`
          : `REJECT_STEP_${currentStep.stepOrder}`,
      entityType: 'Application',
      entityId: id,
      newValues: { status: updated.status, comment: dto.comment ?? null },
    });

    await this.notificationsService.notify({
      userId: application.studentId,
      type: NotificationType.APPROVAL,
      title:
        dto.decision === ApprovalDecision.APPROVED
          ? 'Arizangiz navbatdagi bosqichga o‘tdi'
          : 'Arizangiz rad etildi',
      message:
        dto.decision === ApprovalDecision.APPROVED
          ? `Bosqich ${currentStep.stepOrder}/5 (${actor.role}) tasdiqlandi.`
          : `Sabab: ${dto.comment}`,
    });

    if (updated.status === ApplicationStatus.APPROVED) {
      await this.contractsService.generateForApplication(id, actor.id);
    }

    return this.findOne(actor, id);
  }
}
