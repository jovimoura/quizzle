import type { AdminRow, LeadAnswerRow, LeadRow, OptionRow, QuestionRow, QuizRow } from '../db/schema.js';
import type { PublicOption, PublicQuestion, PublicQuiz } from '../types/quiz.js';
import { RESULT_BANDS, type ResultBandResult } from './scoring.js';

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

export type AdminLeadItem = {
  id: string;
  name: string;
  email: string;
  phone: string;
  score: number;
  band: ResultBandResult['key'];
  bandLabel: string;
  createdAt: string;
};

export type AdminLeadAnswer = {
  position: number;
  question: string;
  option: string;
  weight: number;
};

export type AdminLeadDetail = AdminLeadItem & {
  updatedAt: string;
  answers: AdminLeadAnswer[];
};

function bandLabelOf(band: LeadRow['band']): string {
  const definition = RESULT_BANDS.find((candidate) => candidate.key === band);
  return definition?.label ?? band;
}

// Admin list item. Dates as ISO 8601. Phone is stored digits-only and returned as stored.
export function serializeAdminLeadItem(lead: LeadRow): AdminLeadItem {
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    score: lead.score,
    band: lead.band,
    bandLabel: bandLabelOf(lead.band),
    createdAt: lead.createdAt.toISOString(),
  };
}

// Admin detail: list item plus answers (weight included, admin-only). Caller passes answers already ordered by position.
export function serializeAdminLeadDetail(
  lead: LeadRow,
  answers: Array<Pick<LeadAnswerRow, 'questionPosition' | 'questionText' | 'optionText' | 'weight'>>,
): AdminLeadDetail {
  return {
    ...serializeAdminLeadItem(lead),
    updatedAt: lead.updatedAt.toISOString(),
    answers: answers.map((answer) => ({
      position: answer.questionPosition,
      question: answer.questionText,
      option: answer.optionText,
      weight: answer.weight,
    })),
  };
}
