import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplicationStatus, LogbookStatus, Role } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLogbookEntryDto, ReviewLogbookEntryDto } from './dto/logbook.dto';

@Injectable()
export class LogbookService {
  constructor(private readonly prisma: PrismaService) {}

  async create(student: AuthenticatedUser, dto: CreateLogbookEntryDto) {
    const application = await this.prisma.application.findUnique({
      where: { id: dto.applicationId },
    });
    if (!application || application.studentId !== student.id) {
      throw new ForbiddenException('Application not found for student');
    }
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new BadRequestException(
        'Logbook entries can only be added after application approval',
      );
    }

    return this.prisma.logbookEntry.create({
      data: {
        applicationId: dto.applicationId,
        studentId: student.id,
        entryDate: new Date(dto.entryDate),
        tasksCompleted: dto.tasksCompleted,
        skillsLearned: dto.skillsLearned,
        hoursSpent: dto.hoursSpent,
      },
    });
  }

  findAll(actor: AuthenticatedUser, applicationId?: string) {
    const where = {
      ...(applicationId ? { applicationId } : {}),
      ...(actor.role === Role.STUDENT
        ? { studentId: actor.id }
        : actor.role === Role.SUPERVISOR
          ? { application: { supervisorId: actor.id } }
          : actor.role === Role.COMPANY_MENTOR && actor.companyId
            ? { application: { companyId: actor.companyId } }
            : {}),
    };

    return this.prisma.logbookEntry.findMany({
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
      orderBy: { entryDate: 'desc' },
    });
  }

  async review(
    actor: AuthenticatedUser,
    id: string,
    dto: ReviewLogbookEntryDto,
  ) {
    const entry = await this.prisma.logbookEntry.findUnique({
      where: { id },
      include: { application: true },
    });
    if (!entry) throw new NotFoundException('Logbook entry not found');

    const isApproved = dto.status === LogbookStatus.APPROVED;
    const isMentor = actor.role === Role.COMPANY_MENTOR;
    const isSupervisor = actor.role === Role.SUPERVISOR;

    const mentorApproved = isMentor ? isApproved : entry.mentorApproved;
    const supervisorApproved = isSupervisor
      ? isApproved
      : entry.supervisorApproved;

    const nextStatus = !isApproved
      ? LogbookStatus.REJECTED
      : mentorApproved && supervisorApproved
        ? LogbookStatus.APPROVED
        : LogbookStatus.PENDING;

    return this.prisma.logbookEntry.update({
      where: { id },
      data: {
        mentorApproved,
        supervisorApproved,
        ...(isMentor && dto.comment ? { mentorComment: dto.comment } : {}),
        ...(isSupervisor && dto.comment
          ? { supervisorComment: dto.comment }
          : {}),
        status: nextStatus,
      },
    });
  }
}
