import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequestUser } from '../../common/types/request-user.type';
import { CreateInterviewDto } from './dto/create-interview.dto';
import { InterviewsService } from './interviews.service';

@Controller('interviews')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Roles(Role.Teacher)
  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateInterviewDto) {
    return this.interviewsService.create(user, dto);
  }

  @Roles(Role.Admin, Role.Teacher, Role.Student)
  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.interviewsService.list(user);
  }
}
