import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateCompanyDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  tin?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsString()
  address!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsString()
  contactName!: string;

  @IsString()
  contactPhone!: string;

  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreatePracticeSlotDto {
  @IsString()
  companyId!: string;

  @IsString()
  practicePeriodId!: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsString()
  titleUz!: string;

  @IsString()
  titleRu!: string;

  @IsString()
  titleEn!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1)
  quota!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
