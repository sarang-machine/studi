import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type InterviewAttemptDocument = HydratedDocument<InterviewAttempt>;

@Schema({ _id: false })
class ConversationTurn {
  @Prop({ required: true, enum: ['assistant', 'student'] })
  role!: 'assistant' | 'student';

  @Prop({ required: true })
  content!: string;

  @Prop({ default: Date.now })
  createdAt!: Date;
}

@Schema({ _id: false })
class TranscriptEntry {
  @Prop({ required: true })
  question!: string;

  @Prop({ required: true })
  answer!: string;

  @Prop({ required: true })
  transcript!: string;

  @Prop({ default: Date.now })
  createdAt!: Date;
}

@Schema({ _id: false })
class EvaluationEntry {
  @Prop({ required: true })
  score!: number;

  @Prop({ required: true })
  feedback!: string;

  @Prop({ default: Date.now })
  createdAt!: Date;
}

@Schema({ timestamps: true })
export class InterviewAttempt {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Interview', required: true })
  interviewId!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  studentId!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Organization', required: true })
  organizationId!: string;

  @Prop({ required: true, enum: ['not_started', 'in_progress', 'completed'], default: 'not_started' })
  status!: 'not_started' | 'in_progress' | 'completed';

  @Prop({ type: [ConversationTurn], default: [] })
  conversationHistory!: ConversationTurn[];

  @Prop({ type: [TranscriptEntry], default: [] })
  transcripts!: TranscriptEntry[];

  @Prop({ type: [EvaluationEntry], default: [] })
  evaluations!: EvaluationEntry[];

  @Prop({ default: 0 })
  score!: number;
}

export const InterviewAttemptSchema = SchemaFactory.createForClass(InterviewAttempt);
