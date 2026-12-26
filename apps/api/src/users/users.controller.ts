import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { BulkImportUsersDto, CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(
    Role.ADMIN,
    Role.DEAN_OFFICE,
    Role.HEAD_OF_DEPARTMENT,
    Role.CAREER_CENTER,
  )
  findAll(
    @CurrentUser() actor: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
    @Query('role') role?: Role,
    @Query('facultyId') facultyId?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.usersService.findAll(actor, {
      ...query,
      role,
      facultyId,
      departmentId,
    });
  }

  @Get('supervisors')
  @Roles(Role.ADMIN, Role.HEAD_OF_DEPARTMENT, Role.DEAN_OFFICE)
  listSupervisors(@CurrentUser() actor: AuthenticatedUser) {
    return this.usersService.listSupervisors(actor);
  }

  @Post()
  @Roles(Role.ADMIN, Role.CAREER_CENTER)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateUserDto) {
    return this.usersService.create(actor, dto);
  }

  @Post('bulk-import')
  @Roles(Role.ADMIN)
  bulkImport(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: BulkImportUsersDto,
  ) {
    return this.usersService.bulkImport(actor, dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(actor, id, dto);
  }
}
