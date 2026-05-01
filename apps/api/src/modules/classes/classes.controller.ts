import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequestUser } from '../../common/types/request-user.type';
import { CreateClassDto } from './dto/create-class.dto';
import { ClassesService } from './classes.service';

@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Roles(Role.Teacher)
  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateClassDto) {
    return this.classesService.create(user, dto);
  }

  @Roles(Role.Admin, Role.Teacher)
  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.classesService.list(user);
  }
}
