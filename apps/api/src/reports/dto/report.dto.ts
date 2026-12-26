import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ReportStatus } from '@prisma/client';

export class SubmitFinalReportDto {
  @IsString()
  applicationId!: string;

  @IsString()
  title!: string;

  @IsString()
  summary!: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;
}

export class ReviewFinalReportDto {
  @IsEnum([ReportStatus.APPROVED, ReportStatus.REVISION_REQUIRED])
  status!: 'APPROVED' | 'REVISION_REQUIRED';

  @IsOptional()
  @IsString()
  supervisorFeedback?: string;
}
