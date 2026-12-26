import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApprovalDecision } from '@prisma/client';

export class CreateApplicationDto {
  @IsString()
  practicePeriodId!: string;

  @IsString()
  practiceSlotId!: string;

  @IsOptional()
  @IsString()
  supervisorId?: string;

  @IsOptional()
  @IsString()
  motivation?: string;

  @IsOptional()
  @IsBoolean()
  submitImmediately?: boolean;
}

export class ApprovalActionDto {
  @IsEnum([ApprovalDecision.APPROVED, ApprovalDecision.REJECTED])
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsString()
  supervisorId?: string;
}
