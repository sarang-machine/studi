export interface InterviewAiInput {
  prompt: string;
  questionCount?: number;
  referenceQuestions: Array<{ question: string; answer: string }>;
  constraints?: {
    difficulty?: string;
    duration?: number;
    skills?: string[];
  };
  conversationHistory: Array<{ role: 'assistant' | 'student'; content: string }>;
  transcript: string;
}

export interface InterviewAiOutput {
  evaluation: {
    score: number;
    feedback: string;
  };
  nextQuestion: string;
  isCompleted: boolean;
}
