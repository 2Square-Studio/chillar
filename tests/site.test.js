import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import { WORDS } from '../js/words.js';

test('every offline file exists', () => {
  const list = read('sw.js', 'utf8').match(/'\.\/[^']+'/g).map((s) => s.slice(3, -1));
  assert.ok(list.length > 8);
  for (const f of list) assert.ok(existsSync(f), f);
});

test('both languages have the same words, and the page uses only those', () => {
  assert.deepEqual(Object.keys(WORDS.hi).sort(), Object.keys(WORDS.en).sort());
  for (const [, k] of read('index.html', 'utf8').matchAll(/data-(?:t|label|alt)="(\w+)"/g)) assert.ok(k in WORDS.hi, k);
});

test('every word used in the scripts exists', () => {
  const code = ['js/app.js', 'js/fun.js'].map((f) => read(f, 'utf8')).join('');
  for (const [, k] of code.matchAll(/\bw\('(\w+)'/g)) assert.ok(k in WORDS.hi, k);
});
