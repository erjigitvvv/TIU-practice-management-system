import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApplicationStatus, Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { ApplicationsService } from './applications.service';
import { ApprovalActionDto, CreateApplicationDto } from './dto/application.dto';

@ApiTags('Applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @Roles(Role.STUDENT)
  create(
    @CurrentUser() student: AuthenticatedUser,
    @Body() dto: CreateApplicationDto,
  ) {
    return this.applicationsService.create(student, dto);
  }

  @Get()
  findAll(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
    @Query('status') status?: ApplicationStatus,
    @Query('pendingForMe') pendingForMe?: string,
  ) {
    return this.applicationsService.findAll(actor, {
      ...query,
      status,
      pendingForMe: pendingForMe === 'true',
    });
  }

  @Get(':id')
  findOne(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.applicationsService.findOne(actor, id);
  }

  @Post(':id/decision')
  @Roles(
    Role.SUPERVISOR,
    Role.HEAD_OF_DEPARTMENT,
    Role.DEAN_OFFICE,
    Role.CAREER_CENTER,
    Role.COMPANY_MENTOR,
    Role.ADMIN,
  )
  approveOrReject(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ApprovalActionDto,
  ) {
    return this.applicationsService.approveOrReject(actor, id, dto);
  }
}
