import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AcademicService } from './academic.service';
import {
  CreateDepartmentDto,
  CreateFacultyDto,
  CreatePracticePeriodDto,
} from './dto/academic.dto';

@ApiTags('Academic')
@ApiBearerAuth()
@Controller('academic')
export class AcademicController {
  constructor(private readonly academicService: AcademicService) {}

  @Get('faculties')
  findFaculties() {
    return this.academicService.findFaculties();
  }

  @Post('faculties')
  @Roles(Role.ADMIN)
  createFaculty(@Body() dto: CreateFacultyDto) {
    return this.academicService.createFaculty(dto);
  }

  @Get('departments')
  findDepartments(@Query('facultyId') facultyId?: string) {
    return this.academicService.findDepartments(facultyId);
  }

  @Post('departments')
  @Roles(Role.ADMIN)
  createDepartment(@Body() dto: CreateDepartmentDto) {
    return this.academicService.createDepartment(dto);
  }

  @Get('periods')
  findPracticePeriods(
    @Query('facultyId') facultyId?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.academicService.findPracticePeriods(
      facultyId,
      activeOnly === 'true',
    );
  }

  @Post('periods')
  @Roles(Role.ADMIN, Role.DEAN_OFFICE)
  createPracticePeriod(@Body() dto: CreatePracticePeriodDto) {
    return this.academicService.createPracticePeriod(dto);
  }
}
