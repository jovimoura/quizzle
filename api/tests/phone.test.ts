import { describe, expect, it } from 'vitest';
import { formatPhone, isValidBrazilianPhone, normalizePhone } from '../utils/phone.js';

describe('normalizePhone', () => {
  it('removes every non-digit character', () => {
    expect(normalizePhone('(11) 91234-5678')).toBe('11912345678');
    expect(normalizePhone(' +55 (11) 3123-4567 ')).toBe('551131234567');
    expect(normalizePhone('11 9 1234-5678')).toBe('11912345678');
  });
});

describe('isValidBrazilianPhone', () => {
  it.each(['11912345678', '21987654321', '1131234567'])('accepts valid phone %s', (digits) => {
    expect(isValidBrazilianPhone(digits)).toBe(true);
  });

  it('accepts a masked input once normalized', () => {
    expect(isValidBrazilianPhone(normalizePhone('(11) 91234-5678'))).toBe(true);
    expect(isValidBrazilianPhone(normalizePhone('(11) 3123-4567'))).toBe(true);
  });

  it.each([
    ['DDD 01', '01912345678'],
    ['DDD with zero as second digit', '10912345678'],
    ['9 digits', '119123456'],
    ['12 digits', '119123456789'],
    ['11 digits without the 9 in third position', '11812345678'],
    ['empty string', ''],
    ['non-digit characters (mask not normalized)', '(11) 91234-5678'],
  ])('rejects %s', (_label, digits) => {
    expect(isValidBrazilianPhone(digits)).toBe(false);
  });
});

describe('formatPhone', () => {
  it('formats mobile numbers as (11) 91234-5678', () => {
    expect(formatPhone('11912345678')).toBe('(11) 91234-5678');
  });

  it('formats landline numbers as (11) 3123-4567', () => {
    expect(formatPhone('1131234567')).toBe('(11) 3123-4567');
  });

  it('strips non-digits before formatting', () => {
    expect(formatPhone('(11) 91234-5678')).toBe('(11) 91234-5678');
  });
});
