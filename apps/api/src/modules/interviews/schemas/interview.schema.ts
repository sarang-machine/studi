import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type InterviewDocument = HydratedDocument<Interview>;

@Schema({ _id: false })
class ReferenceQuestion {
  @Prop({ required: true })
  question!: string;

  @Prop({ required: true })
  answer!: string;
}

@Schema({ _id: false })
class InterviewConstraints {
  @Prop()
  difficulty?: string;

  @Prop()
  duration?: number;

  @Prop({ type: [String], default: [] })
  skills?: string[];
}

@Schema({ timestamps: true })
export class Interview {
  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  prompt!: string;

  @Prop({ type: [ReferenceQuestion], default: [] })
  referenceQuestions!: ReferenceQuestion[];

  @Prop({ required: true, default: 4 })
  questionCount?: number;


  @Prop({ type: InterviewConstraints, default: {} })
  constraints!: InterviewConstraints;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  createdBy!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Organization', required: true })
  organizationId!: string;

  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'Classroom', default: [] })
  classIds!: string[];

  @Prop()
  shareSlug?: string;
}

export const InterviewSchema = SchemaFactory.createForClass(Interview);
