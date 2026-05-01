import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { RequestUser } from '../../common/types/request-user.type';
import { UsersService } from '../users/users.service';
import {
  CreateOrganizationDto,
  InviteUserDto,
} from './dto/create-organization.dto';
import { Organization, OrganizationDocument } from './schemas/organization.schema';
import { UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectModel(Organization.name)
    private readonly organizationModel: Model<OrganizationDocument>,
    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreateOrganizationDto) {
    const session = await this.organizationModel.db.startSession();

    try {
      session.startTransaction();

      const organization = new this.organizationModel({
        name: dto.name,
      });
      await organization.save({ session });

      const admin: UserDocument = await this.usersService.create(
        {
          name: dto.adminName,
          email: dto.adminEmail,
          password: dto.adminPassword,
          role: Role.Admin,
          organizationId: organization.id,
        },
        { session },
      );

      organization.createdBy = admin.id;
      await organization.save({ session });

      await session.commitTransaction();

      return {
        organization,
        admin: {
          id: admin.id,
          email: admin.email,
          role: admin.role,
        },
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async invite(currentUser: RequestUser, dto: InviteUserDto) {
    if (currentUser.role !== Role.Admin) {
      throw new UnauthorizedException('Only organization admins can invite users');
    }

    return this.usersService.invite(currentUser.organizationId, dto);
  }

  async findOne(id: string) {
    const organization = await this.organizationModel.findById(id).lean();
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }
    return organization;
  }
}
