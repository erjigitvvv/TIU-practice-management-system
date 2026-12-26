import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  NotificationType,
  ReportStatus,
  Role,
} from '@prisma/client';
import { GRADING_WEIGHTS } from '@tiu/shared';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { GradeEvaluationDto } from './dto/evaluation.dto';

function computeLetterGrade(totalScore: number): string {
  if (totalScore >= 90) return 'A (5)';
  if (totalScore >= 75) return 'B (4)';
  if (totalScore >= 60) return 'C (3)';
  return 'F (2)';
}

@Injectable()
export class EvaluationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
  ) {}

  findAll(actor: AuthenticatedUser) {
    const where =
      actor.role === Role.STUDENT
        ? { studentId: actor.id }
        : actor.role === Role.SUPERVISOR
          ? { application: { supervisorId: actor.id } }
          : actor.role === Role.COMPANY_MENTOR && actor.companyId
            ? { application: { companyId: actor.companyId } }
            : actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId
              ? { application: { student: { departmentId: actor.departmentId } } }
              : actor.role === Role.DEAN_OFFICE && actor.facultyId
                ? { application: { student: { facultyId: actor.facultyId } } }
                : {};

    return this.prisma.evaluation.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            studentProfile: true,
          },
        },
        application: {
          select: {
            id: true,
            company: { select: { id: true, name: true } },
            finalReport: { select: { status: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async grade(
    actor: AuthenticatedUser,
    applicationId: string,
    dto: GradeEvaluationDto,
  ) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { finalReport: true, evaluation: true },
    });
    if (!application) throw new NotFoundException('Application not found');
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new BadRequestException('Application must be approved first');
    }
    if (
      actor.role === Role.HEAD_OF_DEPARTMENT &&
      application.finalReport?.status !== ReportStatus.APPROVED
    ) {
      throw new BadRequestException(
        'Final report must be approved before final head grading',
      );
    }

    const existing = application.evaluation;
    const mentorScore =
      actor.role === Role.COMPANY_MENTOR
        ? dto.score
        : (existing?.mentorScore ?? null);
    const supervisorScore =
      actor.role === Role.SUPERVISOR
        ? dto.score
        : (existing?.supervisorScore ?? null);
    const headScore =
      actor.role === Role.HEAD_OF_DEPARTMENT
        ? dto.score
        : (existing?.headScore ?? null);

    let totalScore: number | null = null;
    let finalGrade: string | null = null;
    if (
      mentorScore !== null &&
      supervisorScore !== null &&
      headScore !== null
    ) {
      totalScore = Number(
        (
          mentorScore * GRADING_WEIGHTS.COMPANY_MENTOR +
          supervisorScore * GRADING_WEIGHTS.SUPERVISOR +
          headScore * GRADING_WEIGHTS.HEAD_OF_DEPARTMENT
        ).toFixed(2),
      );
      finalGrade = computeLetterGrade(totalScore);
    }

    const roleFields =
      actor.role === Role.COMPANY_MENTOR
        ? {
            mentorId: actor.id,
            mentorScore: dto.score,
            mentorComment: dto.comment ?? null,
            mentorGradedAt: new Date(),
          }
        : actor.role === Role.SUPERVISOR
          ? {
              supervisorId: actor.id,
              supervisorScore: dto.score,
              supervisorComment: dto.comment ?? null,
              supervisorGradedAt: new Date(),
            }
          : {
              headId: actor.id,
              headScore: dto.score,
              headComment: dto.comment ?? null,
              headApprovedAt: new Date(),
            };

    const evaluation = await this.prisma.evaluation.upsert({
      where: { applicationId },
      update: { ...roleFields, totalScore, finalGrade },
      create: {
        applicationId,
        studentId: application.studentId,
        ...roleFields,
        totalScore,
        finalGrade,
      },
    });

    await this.auditService.log({
      userId: actor.id,
      action: `GRADE_${actor.role}`,
      entityType: 'Evaluation',
      entityId: evaluation.id,
      newValues: { score: dto.score, totalScore, finalGrade },
    });

    if (totalScore !== null && finalGrade) {
      await this.notificationsService.notify({
        userId: application.studentId,
        type: NotificationType.GRADING,
        title: 'Yakuniy amaliyot bahoingiz e’lon qilindi!',
        message: `Umumiy ball: ${totalScore} — Baho: ${finalGrade}`,
      });
    }

    return evaluation;
  }
}
