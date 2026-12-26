import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplicationStatus, NotificationType, ReportStatus, Role } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { ReviewFinalReportDto, SubmitFinalReportDto } from './dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async submit(
    student: AuthenticatedUser,
    dto: SubmitFinalReportDto,
    file?: { originalname: string; buffer: Buffer },
  ) {
    const application = await this.prisma.application.findUnique({
      where: { id: dto.applicationId },
    });
    if (!application || application.studentId !== student.id) {
      throw new ForbiddenException('Application not found for student');
    }
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new BadRequestException(
        'Final report can only be submitted after application approval',
      );
    }

    let fileUrl = dto.fileUrl;
    if (file) {
      fileUrl = await this.storageService.saveFile(
        'reports',
        `${application.id}-${Date.now()}-${file.originalname}`,
        file.buffer,
      );
    }

    return this.prisma.finalReport.upsert({
      where: { applicationId: dto.applicationId },
      update: {
        title: dto.title,
        summary: dto.summary,
        ...(fileUrl ? { fileUrl } : {}),
        status: ReportStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        applicationId: dto.applicationId,
        studentId: student.id,
        title: dto.title,
        summary: dto.summary,
        fileUrl: fileUrl ?? null,
        status: ReportStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });
  }

  findAll(actor: AuthenticatedUser) {
    const where =
      actor.role === Role.STUDENT
        ? { studentId: actor.id }
        : actor.role === Role.SUPERVISOR
          ? { application: { supervisorId: actor.id } }
          : actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId
            ? { application: { student: { departmentId: actor.departmentId } } }
            : actor.role === Role.DEAN_OFFICE && actor.facultyId
              ? { application: { student: { facultyId: actor.facultyId } } }
              : {};

    return this.prisma.finalReport.findMany({
      where,
      include: {
        student: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        application: {
          select: {
            id: true,
            company: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async review(
    actor: AuthenticatedUser,
    id: string,
    dto: ReviewFinalReportDto,
  ) {
    const report = await this.prisma.finalReport.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Final report not found');

    const updated = await this.prisma.finalReport.update({
      where: { id },
      data: {
        status: dto.status,
        supervisorFeedback: dto.supervisorFeedback ?? null,
        approvedAt: dto.status === ReportStatus.APPROVED ? new Date() : null,
      },
    });

    await this.notificationsService.notify({
      userId: report.studentId,
      type: NotificationType.INFO,
      title:
        dto.status === ReportStatus.APPROVED
          ? 'Yakuniy hisobotingiz tasdiqlandi'
          : 'Hisobot qayta ishlashga qaytarildi',
      message:
        dto.supervisorFeedback ??
        'Yakuniy hisobot holati yangilandi.',
    });

    return updated;
  }
}
