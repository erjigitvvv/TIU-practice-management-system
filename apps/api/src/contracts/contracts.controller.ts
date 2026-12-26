import { Controller, Get, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ContractsService } from './contracts.service';

@ApiTags('Contracts')
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Public()
  @Get('verify/:code')
  verifyPublic(@Param('code') code: string) {
    return this.contractsService.verifyPublic(code);
  }

  @ApiBearerAuth()
  @Get()
  findAll(@CurrentUser() actor: AuthenticatedUser) {
    return this.contractsService.findAll(actor);
  }

  @ApiBearerAuth()
  @Post('generate/:applicationId')
  @Roles(Role.ADMIN, Role.CAREER_CENTER)
  generate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('applicationId') applicationId: string,
  ) {
    return this.contractsService.generateForApplication(applicationId, actor.id);
  }

  @ApiBearerAuth()
  @Get(':id/pdf')
  async downloadPdf(@Param('id') id: string, @Res() res: Response) {
    const { contractNumber, buffer } = await this.contractsService.getPdfBuffer(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${contractNumber}.pdf"`,
    });
    res.send(buffer);
  }

  @ApiBearerAuth()
  @Patch(':id/revoke')
  @Roles(Role.ADMIN, Role.CAREER_CENTER)
  revoke(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.contractsService.revoke(actor, id);
  }
}
