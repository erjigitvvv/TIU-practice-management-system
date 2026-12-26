import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateDepartmentDto,
  CreateFacultyDto,
  CreatePracticePeriodDto,
} from './dto/academic.dto';

@Injectable()
export class AcademicService {
  constructor(private readonly prisma: PrismaService) {}

  findFaculties() {
    return this.prisma.faculty.findMany({
      include: { departments: true },
      orderBy: { nameUz: 'asc' },
    });
  }

  createFaculty(dto: CreateFacultyDto) {
    return this.prisma.faculty.create({ data: dto });
  }

  findDepartments(facultyId?: string) {
    return this.prisma.department.findMany({
      where: facultyId ? { facultyId } : undefined,
      include: { faculty: true },
      orderBy: { nameUz: 'asc' },
    });
  }

  createDepartment(dto: CreateDepartmentDto) {
    return this.prisma.department.create({ data: dto });
  }

  findPracticePeriods(facultyId?: string, activeOnly = false) {
    return this.prisma.practicePeriod.findMany({
      where: {
        ...(facultyId ? { facultyId } : {}),
        ...(activeOnly ? { isActive: true } : {}),
      },
      include: { faculty: true },
      orderBy: { startDate: 'desc' },
    });
  }

  createPracticePeriod(dto: CreatePracticePeriodDto) {
    return this.prisma.practicePeriod.create({
      data: {
        facultyId: dto.facultyId,
        nameUz: dto.nameUz,
        nameRu: dto.nameRu,
        nameEn: dto.nameEn,
        practiceType: dto.practiceType,
        academicYear: dto.academicYear,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        applicationDeadline: new Date(dto.applicationDeadline),
        isActive: dto.isActive ?? true,
      },
    });
  }
}
