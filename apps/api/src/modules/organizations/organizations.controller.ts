import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequestUser } from '../../common/types/request-user.type';
import {
  CreateOrganizationDto,
  InviteUserDto,
} from './dto/create-organization.dto';
import { OrganizationsService } from './organizations.service';
import { UsersService } from '../users/users.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  create(@Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Post('invite')
  invite(@CurrentUser() user: RequestUser, @Body() dto: InviteUserDto) {
    return this.organizationsService.invite(user, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/users')
  listUsers(@CurrentUser() user: RequestUser) {
    return this.usersService.listByOrganization(user.organizationId);
  }
}
