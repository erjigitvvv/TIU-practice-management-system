import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateLogbookEntryDto, ReviewLogbookEntryDto } from './dto/logbook.dto';
import { LogbookService } from './logbook.service';

@ApiTags('Logbook')
@ApiBearerAuth()
@Controller('logbook')
export class LogbookController {
  constructor(private readonly logbookService: LogbookService) {}

  @Post()
  @Roles(Role.STUDENT)
  create(
    @CurrentUser() student: AuthenticatedUser,
    @Body() dto: CreateLogbookEntryDto,
  ) {
    return this.logbookService.create(student, dto);
  }

  @Get()
  findAll(
    @CurrentUser() actor: AuthenticatedUser,
    @Query('applicationId') applicationId?: string,
  ) {
    return this.logbookService.findAll(actor, applicationId);
  }

  @Patch(':id/review')
  @Roles(Role.COMPANY_MENTOR, Role.SUPERVISOR, Role.ADMIN)
  review(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ReviewLogbookEntryDto,
  ) {
    return this.logbookService.review(actor, id, dto);
  }
}
