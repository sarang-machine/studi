import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestUser } from '../../common/types/request-user.type';
import { CreateClassDto } from './dto/create-class.dto';
import { Classroom, ClassDocument } from './schemas/class.schema';

@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Classroom.name) private readonly classModel: Model<ClassDocument>,
  ) {}

  create(currentUser: RequestUser, dto: CreateClassDto) {
    return this.classModel.create({
      name: dto.name,
      teacherId: currentUser.sub,
      studentIds: dto.studentIds ?? [],
      organizationId: currentUser.organizationId,
    });
  }

  list(currentUser: RequestUser) {
    return this.classModel
      .find({ organizationId: currentUser.organizationId })
      .sort({ createdAt: -1 })
      .lean();
  }

  async findScoped(id: string, organizationId: string) {
    const classroom = await this.classModel.findById(id);
    if (!classroom) {
      throw new NotFoundException('Class not found');
    }
    if (classroom.organizationId.toString() !== organizationId) {
      throw new ForbiddenException('Cannot access this class');
    }
    return classroom;
  }
}
