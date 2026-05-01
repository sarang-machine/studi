import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { RequestUser } from '../../common/types/request-user.type';
import { Classroom, ClassDocument } from '../classes/schemas/class.schema';
import { CreateInterviewDto } from './dto/create-interview.dto';
import { Interview, InterviewDocument } from './schemas/interview.schema';

@Injectable()
export class InterviewsService {
  constructor(
    @InjectModel(Interview.name)
    private readonly interviewModel: Model<InterviewDocument>,
    @InjectModel(Classroom.name)
    private readonly classModel: Model<ClassDocument>,
  ) {}

  create(currentUser: RequestUser, dto: CreateInterviewDto) {
    return this.interviewModel.create({
      title: dto.title,
      prompt: dto.prompt,
      referenceQuestions: dto.referenceQuestions,
      constraints: dto.constraints ?? {},
      createdBy: currentUser.sub,
      organizationId: currentUser.organizationId,
      classIds: dto.classIds ?? [],
      questionCount: dto.questionCount,
      shareSlug: randomUUID(),
    });
  }

  async list(currentUser: RequestUser) {
    const query: Record<string, unknown> = {
      organizationId: currentUser.organizationId,
    };

    if (currentUser.role === 'student') {
      const classes = await this.classModel
        .find({
          organizationId: currentUser.organizationId,
          studentIds: currentUser.sub,
        })
        .lean();
      query.classIds = { $in: classes.map((item) => item._id) };
    }

    return this.interviewModel
      .find(query)
      .sort({ createdAt: -1 })
      .lean();
  }

  async findScoped(id: string, organizationId: string) {
    const interview = await this.interviewModel.findById(id);
    if (!interview) {
      throw new NotFoundException('Interview not found');
    }
    if (interview.organizationId.toString() !== organizationId) {
      throw new ForbiddenException('Cannot access this interview');
    }
    return interview;
  }
}
