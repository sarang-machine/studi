import {
  IsArray,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Transform } from 'class-transformer';
class ReferenceQuestionDto {
  @IsString()
  question!: string;

  @IsString()
  answer!: string;
}


class ConstraintsDto {
  @IsOptional()
  @IsString()
  difficulty?: string;


  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];
}

export class CreateInterviewDto {
  @IsString()
  title!: string;

  @IsString()
  prompt!: string;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))  
  questionCount?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReferenceQuestionDto)
  referenceQuestions!: ReferenceQuestionDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => ConstraintsDto)
  constraints?: ConstraintsDto;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  classIds?: string[];
}
