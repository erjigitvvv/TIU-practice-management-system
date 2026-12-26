import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { PracticeType } from '@prisma/client';

export class CreateFacultyDto {
  @IsString()
  code!: string;

  @IsString()
  nameUz!: string;

  @IsString()
  nameRu!: string;

  @IsString()
  nameEn!: string;
}

export class CreateDepartmentDto {
  @IsString()
  facultyId!: string;

  @IsString()
  code!: string;

  @IsString()
  nameUz!: string;

  @IsString()
  nameRu!: string;

  @IsString()
  nameEn!: string;
}

export class CreatePracticePeriodDto {
  @IsString()
  facultyId!: string;

  @IsString()
  nameUz!: string;

  @IsString()
  nameRu!: string;

  @IsString()
  nameEn!: string;

  @IsEnum(PracticeType)
  practiceType!: PracticeType;

  @IsString()
  academicYear!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsDateString()
  applicationDeadline!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
