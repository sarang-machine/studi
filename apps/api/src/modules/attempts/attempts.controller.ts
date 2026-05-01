import {
  Body,
  Controller,
  Get,
  Param,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequestUser } from '../../common/types/request-user.type';
import { CreateAttemptDto } from './dto/create-attempt.dto';
import { AttemptsService } from './attempts.service';

@Controller('attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Roles(Role.Student)
  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateAttemptDto) {
    return this.attemptsService.create(user, dto);
  }

  @Roles(Role.Admin, Role.Teacher, Role.Student)
  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.attemptsService.list(user);
  }

  @Roles(Role.Student)
  @Post(':attemptId/start')
  start(@Param('attemptId') attemptId: string, @CurrentUser() user: RequestUser) {
    return this.attemptsService.bootstrapQuestion(attemptId, user);
  }

  @Roles(Role.Student)
  @Post(':attemptId/respond')
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith('audio/')) {
          callback(new Error('Only audio files are allowed'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  respond(
    @Param('attemptId') attemptId: string,
    @CurrentUser() user: RequestUser,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
      }),
    )
    audio: Express.Multer.File,
  ) {
    return this.attemptsService.respond(attemptId, user, audio);
  }
  @Roles(Role.Student)
  @Post(':attemptId/swap')
  swap(@Param('attemptId') attemptId: string, @CurrentUser() user: RequestUser) {
    return this.attemptsService.swapQuestion(attemptId, user);
  }
}
