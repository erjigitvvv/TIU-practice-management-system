import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class GradeEvaluationDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  score!: number;

  @IsOptional()
  @IsString()
  comment?: string;
}
