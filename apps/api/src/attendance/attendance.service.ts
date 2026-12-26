import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplicationStatus, Role } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { MarkAttendanceDto } from './dto/attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async mark(actor: AuthenticatedUser, dto: MarkAttendanceDto) {
    const application = await this.prisma.application.findUnique({
      where: { id: dto.applicationId },
    });
    if (!application) throw new NotFoundException('Application not found');
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new BadRequestException(
        'Attendance can only be marked for approved applications',
      );
    }

    const dateOnly = new Date(dto.date.slice(0, 10));

    return this.prisma.attendance.upsert({
      where: {
        applicationId_date: {
          applicationId: dto.applicationId,
          date: dateOnly,
        },
      },
      update: {
        status: dto.status,
        checkInTime: dto.checkInTime ? new Date(dto.checkInTime) : undefined,
        checkOutTime: dto.checkOutTime ? new Date(dto.checkOutTime) : undefined,
        markedById: actor.id,
        notes: dto.notes,
      },
      create: {
        applicationId: dto.applicationId,
        studentId: application.studentId,
        date: dateOnly,
        status: dto.status,
        checkInTime: dto.checkInTime ? new Date(dto.checkInTime) : new Date(),
        checkOutTime: dto.checkOutTime ? new Date(dto.checkOutTime) : undefined,
        markedById: actor.id,
        notes: dto.notes,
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

    return this.prisma.attendance.findMany({
      where,
      include: {
        student: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { date: 'desc' },
    });
  }
}
