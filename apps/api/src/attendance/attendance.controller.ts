import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AttendanceService } from './attendance.service';
import { MarkAttendanceDto } from './dto/attendance.dto';

@ApiTags('Attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles(Role.COMPANY_MENTOR, Role.ADMIN, Role.STUDENT)
  mark(@CurrentUser() actor: AuthenticatedUser, @Body() dto: MarkAttendanceDto) {
    return this.attendanceService.mark(actor, dto);
  }

  @Get()
  findAll(
    @CurrentUser() actor: AuthenticatedUser,
    @Query('applicationId') applicationId?: string,
  ) {
    return this.attendanceService.findAll(actor, applicationId);
  }
}
