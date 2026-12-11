export const ACTIVE_QUIZ_SLUG = 'enem-diagnostico';

export type PublicOption = {
  id: string;
  position: number;
  text: string;
};

export type PublicQuestion = {
  id: string;
  position: number;
  text: string;
  options: PublicOption[];
};

export type PublicQuiz = {
  id: string;
  title: string;
  description: string | null;
  questions: PublicQuestion[];
};
