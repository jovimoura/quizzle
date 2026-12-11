// CSV serialization helpers (pure, no database access). See CLAUDE.md sections 4.2 and 5.

const SEPARATOR = ';';
const LINE_BREAK = '\r\n';
// UTF-8 byte order mark so spreadsheet tools detect the encoding.
const BOM = '﻿';
// Cells starting with these characters could be interpreted as formulas by spreadsheets (CSV injection).
const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r'];

export type CsvCell = string | number;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvCell;
}

/**
 * Serializes rows as CSV: `;` separator, `\r\n` line breaks, UTF-8 BOM at the start.
 * Cells with `;`, `"`, or line breaks are quoted; quotes inside cells are doubled.
 * Cells starting with `= + - @ \t \r` get a leading `'` to neutralize formula injection.
 */
export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const headerLine = columns.map((column) => escapeCell(column.header)).join(SEPARATOR);
  const dataLines = rows.map((row) =>
    columns.map((column) => escapeCell(String(column.value(row)))).join(SEPARATOR),
  );

  return BOM + [headerLine, ...dataLines].map((line) => line + LINE_BREAK).join('');
}

function escapeCell(raw: string): string {
  const value = neutralizeFormula(raw);

  if (/[";\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

function neutralizeFormula(value: string): string {
  return FORMULA_PREFIXES.some((prefix) => value.startsWith(prefix)) ? `'${value}` : value;
}
