import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiModule } from '../ai/ai.module';
import { InterviewsModule } from '../interviews/interviews.module';
import { InterviewAttempt, InterviewAttemptSchema } from './schemas/attempt.schema';
import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';

@Module({
  imports: [
    AiModule,
    InterviewsModule,
    MongooseModule.forFeature([{ name: InterviewAttempt.name, schema: InterviewAttemptSchema }]),
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
})
export class AttemptsModule {}
