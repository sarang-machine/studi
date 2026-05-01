import { IsMongoId } from 'class-validator';

export class CreateAttemptDto {
  @IsMongoId()
  interviewId!: string;
}
