import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto, CreatePracticeSlotDto } from './dto/company.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll(
    @Query() query: PaginationQueryDto,
    @Query('verifiedOnly') verifiedOnly?: string,
    @Query('practicePeriodId') practicePeriodId?: string,
  ) {
    return this.companiesService.findAll({
      ...query,
      verifiedOnly: verifiedOnly === 'true',
      practicePeriodId,
    });
  }

  @Post()
  @Roles(
    Role.ADMIN,
    Role.CAREER_CENTER,
    Role.HEAD_OF_DEPARTMENT,
    Role.STUDENT,
  )
  createCompany(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateCompanyDto,
  ) {
    return this.companiesService.createCompany(actor, dto);
  }

  @Patch(':id/verify')
  @Roles(Role.ADMIN, Role.CAREER_CENTER)
  verifyCompany(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body('isVerified') isVerified = true,
  ) {
    return this.companiesService.verifyCompany(actor, id, isVerified);
  }

  @Get('slots')
  findSlots(
    @Query('practicePeriodId') practicePeriodId?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.companiesService.findSlots(practicePeriodId, departmentId);
  }

  @Post('slots')
  @Roles(Role.ADMIN, Role.CAREER_CENTER, Role.HEAD_OF_DEPARTMENT)
  createSlot(@Body() dto: CreatePracticeSlotDto) {
    return this.companiesService.createSlot(dto);
  }
}
