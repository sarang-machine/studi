import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { toFile } from 'openai/uploads';
import { InterviewAiInput, InterviewAiOutput } from './ai.types';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client?: OpenAI;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.client = new OpenAI({ apiKey });
    }
  }


  async transcribeAudio(file: Express.Multer.File) {
    if (!this.client) {
      return 'Mock transcript: candidate described prior project experience and tradeoffs.';
    }

    try {
      const transcription = await this.client.audio.transcriptions.create({
        file: await toFile(file.buffer, file.originalname, {
          type: file.mimetype,
        }),
        model: this.configService.get('STT_MODEL', 'gpt-4o-mini-transcribe'),
        language:'en'
      });

      return transcription.text || 'I could not understand the audio';
    } catch (error: any) {
      this.logger.error(`Transcription failed: ${error.message}`);
      return 'I could not understand the audio';
    }
  }

  async evaluateAndGenerate(input: InterviewAiInput): Promise<InterviewAiOutput> {
    if (!this.client) {
      const completed = input.conversationHistory.filter((item) => item.role === 'student').length >= 4;
      return {
        evaluation: {
          score: completed ? 88 : 78,
          feedback: 'Clear answer with a good baseline. Add more specifics and measurable outcomes.',
        },
        nextQuestion: completed
          ? 'Thanks, that completes the interview.'
          : 'Tell me about a time you improved performance or scalability in a backend system.',
        isCompleted: completed,
      };
    }


    const questionCount = input.questionCount ?? 5;
    const answeredCount = input.conversationHistory.filter((item) => item.role === 'student').length;
    const isLastQuestion = answeredCount >= questionCount-1;




    const response = await this.client.responses.create({
      model: this.configService.get('OPENAI_MODEL', 'gpt-4.1-mini'),
      input: [
        {
          role: 'system',
          content: [
            {
              type: 'input_text',
              text: `You are an interviewer conducting a test with exactly ${questionCount} questions total.
The student has answered ${answeredCount} out of ${questionCount} questions so far.
${isLastQuestion ? 'This was the last question. You MUST set isCompleted to true and set nextQuestion to "That completes the interview. Well done!".' : `There are ${questionCount - answeredCount} questions remaining. Set isCompleted to false.`}

Evaluate the latest student answer, generate the next question, and decide if the interview is complete.
You MUST respond with ONLY a JSON object in exactly this format, no other text:
{
  "evaluation": {
    "score": <number between 0 and 100>,
    "feedback": "<your feedback as a string>"
  },
  "nextQuestion": "<your next question as a string>",
  "isCompleted": <true or false>
}`,
            },
          ],
        },
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: JSON.stringify(input),
            },
          ],
        },
      ],
    });

    const text = response.output_text;
    this.logger.debug(`AI raw output: ${text}`);
    return this.parseAiJson(text);
  }

  private parseAiJson(text: string): InterviewAiOutput {
    try {
      return JSON.parse(text) as InterviewAiOutput;
    } catch {
      const jsonBlock = text.match(/\{[\s\S]*\}/)?.[0];
      if (!jsonBlock) {
        throw new Error('AI response did not contain valid JSON');
      }
      return JSON.parse(jsonBlock) as InterviewAiOutput;
    }
  }
}
