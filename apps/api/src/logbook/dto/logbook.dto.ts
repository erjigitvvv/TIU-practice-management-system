import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { LogbookStatus } from '@prisma/client';

export class CreateLogbookEntryDto {
  @IsString()
  applicationId!: string;

  @IsDateString()
  entryDate!: string;

  @IsString()
  tasksCompleted!: string;

  @IsOptional()
  @IsString()
  skillsLearned?: string;

  @IsNumber()
  @Min(0.5)
  @Max(24)
  hoursSpent!: number;
}

export class ReviewLogbookEntryDto {
  @IsEnum([LogbookStatus.APPROVED, LogbookStatus.REJECTED])
  status!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  comment?: string;
}
