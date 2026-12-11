import { describe, expect, it } from 'vitest';
import { createLeadSchema } from '../schemas/lead.js';
import { exportLeadsQuerySchema, listLeadsQuerySchema } from '../schemas/admin.js';
import { signInSchema } from '../schemas/auth.js';

const QUESTION_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_QUESTION_ID = '22222222-2222-4222-8222-222222222222';
const OPTION_ID = '33333333-3333-4333-8333-333333333333';

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Ana Souza',
    email: 'ana@example.com',
    phone: '11912345678',
    answers: [{ questionId: QUESTION_ID, optionId: OPTION_ID }],
    ...overrides,
  };
}

describe('createLeadSchema', () => {
  it('accepts a valid payload', () => {
    const result = createLeadSchema.safeParse(validPayload());
    expect(result.success).toBe(true);
  });

  it('rejects a name shorter than 3 characters', () => {
    const result = createLeadSchema.safeParse(validPayload({ name: 'Al' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe seu nome completo.');
  });

  it('rejects a name without at least 2 letters', () => {
    const result = createLeadSchema.safeParse(validPayload({ name: '123 456' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe seu nome completo.');
  });

  it('rejects an invalid e-mail', () => {
    const result = createLeadSchema.safeParse(validPayload({ email: 'nao-e-email' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe um e-mail válido.');
  });

  it('trims and lowercases the e-mail', () => {
    const result = createLeadSchema.safeParse(validPayload({ email: '  Ana.Souza@Example.COM ' }));
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe('ana.souza@example.com');
  });

  it('accepts a masked phone and stores only digits', () => {
    const result = createLeadSchema.safeParse(validPayload({ phone: '(11) 91234-5678' }));
    expect(result.success).toBe(true);
    expect(result.data?.phone).toBe('11912345678');
  });

  it('rejects a phone without a valid DDD', () => {
    const result = createLeadSchema.safeParse(validPayload({ phone: '01912345678' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe um telefone válido com DDD.');
  });

  it('rejects a phone without DDD (9 digits)', () => {
    const result = createLeadSchema.safeParse(validPayload({ phone: '912345678' }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe um telefone válido com DDD.');
  });

  it('rejects an 11-digit phone without the mobile 9 prefix', () => {
    const result = createLeadSchema.safeParse(validPayload({ phone: '11812345678' }));
    expect(result.success).toBe(false);
  });

  it('rejects a repeated questionId', () => {
    const result = createLeadSchema.safeParse(
      validPayload({
        answers: [
          { questionId: QUESTION_ID, optionId: OPTION_ID },
          { questionId: QUESTION_ID, optionId: OPTION_ID },
        ],
      }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Cada pergunta deve ser respondida apenas uma vez.');
  });

  it('accepts distinct questionIds', () => {
    const result = createLeadSchema.safeParse(
      validPayload({
        answers: [
          { questionId: QUESTION_ID, optionId: OPTION_ID },
          { questionId: OTHER_QUESTION_ID, optionId: OPTION_ID },
        ],
      }),
    );
    expect(result.success).toBe(true);
  });

  it('rejects an empty answers array', () => {
    const result = createLeadSchema.safeParse(validPayload({ answers: [] }));
    expect(result.success).toBe(false);
  });
});

describe('signInSchema', () => {
  it('requires a non-empty password', () => {
    const result = signInSchema.safeParse({ email: 'admin@quizzle.dev', password: '' });
    expect(result.success).toBe(false);
  });

  it('normalizes the e-mail', () => {
    const result = signInSchema.safeParse({ email: ' Admin@Quizzle.dev ', password: 'secret' });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe('admin@quizzle.dev');
  });
});

describe('listLeadsQuerySchema', () => {
  it('applies defaults for page and pageSize', () => {
    const result = listLeadsQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it('coerces numeric query strings', () => {
    const result = listLeadsQuerySchema.parse({ page: '3', pageSize: '50' });
    expect(result.page).toBe(3);
    expect(result.pageSize).toBe(50);
  });

  it('rejects pageSize above 100', () => {
    const result = listLeadsQuerySchema.safeParse({ pageSize: '101' });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown band', () => {
    const result = listLeadsQuerySchema.safeParse({ band: 'desconhecida' });
    expect(result.success).toBe(false);
  });
});

describe('exportLeadsQuerySchema', () => {
  it('accepts a valid band and trims the search', () => {
    const result = exportLeadsQuerySchema.parse({ search: '  ana  ', band: 'bom_caminho' });
    expect(result.search).toBe('ana');
    expect(result.band).toBe('bom_caminho');
  });
});
