import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import { WORDS } from '../js/words.js';
import { render } from '../scripts/prerender.mjs';

test('every offline file exists', () => {
  const list = read('sw.js', 'utf8').match(/'\.\/[^']+'/g).map((s) => s.slice(3, -1));
  assert.ok(list.length > 8);
  for (const f of list) assert.ok(existsSync(f.endsWith('/') ? `${f}index.html` : f || '.'), f);
});

test('both languages have the same words, and the page uses only those', () => {
  assert.deepEqual(Object.keys(WORDS.hi).sort(), Object.keys(WORDS.en).sort());
  for (const [, k] of read('index.html', 'utf8').matchAll(/data-(?:t|label|alt)="(\w+)"/g)) assert.ok(k in WORDS.hi, k);
});

test('every page counts visits, and never sends what follows the # (Jodi links hold a name and an amount)', () => {
  for (const p of ['index.html', '365-days-saving-challenge/index.html', 'salary-mein-kitna-bachaye/index.html', '100-days-saving-challenge/index.html', 'saving-challenge-without-pressure/index.html']) {
    const tags = read(p, 'utf8').match(/<script[^>]*umami[^>]*>/g) ?? [];
    assert.equal(tags.length, 1, p);
    assert.match(tags[0], /data-exclude-hash="true"/, p);
    assert.match(tags[0], /data-domains="chillar\.2squarestudio\.in"/, p);
  }
});

test('every word used in the scripts exists', () => {
  const code = ['js/app.js', 'js/fun.js'].map((f) => read(f, 'utf8')).join('');
  for (const [, k] of code.matchAll(/\bw\('(\w+)'/g)) assert.ok(k in WORDS.hi, k);
});

test('index.html holds the current words (run: npm run words)', () => {
  const html = read('index.html', 'utf8');
  assert.equal(render(html), html);
  assert.ok(html.includes(WORDS.en.heroText));
});

test('pages: own canonical, one h1, valid schema, listed in the sitemap', () => {
  const map = read('sitemap.xml', 'utf8');
  for (const p of ['', '365-days-saving-challenge/', 'salary-mein-kitna-bachaye/', '100-days-saving-challenge/', 'saving-challenge-without-pressure/']) {
    const html = read(`${p}index.html`, 'utf8'), url = `https://chillar.2squarestudio.in/${p}`;
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), p);
    assert.equal(html.match(/<h1/g).length, 1, p);
    JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.ok(map.includes(`<loc>${url}</loc>`));
  }
});

test('every chart PDF linked on the chart page exists', () => {
  const files = [...read('365-days-saving-challenge/index.html', 'utf8').matchAll(/href="([^"]+\.pdf)"/g)].map((m) => m[1]);
  assert.equal(files.length, 4);
  for (const f of files) assert.equal(read(`365-days-saving-challenge/${f}`).subarray(0, 5).toString(), '%PDF-', f);
});

test('every 100 day PDF and every link between our pages exists', () => {
  for (const p of ['100-days-saving-challenge', 'saving-challenge-without-pressure']) {
    for (const [, h] of read(`${p}/index.html`, 'utf8').matchAll(/href="(?!https?:)([^"#?]+)/g)) assert.ok(existsSync(new URL(`../${p}/${h}${h.endsWith('/') ? 'index.html' : ''}`, import.meta.url)), h);
  }
});
