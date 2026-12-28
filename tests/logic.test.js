import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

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
