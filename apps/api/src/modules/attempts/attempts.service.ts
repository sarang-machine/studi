import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestUser } from '../../common/types/request-user.type';
import { AiService } from '../ai/ai.service';
import { InterviewsService } from '../interviews/interviews.service';
import { CreateAttemptDto } from './dto/create-attempt.dto';
import {
  InterviewAttempt,
  InterviewAttemptDocument,
} from './schemas/attempt.schema';

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(InterviewAttempt.name)
    private readonly attemptModel: Model<InterviewAttemptDocument>,
    private readonly interviewsService: InterviewsService,
    private readonly aiService: AiService,
  ) {}

  async create(currentUser: RequestUser, dto: CreateAttemptDto) {
    await this.interviewsService.findScoped(dto.interviewId, currentUser.organizationId);

    return this.attemptModel.create({
      interviewId: dto.interviewId,
      studentId: currentUser.sub,
      organizationId: currentUser.organizationId,
      status: 'in_progress',
      conversationHistory: [],
      transcripts: [],
      evaluations: [],
      score: 0,
    });
  }

  list(currentUser: RequestUser) {
    const query =
      currentUser.role === 'student'
        ? { organizationId: currentUser.organizationId, studentId: currentUser.sub }
        : { organizationId: currentUser.organizationId };

    return this.attemptModel.find(query).sort({ updatedAt: -1 }).lean();
  }

  async swapQuestion(attemptId: string, currentUser: RequestUser) {
    const attempt = await this.findScoped(attemptId, currentUser);
    const interview = await this.interviewsService.findScoped(
      attempt.interviewId.toString(),
      currentUser.organizationId,
    );

    // Get the current question (last assistant message)
    const currentQuestion =
      [...attempt.conversationHistory]
        .reverse()
        .find((entry) => entry.role === 'assistant')?.content ?? '';

    const aiResult = await this.aiService.evaluateAndGenerate({
      prompt: `The student found this question too difficult: "${currentQuestion}". Generate an easier alternative question on the same topic from this interview: ${interview.prompt}`,
      questionCount: interview.questionCount,
      referenceQuestions: interview.referenceQuestions,
      constraints: interview.constraints,
      conversationHistory: attempt.conversationHistory.map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
      transcript: 'Student requested an easier question.',
    });

    // Replace the last assistant message with the new question
    const history = attempt.conversationHistory;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === 'assistant') {
        history[i].content = aiResult.nextQuestion;
        break;
      }
    }

    attempt.markModified('conversationHistory');
    await attempt.save();

    return { nextQuestion: aiResult.nextQuestion };
  }
  async findScoped(attemptId: string, currentUser: RequestUser) {
    const attempt = await this.attemptModel.findById(attemptId);
    if (!attempt) {
      throw new NotFoundException('Interview attempt not found');
    }

    if (attempt.organizationId.toString() !== currentUser.organizationId) {
      throw new ForbiddenException('Cannot access this attempt');
    }

    if (
      currentUser.role === 'student' &&
      attempt.studentId.toString() !== currentUser.sub
    ) {
      throw new ForbiddenException('Cannot access another student attempt');
    }

    return attempt;
  }

  async respond(
    attemptId: string,
    currentUser: RequestUser,
    audioFile: Express.Multer.File,
  ) {
    const attempt = await this.findScoped(attemptId, currentUser);
    const interview = await this.interviewsService.findScoped(
      attempt.interviewId.toString(),
      currentUser.organizationId,
    );

    const transcript = await this.aiService.transcribeAudio(audioFile);
    const lastAssistantQuestion =
      [...attempt.conversationHistory]
        .reverse()
        .find((entry) => entry.role === 'assistant')?.content ?? 'Introduce yourself.';

    const aiResult = await this.aiService.evaluateAndGenerate({
      prompt: interview.prompt,
      questionCount: interview.questionCount,
      referenceQuestions: interview.referenceQuestions,
      constraints: interview.constraints,
      conversationHistory: attempt.conversationHistory.map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
      transcript,
    });

    attempt.status = aiResult.isCompleted ? 'completed' : 'in_progress';
    attempt.transcripts.push({
      question: lastAssistantQuestion,
      answer: transcript,
      transcript,
      createdAt: new Date(),
    } as never);
    attempt.evaluations.push({
      score: aiResult.evaluation.score,
      feedback: aiResult.evaluation.feedback,
      createdAt: new Date(),
    } as never);
    attempt.conversationHistory.push(
      { role: 'student', content: transcript, createdAt: new Date() } as never,
      {
        role: 'assistant',
        content: aiResult.nextQuestion,
        createdAt: new Date(),
      } as never,
    );
    attempt.score =
      Math.round(
        attempt.evaluations.reduce((total, item) => total + item.score, 0) /
          attempt.evaluations.length,
      ) || 0;

    await attempt.save();

    return {
      transcript,
      evaluation: aiResult.evaluation,
      nextQuestion: aiResult.nextQuestion,
      isCompleted: aiResult.isCompleted,
      score: attempt.score,
    };
  }

  async bootstrapQuestion(attemptId: string, currentUser: RequestUser) {
    const attempt = await this.findScoped(attemptId, currentUser);
    if (attempt.conversationHistory.length > 0) {
      return {
        nextQuestion: attempt.conversationHistory[attempt.conversationHistory.length - 1]
          ?.content,
      };
    }

    const interview = await this.interviewsService.findScoped(
      attempt.interviewId.toString(),
      currentUser.organizationId,
    );
    const firstQuestion =
      interview.referenceQuestions[0]?.question ??
      'Tell me about yourself and why you are interested in this role.';

    attempt.conversationHistory.push({
      role: 'assistant',
      content: firstQuestion,
      createdAt: new Date(),
    } as never);
    await attempt.save();

    return { nextQuestion: firstQuestion };
  }
}
