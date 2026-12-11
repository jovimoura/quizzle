import { describe, expect, it } from 'vitest';
import { toCsv, type CsvColumn } from '../utils/csv.js';

type Row = { name: string; score: number };

const columns: CsvColumn<Row>[] = [
  { header: 'nome', value: (row) => row.name },
  { header: 'pontuacao', value: (row) => row.score },
];

const BOM = '﻿';

describe('toCsv', () => {
  it('starts with a UTF-8 BOM', () => {
    expect(toCsv([], columns).startsWith(BOM)).toBe(true);
  });

  it('uses ; as separator and \\r\\n as line break, ending each line with \\r\\n', () => {
    const csv = toCsv([{ name: 'Ana', score: 72 }], columns);

    expect(csv).toBe(`${BOM}nome;pontuacao\r\nAna;72\r\n`);
  });

  it('writes only the header when there are no rows', () => {
    expect(toCsv([], columns)).toBe(`${BOM}nome;pontuacao\r\n`);
  });

  it('quotes cells containing a semicolon', () => {
    const csv = toCsv([{ name: 'Silva; Ana', score: 10 }], columns);

    expect(csv).toContain('"Silva; Ana";10');
  });

  it('quotes cells containing double quotes and doubles them', () => {
    const csv = toCsv([{ name: 'Ana "A" Silva', score: 10 }], columns);

    expect(csv).toContain('"Ana ""A"" Silva";10');
  });

  it('quotes cells containing line breaks', () => {
    const csv = toCsv([{ name: 'Linha 1\nLinha 2', score: 10 }], columns);

    expect(csv).toContain('"Linha 1\nLinha 2";10');
  });

  it.each([
    ['=', '=SOMA(A1)', "'=SOMA(A1);0"],
    ['+', '+55 11 9999', "'+55 11 9999;0"],
    ['-', '-1', "'-1;0"],
    ['@', '@usuario', "'@usuario;0"],
    ['tab', '\tcelula', "'\tcelula;0"],
  ])('neutralizes cells starting with %s', (_label, name, expectedLine) => {
    const csv = toCsv([{ name, score: 0 }], columns);

    expect(csv).toContain(`${expectedLine}\r\n`);
  });

  it('neutralizes and quotes cells starting with carriage return', () => {
    const csv = toCsv([{ name: '\rcelula', score: 0 }], columns);

    expect(csv).toContain(`"'\rcelula";0\r\n`);
  });

  it('does not prefix cells where the formula character is not the first character', () => {
    const csv = toCsv([{ name: 'Ana=Silva', score: 0 }], columns);

    expect(csv).toContain('Ana=Silva;0');
  });

  it('does not prefix numeric cells that are positive', () => {
    const csv = toCsv([{ name: 'Ana', score: 100 }], columns);

    expect(csv).toContain('Ana;100');
  });
});
