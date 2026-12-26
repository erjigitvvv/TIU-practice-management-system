import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ReviewFinalReportDto, SubmitFinalReportDto } from './dto/report.dto';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @Roles(Role.STUDENT)
  @UseInterceptors(FileInterceptor('file'))
  submit(
    @CurrentUser() student: AuthenticatedUser,
    @Body() dto: SubmitFinalReportDto,
    @UploadedFile() file?: { originalname: string; buffer: Buffer },
  ) {
    return this.reportsService.submit(student, dto, file);
  }

  @Get()
  findAll(@CurrentUser() actor: AuthenticatedUser) {
    return this.reportsService.findAll(actor);
  }

  @Patch(':id/review')
  @Roles(Role.SUPERVISOR, Role.HEAD_OF_DEPARTMENT, Role.ADMIN)
  review(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ReviewFinalReportDto,
  ) {
    return this.reportsService.review(actor, id, dto);
  }
}
