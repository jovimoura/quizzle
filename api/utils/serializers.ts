import type { OptionRow, QuestionRow, QuizRow } from '../db/schema';
import type { PublicOption, PublicQuestion, PublicQuiz } from '../types/quiz';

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
