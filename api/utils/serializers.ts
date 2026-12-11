import type { AdminRow, OptionRow, QuestionRow, QuizRow } from '../db/schema';
import type { PublicOption, PublicQuestion, PublicQuiz } from '../types/quiz';
import type { ResultBandResult } from './scoring';

export type PublicAdmin = {
  id: string;
  name: string;
  email: string;
};

// Builds the admin payload returned by auth routes. Explicit mapping: `passwordHash` never leaves the API.
export function serializeAdmin(admin: Pick<AdminRow, 'id' | 'name' | 'email'>): PublicAdmin {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
  };
}

export type PublicLeadResultAnswer = {
  questionId: string;
  question: string;
  option: string;
};

export type PublicLeadResult = {
  leadId: string;
  score: number;
  band: ResultBandResult['key'];
  bandLabel: string;
  message: string;
  answers: PublicLeadResultAnswer[];
};

export type LeadResultInput = {
  leadId: string;
  score: number;
  band: ResultBandResult;
  answers: PublicLeadResultAnswer[];
};

// Shape of a quiz loaded with questions and options (weight included, internal only).
export type QuizWithContent = Pick<QuizRow, 'id' | 'title' | 'description'> & {
  questions: Array<
    Pick<QuestionRow, 'id' | 'position' | 'text'> & {
      options: Array<Pick<OptionRow, 'id' | 'position' | 'text' | 'weight'>>;
    }
  >;
};

function serializePublicOption(option: Pick<OptionRow, 'id' | 'position' | 'text'>): PublicOption {
  return {
    id: option.id,
    position: option.position,
    text: option.text,
  };
}

function serializePublicQuestion(
  question: QuizWithContent['questions'][number],
): PublicQuestion {
  return {
    id: question.id,
    position: question.position,
    text: question.text,
    options: question.options.map((option) => serializePublicOption(option)),
  };
}

// Builds the public quiz payload. Explicit field mapping guarantees `weight` never leaks.
export function serializePublicQuiz(quiz: QuizWithContent): PublicQuiz {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    questions: quiz.questions.map((question) => serializePublicQuestion(question)),
  };
}

// Builds the lead result returned by POST /leads. Explicit mapping: no `weight` and no internal ids.
export function serializeLeadResult(input: LeadResultInput): PublicLeadResult {
  return {
    leadId: input.leadId,
    score: input.score,
    band: input.band.key,
    bandLabel: input.band.label,
    message: input.band.message,
    answers: input.answers.map((answer) => ({
      questionId: answer.questionId,
      question: answer.question,
      option: answer.option,
    })),
  };
}
