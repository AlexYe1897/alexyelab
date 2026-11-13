import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = await readFile(
  new URL('../src/utils/reading-font.ts', import.meta.url),
  'utf8',
);
const exports = {};
runInNewContext(
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
  { exports },
);
const {
  parseReadingFontPercent,
  READING_FONT_PERCENTAGES,
  READING_FONT_DEFAULT,
} = exports;

test('reading font accepts each supported step including both boundaries', () => {
  for (const value of READING_FONT_PERCENTAGES)
    assert.equal(parseReadingFontPercent(String(value)), value);
  assert.equal(READING_FONT_PERCENTAGES[0], 85);
  assert.equal(READING_FONT_PERCENTAGES.at(-1), 125);
});

test('corrupt or out-of-range saved font preferences fall back to the default', () => {
  for (const value of [
    null,
    '',
    ' ',
    '0',
    '84',
    '126',
    '102.5',
    'NaN',
    'Infinity',
    '120px',
    '<script>',
  ]) {
    assert.equal(
      parseReadingFontPercent(value),
      READING_FONT_DEFAULT,
      String(value),
    );
  }
});
