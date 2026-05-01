import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { InviteUserDto } from '../organizations/dto/create-organization.dto';
import { User, UserDocument } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  async create(data: {
    name: string;
    email: string;
    password: string;
    role: Role;
    organizationId: string;
  }, options?: { session?: ClientSession }) {
    const existingUserQuery = this.userModel.findOne({ email: data.email });
    if (options?.session) {
      existingUserQuery.session(options.session);
    }

    const existingUser = await existingUserQuery.lean();
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = new this.userModel({
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      organizationId: data.organizationId,
    });

    return user.save({ session: options?.session });
  }

  async invite(organizationId: string, dto: InviteUserDto) {
    return this.create({
      ...dto,
      password: dto.password ?? 'ChangeMe123!',
      organizationId,
    });
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email });
  }

  async findById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async listByOrganization(organizationId: string) {
    return this.userModel
      .find({ organizationId })
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();
  }
}
