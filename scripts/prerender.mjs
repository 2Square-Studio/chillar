/** Writes the Hinglish words into index.html, so search engines and slow phones see text before any script runs. */
import { readFileSync, writeFileSync } from 'node:fs';
import { WORDS } from '../js/words.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const render = (html) => html.replace(/(<(\w+)\b[^>]*\bdata-t="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) =>
  (typeof WORDS.hi[key] === 'string' ? open + esc(WORDS.hi[key]) + close : m));

if (process.argv[1]?.endsWith('prerender.mjs')) writeFileSync('index.html', render(readFileSync('index.html', 'utf8')));
