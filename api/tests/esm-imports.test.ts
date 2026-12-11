import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Vercel runs the compiled API with plain Node ESM, which requires explicit extensions on
// relative imports. tsx/vitest resolve extensionless paths, so this guard catches regressions.
const ROOT = join(import.meta.dirname, '..');
const SOURCE_DIRS = ['db', 'routes', 'schemas', 'types', 'utils', 'server.ts'];
const RELATIVE_IMPORT = /(?:from\s+|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

function collectFiles(path: string): string[] {
  if (statSync(path).isFile()) return path.endsWith('.ts') ? [path] : [];
  return readdirSync(path).flatMap((entry) => collectFiles(join(path, entry)));
}

describe('ESM relative imports', () => {
  it('always use an explicit .js extension', () => {
    const offenders = SOURCE_DIRS.flatMap((dir) => collectFiles(join(ROOT, dir))).flatMap((file) =>
      [...readFileSync(file, 'utf-8').matchAll(RELATIVE_IMPORT)]
        .map((match) => match[1] ?? '')
        .filter((specifier) => !specifier.endsWith('.js'))
        .map((specifier) => `${relative(ROOT, file)} → ${specifier}`),
    );

    expect(offenders).toEqual([]);
  });
});
