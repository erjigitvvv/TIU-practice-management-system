import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { GradeEvaluationDto } from './dto/evaluation.dto';
import { EvaluationsService } from './evaluations.service';

@ApiTags('Evaluations')
@ApiBearerAuth()
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly evaluationsService: EvaluationsService) {}

  @Get()
  findAll(@CurrentUser() actor: AuthenticatedUser) {
    return this.evaluationsService.findAll(actor);
  }

  @Post(':applicationId')
  @Roles(
    Role.COMPANY_MENTOR,
    Role.SUPERVISOR,
    Role.HEAD_OF_DEPARTMENT,
    Role.ADMIN,
  )
  grade(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('applicationId') applicationId: string,
    @Body() dto: GradeEvaluationDto,
  ) {
    return this.evaluationsService.grade(actor, applicationId, dto);
  }
}
