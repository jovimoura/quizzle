export type QuizSeedOption = {
  text: string;
  weight: number;
};

export type QuizSeedQuestion = {
  text: string;
  options: QuizSeedOption[];
};

export type QuizSeed = {
  slug: string;
  title: string;
  description: string;
  questions: QuizSeedQuestion[];
};

export const quizSeed: QuizSeed = {
  slug: 'enem-diagnostico',
  title: 'Qual é a sua chance real de passar no ENEM?',
  description: 'Responda 10 perguntas rápidas e descubra como está sua preparação.',
  questions: [
    {
      text: 'Em que etapa dos estudos você está?',
      options: [
        { text: 'Estou no 1º ou 2º ano do ensino médio', weight: 2 },
        { text: 'Estou no 3º ano', weight: 5 },
        { text: 'Já terminei o ensino médio e estudo por conta', weight: 7 },
        { text: 'Já terminei e faço cursinho', weight: 10 },
      ],
    },
    {
      text: 'Quantas horas por semana você estuda além da escola/cursinho?',
      options: [
        { text: 'Menos de 2 horas', weight: 0 },
        { text: 'De 3 a 6 horas', weight: 4 },
        { text: 'De 7 a 14 horas', weight: 7 },
        { text: '15 horas ou mais', weight: 10 },
      ],
    },
    {
      text: 'Quantos simulados completos você já fez?',
      options: [
        { text: 'Nenhum', weight: 0 },
        { text: '1 ou 2', weight: 3 },
        { text: 'De 3 a 5', weight: 7 },
        { text: 'Mais de 5', weight: 10 },
      ],
    },
    {
      text: 'Como está sua preparação para a redação?',
      options: [
        { text: 'Nunca escrevi uma redação no modelo ENEM', weight: 0 },
        { text: 'Escrevi algumas, mas sem correção', weight: 3 },
        { text: 'Escrevo e recebo correção de vez em quando', weight: 7 },
        { text: 'Escrevo semanalmente com correção', weight: 10 },
      ],
    },
    {
      text: 'Você tem um plano de estudos definido?',
      options: [
        { text: 'Não, estudo conforme dá', weight: 0 },
        { text: 'Tenho uma ideia geral do que preciso estudar', weight: 3 },
        { text: 'Tenho um plano, mas sigo parcialmente', weight: 7 },
        { text: 'Tenho um plano e sigo à risca', weight: 10 },
      ],
    },
    {
      text: 'Qual é a sua maior dificuldade hoje?',
      options: [
        { text: 'Não consigo me organizar nem manter constância', weight: 2 },
        { text: 'Matemática e Ciências da Natureza', weight: 5 },
        { text: 'Redação', weight: 5 },
        { text: 'Linguagens e Ciências Humanas', weight: 7 },
        { text: 'Não tenho dificuldade específica, quero melhorar no geral', weight: 10 },
      ],
    },
    {
      text: 'Qual foi sua média aproximada nos últimos simulados?',
      options: [
        { text: 'Não sei / nunca fiz', weight: 0 },
        { text: 'Abaixo de 500', weight: 3 },
        { text: 'Entre 500 e 650', weight: 6 },
        { text: 'Entre 650 e 750', weight: 8 },
        { text: 'Acima de 750', weight: 10 },
      ],
    },
    {
      text: 'Quão claro está seu objetivo de curso e universidade?',
      options: [
        { text: 'Ainda não sei o que quero cursar', weight: 2 },
        { text: 'Tenho duas ou três opções em mente', weight: 5 },
        { text: 'Sei o curso, mas não sei a nota de corte', weight: 7 },
        { text: 'Sei o curso, a universidade e a nota de corte que preciso', weight: 10 },
      ],
    },
    {
      text: 'Com que frequência você revisa o conteúdo que já estudou?',
      options: [
        { text: 'Não reviso, só avanço para matéria nova', weight: 0 },
        { text: 'Reviso só na véspera das provas', weight: 3 },
        { text: 'Reviso de vez em quando, sem método definido', weight: 7 },
        { text: 'Tenho uma rotina de revisão programada', weight: 10 },
      ],
    },
    {
      text: 'Você pretende investir em um cursinho ou mentoria neste ano?',
      options: [
        { text: 'Não pretendo investir', weight: 2 },
        { text: 'Talvez, mas ainda não pesquisei nada', weight: 5 },
        { text: 'Estou pesquisando opções agora', weight: 8 },
        { text: 'Já decidi que vou, só falta escolher onde', weight: 10 },
      ],
    },
  ],
};
