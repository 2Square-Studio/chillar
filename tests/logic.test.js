import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import * as M from '../js/money.js';
import { readRates } from '../js/rates.js';

const plan = (o = {}) => L.newPlan({ start: '2027-01-01', days: 365, step: 2, ...o });
const sumOf = (p, days) => days.reduce((t, d) => t + L.boxAmount(p, d), 0);

test('totals for a year', () => {
  assert.equal(L.summary(plan({ step: 1 }), '2027-01-01').goal, 66795);
  assert.equal(L.summary(plan(), '2027-01-01').goal, 133590);
});

test('₹2 till June, ₹3 from July', () => {
  const p = L.changeStep(plan(), 182, 3);
  assert.equal(L.addDays(p.start, 181), '2027-07-01');
  assert.equal(L.boxAmount(p, 181), 362);
  assert.equal(L.boxAmount(p, 182), 546);
  assert.equal(L.summary(p, '2027-01-01').goal, 183914);
  assert.equal(L.summary(L.removeStep(p, 182), '2027-01-01').goal, 133590);
});

test('a filled box keeps its amount after the step changes', () => {
  let p = L.fill(plan(), [200], '2027-01-05');
  p = L.changeStep(p, 182, 3);
  assert.equal(L.boxAmount(p, 200), 400);
  assert.equal(L.boxAmount(p, 201), 603);
});

test('ahead, behind and money still to bank', () => {
  let p = L.fill(plan(), [1, 2, 50], '2027-01-03');
  const s = L.summary(p, '2027-01-03');
  assert.deepEqual([s.saved, s.due, s.ahead, s.unbanked, s.dayNo], [106, 12, 94, 106, 3]);
  p = { ...p, banked: 106 };
  assert.equal(L.summary(p, '2027-01-03').unbanked, 0);
  assert.equal(L.summary(L.empty(p, [50]), '2027-01-03').unbanked, -100);
});

test('pickBoxes never repeats a box or overspends, and always finds the best total', () => {
  for (let run = 0; run < 300; run++) {
    const days = 1 + Math.floor(Math.random() * 11);
    let p = L.newPlan({ start: '2027-01-01', days, step: 1 + Math.floor(Math.random() * 4) });
    if (days > 4) p = L.changeStep(p, 4, 1 + Math.floor(Math.random() * 9));
    p = L.fill(p, [1 + Math.floor(Math.random() * days)], '2027-01-01');
    const money = Math.floor(Math.random() * 200);
    const r = L.pickBoxes(p, money);
    assert.equal(new Set(r.days).size, r.days.length);
    assert.ok(r.days.every((d) => !p.done[d]));
    assert.equal(sumOf(p, r.days), r.used);
    assert.equal(r.used + r.left, money);
    const open = L.boxes(p).filter((b) => !b.done).map((b) => b.amount);
    let best = 0;
    for (let m = 0; m < 1 << open.length; m++) {
      let t = 0; for (let i = 0; i < open.length; i++) if (m >> i & 1) t += open[i];
      if (t <= money && t > best) best = t;
    }
    assert.equal(r.used, best);
  }
});

test('pickBoxes is quick on a large sum', () => {
  const p = plan({ step: 10 });
  const t = Date.now();
  assert.equal(L.pickBoxes(p, 300000).used, 300000);
  assert.ok(Date.now() - t < 1500);
});

test('big steps: ₹1,000 a day, and a jar that mixes ₹2 with ₹1,00,000', () => {
  const p = plan({ step: 1000 });
  assert.equal(L.summary(p, '2027-01-01').goal, 66795000);
  const r = L.pickBoxes(p, 5000500);
  assert.deepEqual([r.used, r.left], [5000000, 500]);
  const mix = L.changeStep(plan(), 182, L.MAX_STEP), t = Date.now(), m = L.pickBoxes(mix, 987654321);
  assert.equal(sumOf(mix, m.days), m.used);
  assert.equal(new Set(m.days).size, m.days.length);
  assert.equal(m.used + m.left, 987654321);
  assert.ok(Date.now() - t < 1500);
  assert.deepEqual(L.readBackup(JSON.stringify(L.fill(mix, [365], '2027-01-01'))).done[365].amount, 36500000);
  assert.deepEqual([9999, 36500, 365000, 36500000].map(L.short), ['9,999', '36.5K', '3.65L', '3.65Cr']);
});

test('fitStep leaves a cushion and says no when nothing is spare', () => {
  const r = L.fitStep({ income: 70000, spend: 40000, big: 78000 });
  assert.equal(r.step, 3);
  assert.equal(r.total, 200385);
  assert.equal(L.fitStep({ income: 20000, spend: 21000 }).step, 0);
});

test('backup round trip, and bad files are refused', () => {
  const p = L.fill(L.changeStep(plan(), 182, 3), [1, 9], '2027-01-02');
  assert.deepEqual(L.readBackup(JSON.stringify(p)), p);
  for (const bad of ['', '{}', 'null', JSON.stringify({ ...p, days: 9999 }), JSON.stringify({ ...p, done: { 900: { amount: 1, date: '2027-01-01' } } }), JSON.stringify({ ...p, start: '2027-02-31' })]) {
    assert.equal(L.readBackup(bad), null);
  }
});

test('UPI ids and links', () => {
  assert.ok(L.isUpi('someone@oksbi'));
  assert.ok(!L.isUpi('someone'));
  assert.match(L.upiLink('a.b@oksbi', 56), /pa=a\.b%40oksbi.*am=56&cu=INR/);
});

const onDays = (...days) => days.reduce((p, d, i) => L.fill(p, [i + 1], d), plan());
const run = (from, n) => Array.from({ length: n }, (_, i) => L.addDays(from, i));

test('streak: forgives two missed days a month, not three, and keeps the best', () => {
  assert.deepEqual(L.streaks(plan(), '2027-01-05'), { now: 0, best: 0, today: false });
  assert.equal(L.streaks(onDays(...run('2027-01-01', 7)), '2027-01-07').now, 7);
  assert.equal(L.streaks(onDays(...run('2027-01-01', 7)), '2027-01-08').now, 7);       // today is still open
  assert.equal(L.streaks(onDays('2027-01-01', '2027-01-03', '2027-01-05'), '2027-01-05').now, 3);
  assert.equal(L.streaks(onDays('2027-01-01', '2027-01-03', '2027-01-05', '2027-01-07'), '2027-01-07').now, 1);
  assert.equal(L.streaks(onDays('2027-01-28', '2027-01-31', '2027-02-03'), '2027-02-03').now, 3); // two in each month
  const old = L.streaks(onDays(...run('2027-01-01', 30)), '2027-03-20');
  assert.deepEqual([old.now, old.best], [0, 30]);
});

test('mystery box stays under the limit and never repeats a filled box', () => {
  const p = L.fill(plan(), [1, 2, 3], '2027-01-01');
  for (let i = 0; i < 200; i++) { const b = L.mystery(p, 20); assert.ok(b.amount <= 20 && b.day > 3); }
  assert.equal(L.mystery(p, 6), null);
});

test('jodi card survives a link, and rubbish is refused', () => {
  const j = { id: 'ab12cd', name: 'प्रिया ❤️', saved: 420, goal: 133590, date: '2027-01-09' };
  const code = L.jodiCode(j);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(L.readJodi(`https://x.in/chillar/#jodi-${code}`), j);
  assert.deepEqual(L.readJodi(` ${code}\n`), j);
  for (const bad of ['', 'hello', 'https://x.in/', code.slice(0, 30), L.jodiCode({ ...j, saved: 1e9 }), L.jodiCode({ ...j, name: '  ' }), L.jodiCode({ ...j, saved: '<b>' })]) assert.equal(L.readJodi(bad), null);
});

test('money: rupees are unchanged, cents never round away', () => {
  assert.equal(M.money(133590), L.inr(133590));
  assert.deepEqual(['USD', 'AED', 'JPY', 'NPR'].map((c) => M.money(133590, c)), ['$1,335.90', 'AED\u00a01,335.90', '¥133,590', 'Rs\u00a01,33,590']);
  assert.equal(M.money(500, 'USD'), '$5');
  assert.deepEqual([9999, 36500, 365000, 36500000].map((n) => M.small(n)), [9999, 36500, 365000, 36500000].map(L.short));
  assert.deepEqual([5, 365, 3650000, 365000000].map((n) => M.small(n, 'USD')), ['0.05', '3.65', '36.5K', '3.65M']);
  assert.equal(L.summary(plan({ step: 1, cur: 'USD' }), '2027-01-01').goal, 66795); // the penny challenge: $667.95
  for (const c of Object.values(M.CUR)) assert.ok(c.steps.every((s) => Number.isInteger(s) && s <= L.MAX_STEP));
});

test('typing money in rupees and in dollars', () => {
  assert.deepEqual(['1234567', '12.5', '0', ''].map((s) => M.typed(s)), ['12,34,567', '125', '', '']);
  assert.deepEqual(['1234.567', '.5', '12.', '0.05', '1,234'].map((s) => M.typed(s, 'USD')), ['1,234.56', '0.5', '12.', '0.05', '1,234']);
  assert.deepEqual(['1,234.56', '0.05', '19.99', '0.29', ''].map((s) => M.units(s, 'USD')), [123456, 5, 1999, 29, 0]);
  assert.equal(M.units('1,00,000'), 100000);
  for (const n of [1, 29, 12345, 100000]) for (const c of Object.keys(M.CUR)) assert.equal(M.units(M.plain(n, c), c), n);
});

test('rupee examples in the words turn into the chosen currency', () => {
  assert.equal(M.inWords('₹2 saves ₹1,33,590 in rupees', 'USD'), '$0.02 saves $1,335.90 in US dollars');
  assert.equal(M.inWords('₹2 par ₹1,33,590, ₹5 par', 'USD'), '$0.02 par $1,335.90, $0.05 par');
  assert.equal(M.inWords('₹2 in rupees', 'INR'), '₹2 in rupees');
});

test('old jars are in rupees, and a jar keeps its currency in a backup and a pair link', () => {
  const { cur, ...old } = plan();
  assert.equal(L.readBackup(JSON.stringify(old)).cur, 'INR');
  assert.equal(L.readBackup(JSON.stringify(plan({ cur: 'USD' }))).cur, 'USD');
  assert.equal(L.readBackup(JSON.stringify(plan({ cur: 'XXX' }))), null);
  assert.equal(L.readBackup(JSON.stringify(plan({ cur: 'toString' }))), null);
  const j = { id: 'ab12cd', name: 'Sam', saved: 420, goal: 66795, date: '2027-01-09', cur: 'USD' };
  assert.deepEqual(L.readJodi(L.jodiCode(j)), j);
  assert.equal(L.readJodi(L.jodiCode({ ...j, cur: 'XXX' })), null);
});

test('exchange rates: converts both ways, refuses a broken answer', () => {
  const list = Object.keys(M.CUR).map((quote) => ({ date: '2027-01-01', base: 'USD', quote, rate: quote === 'INR' ? 93.54 : 2 })), got = readRates(list);
  assert.equal(got.date, '2027-01-01');
  assert.equal(M.convert(100, 'USD', 'INR', got.rates), 94);      // one dollar
  assert.equal(M.convert(9354, 'INR', 'USD', got.rates), 10000);  // is $100
  assert.equal(M.convert(7, 'INR', 'INR', null), 7);
  assert.equal(M.convert(7, 'INR', 'USD', null), null);
  assert.equal(M.oneIs('USD', 'INR', got.rates), '₹93.54');
  assert.equal(M.oneIs('INR', 'USD', got.rates), '$0.0107');
  for (const bad of [null, {}, [], list.slice(1), list.map((x) => ({ ...x, rate: x.quote === 'INR' ? 0 : x.rate }))]) assert.equal(readRates(bad), null);
});

test('the time zone only gives a suggestion', () => {
  assert.deepEqual(['Asia/Kolkata', 'America/New_York', 'America/Toronto', 'Europe/London', 'Asia/Dubai', 'Moon/Base', ''].map(M.guess), [null, 'USD', 'CAD', 'GBP', 'AED', null, null]);
});

test('an invite carries only the challenge, and a broken one is ignored', () => {
  const p = L.newPlan({ start: '2027-01-02', days: 365, step: 2, cur: 'USD' });
  assert.equal(L.inviteHash(p), '#with-USD-2-365');
  assert.deepEqual(L.readInvite(L.inviteHash(p)), { cur: 'USD', step: 2, days: 365 });
  for (const h of ['#with-XXX-2-365', '#with-INR-0-365', '#with-INR-999999-365', '#with-INR-2-400', '#with-INR-2', '#with-INR-<b>-365']) assert.equal(L.readInvite(h), null, h);
});

test('days off keep a streak alive, and waking up keeps the old ones', () => {
  let p = plan();
  p = L.fill(p, [1], '2027-01-01'); p = L.rest(p, '2027-01-02', '2027-01-20'); p = L.fill(p, [2], '2027-01-21');
  assert.equal(L.streaks(p, '2027-01-21').now, 2);
  assert.equal(L.streaks({ ...p, rest: undefined }, '2027-01-21').now, 1);
  assert.deepEqual(L.wake(p, '2027-01-04').rest, ['2027-01-02', '2027-01-03']);
  assert.equal('rest' in L.wake(p, '2027-01-02'), false);
  assert.deepEqual(L.readBackup(JSON.stringify(p)).rest.length, 19);
  assert.equal('rest' in L.readBackup(JSON.stringify(plan())), false);
});
test('missed days still break a streak after the two that are forgiven', () => {
  let p = L.fill(plan(), [1], '2027-01-01'); p = L.fill(p, [2], '2027-01-05');
  assert.equal(L.streaks(p, '2027-01-05').now, 1);
});
test('a tight month: month ends, lighter steps and the pocket boxes', () => {
  assert.deepEqual(['2027-01-02', '2027-02-10', '2028-02-01', '2027-12-31'].map(L.monthEnd), ['2027-01-31', '2027-02-28', '2028-02-29', '2027-12-31']);
  const p = L.changeStep(plan({ step: 10 }), 200, 20), l = L.lighten(p, '2027-01-11');
  assert.deepEqual(l.steps, [{ from: 1, step: 10 }, { from: 11, step: 5 }, { from: 200, step: 10 }]);
  assert.equal(L.lighten(plan({ step: 1 }), '2027-01-11'), null);
  assert.equal(L.lighten(plan(), '2028-06-01'), null);
  const q = L.pocket(L.fill(plan(), [1, 365], '2027-01-01'));
  assert.deepEqual([q.small.day, q.big.day], [2, 364]);
  assert.equal(L.pocket(L.fill(plan({ days: 2 }), [1], '2027-01-01')).big, null);
});
