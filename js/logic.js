/** Pure rules: no DOM, no storage. Every amount is a whole unit of the jar's currency: a rupee, or a cent (see money.js). */
import { isCur } from './money.js';

export const VERSION = 1;
export const MAX_STEP = 100000;
const DAY_MS = 86400000;

const toUTC = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  && !Number.isNaN(toUTC(s)) && new Date(toUTC(s)).toISOString().slice(0, 10) === s;
export const addDays = (s, n) => new Date(toUTC(s) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY_MS);
export const localToday = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

/** Short form for a small box: 36,500 is 36.5K, 3,65,000 is 3.65L. */
export const short = (n) => (n < 10000 ? n.toLocaleString('en-IN') : n < 1e5 ? `${+(n / 1000).toFixed(1)}K` : n < 1e7 ? `${+(n / 1e5).toFixed(2)}L` : `${+(n / 1e7).toFixed(2)}Cr`);

export function newPlan({ start, days, step, cur = 'INR' }) {
  return { version: VERSION, cur, start, days, steps: [{ from: 1, step }], done: {}, banked: 0 };
}

/** The step in force on a box. `steps` is sorted by `from`. */
export function stepOn(plan, day) {
  let s = plan.steps[0].step;
  for (const x of plan.steps) if (x.from <= day) s = x.step;
  return s;
}

/** A filled box keeps the amount it was filled with, even if the step changes later. */
export const boxAmount = (plan, day) => plan.done[day]?.amount ?? day * stepOn(plan, day);

export const boxes = (plan) => Array.from({ length: plan.days }, (_, i) =>
  ({ day: i + 1, date: addDays(plan.start, i), amount: boxAmount(plan, i + 1), done: !!plan.done[i + 1] }));

export function summary(plan, today) {
  const all = boxes(plan);
  const sum = (list) => list.reduce((t, b) => t + b.amount, 0);
  const saved = sum(all.filter((b) => b.done));
  const goal = sum(all);
  const dayNo = daysBetween(plan.start, today) + 1;
  const due = sum(all.filter((b) => b.day <= dayNo));
  return {
    saved, goal, dayNo, due, ahead: saved - due,
    count: Object.keys(plan.done).length,
    unbanked: saved - plan.banked,
    progress: goal ? saved / goal : 0,
  };
}

/** From box `from` onwards use `step`. Later changes stay; one on the same day is replaced. */
export function changeStep(plan, from, step) {
  const steps = plan.steps.filter((x) => x.from !== from).concat({ from, step }).sort((a, b) => a.from - b.from);
  return { ...plan, steps };
}

export function removeStep(plan, from) {
  return from === 1 ? plan : { ...plan, steps: plan.steps.filter((x) => x.from !== from) };
}

export function fill(plan, days, date) {
  const done = { ...plan.done };
  for (const d of days) if (!done[d] && d >= 1 && d <= plan.days) done[d] = { amount: boxAmount(plan, d), date };
  return { ...plan, done };
}

export function empty(plan, days) {
  const done = { ...plan.done };
  for (const d of days) delete done[d];
  return { ...plan, done };
}

/**
 * Turns "I have ₹X" into boxes. Uses as much of X as open boxes allow, biggest boxes first.
 * Classic subset-sum: first[s] is the item that first reached the sum s, so walking back
 * from s always meets earlier items and no box is used twice.
 */
export function pickBoxes(plan, money) {
  const open = boxes(plan).filter((b) => !b.done).sort((a, b) => b.amount - a.amount);
  const total = open.reduce((t, b) => t + b.amount, 0);
  money = Math.floor(money);
  if (!(money > 0) || !open.length) return { days: [], used: 0, left: Math.max(0, money || 0) };
  if (money >= total) return { days: open.map((b) => b.day), used: total, left: money - total };
  const asked = money, days = [];
  /* Work in the largest unit that divides every box, so ₹1,000 steps stay small. */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const unit = open.reduce((u, b) => gcd(u, b.amount), 0);
  /* A huge sum takes its biggest boxes straight away and leaves the fine fitting for the end. */
  while (open.length && money / unit > 400000) {
    const b = open.shift();
    if (b.amount <= money) { days.push(b.day); money -= b.amount; }
  }
  money = Math.floor(money / unit);
  const first = new Int16Array(money + 1).fill(-1);
  first[0] = -2;
  let top = 0;
  for (let i = 0; i < open.length && first[money] === -1; i++) {
    const v = open[i].amount / unit;
    for (let s = Math.min(money, top + v); s >= v; s--) {
      if (first[s] === -1 && first[s - v] !== -1 && first[s - v] !== i) first[s] = i;
    }
    top = Math.min(money, top + v);
  }
  let used = money;
  while (first[used] === -1) used--;
  for (let s = used; s > 0;) { const b = open[first[s]]; days.push(b.day); s -= b.amount / unit; }
  used = days.reduce((t, d) => t + boxAmount(plan, d), 0);
  return { days, used, left: asked - used };
}

/** Which daily step suits a salary. Leaves a fifth of the year's spare money untouched. */
export function fitStep({ income, spend, big = 0, days = 365 }) {
  const monthly = income - spend;
  const year = Math.round(monthly * (days / 365) * 12) - big;
  const boxesSum = (days * (days + 1)) / 2;
  const total = (s) => s * boxesSum;
  const lastMonth = (s) => { let t = 0; for (let d = Math.max(1, days - 30); d <= days; d++) t += d * s; return t; };
  const options = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 25, 50, 75, 100, 150, 200, 300, 500, 1000];
  const step = options.filter((s) => total(s) <= year * 0.8).pop() ?? 0;
  return { monthly, year, step, total: total(step), left: year - total(step), lastMonth: lastMonth(step) };
}

export const isUpi = (s) => /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/.test(s);
export const upiLink = (id, amount) =>
  `upi://pay?pa=${encodeURIComponent(id)}&pn=${encodeURIComponent('Mera savings')}&am=${amount}&cu=INR&tn=${encodeURIComponent('Chillar')}`;

/* ---- no pressure: days off, and a lighter challenge ---- */
export const resting = (plan, date) => !!plan.rest?.includes(date);
/** Days off never break the streak. */
export function rest(plan, from, to = from) {
  const days = new Set(plan.rest ?? []);
  for (let d = from; d <= to; d = addDays(d, 1)) days.add(d);
  return { ...plan, rest: [...days].sort() };
}
/** Ends the days off from `date` on. Earlier ones stay, so an old streak is not lost. */
export function wake(plan, date) {
  const { rest: days = [], ...p } = plan, kept = days.filter((d) => d < date);
  return kept.length ? { ...p, rest: kept } : p;
}
export const monthEnd = (date) => addDays(`${addDays(`${date.slice(0, 7)}-01`, 31).slice(0, 7)}-01`, -1);
/** The smallest and the biggest open box: one for a light day, one for a good day. */
export function pocket(plan) {
  const open = boxes(plan).filter((b) => !b.done).sort((a, b) => a.amount - b.amount || a.day - b.day);
  return { small: open[0] ?? null, big: open.length > 1 ? open.at(-1) : null };
}
/** Halves every step from today on. Null when the step cannot get smaller. */
export function lighten(plan, today) {
  const day = Math.max(1, daysBetween(plan.start, today) + 1);
  if (day > plan.days) return null;
  const half = (s) => Math.max(1, Math.floor(s / 2)), step = stepOn(plan, day);
  const next = changeStep(plan, day, half(step));
  next.steps = next.steps.map((x) => (x.from > day ? { ...x, step: half(x.step) } : x));
  return summary(next, today).goal < summary(plan, today).goal ? next : null;
}

/** An invite holds only the challenge (currency, step, days). Never a name, a date or what is saved. */
export function inviteHash(plan) {
  return `#with-${plan.cur ?? 'INR'}-${plan.steps.at(-1).step}-${plan.days}`;
}
export function readInvite(hash) {
  const m = /^#with-([A-Z]{3})-(\d{1,6})-(\d{1,3})$/.exec(hash);
  if (!m || !isCur(m[1])) return null;
  const step = Number(m[2]), days = Number(m[3]);
  return step >= 1 && step <= MAX_STEP && [100, 181, 365].includes(days) ? { cur: m[1], step, days } : null;
}

/** Checks a backup before it replaces anything. Returns a clean plan or null. */
export function readBackup(text) {
  let p;
  try { p = JSON.parse(text); } catch { return null; }
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  if (!p || p.version !== VERSION || !isDate(p.start) || !int(p.days, 1, 366)) return null;
  if (p.cur !== undefined && !isCur(p.cur)) return null; // jars made before currencies are in rupees
  if (!Array.isArray(p.steps) || !p.steps.length || p.steps[0]?.from !== 1) return null;
  if (!p.steps.every((x, i) => int(x?.from, 1, p.days) && int(x.step, 1, MAX_STEP) && (!i || x.from > p.steps[i - 1].from))) return null;
  if (!p.done || typeof p.done !== 'object' || !int(p.banked, 0, 1e12)) return null;
  const done = {};
  for (const [k, v] of Object.entries(p.done)) {
    if (!int(Number(k), 1, p.days) || !int(v?.amount, 1, 366 * MAX_STEP) || !isDate(v.date)) return null;
    done[Number(k)] = { amount: v.amount, date: v.date };
  }
  const off = [...new Set(Array.isArray(p.rest) ? p.rest.filter(isDate) : [])].sort().slice(-800);
  return { version: VERSION, cur: p.cur ?? 'INR', start: p.start, days: p.days, steps: p.steps.map(({ from, step }) => ({ from, step })), done, banked: p.banked, ...(off.length ? { rest: off } : {}) };
}

/**
 * Days in a row with at least one box. Two missed days in each calendar month are forgiven.
 * Days off do not count as missed. Today only counts once a box is filled, and never breaks the run.
 */
export const GRACE = 2;
export function streaks(plan, today) {
  const dates = [...new Set(Object.values(plan.done).map((d) => d.date))].filter((d) => d <= today).sort();
  const off = new Set(plan.rest ?? []);
  let run = 0, best = 0, used = {}, last = null;
  const bridge = (from, to) => {           // the missed days strictly between two dates
    for (let d = addDays(from, 1); d < to; d = addDays(d, 1)) {
      if (off.has(d)) continue;
      const m = d.slice(0, 7);
      used[m] = (used[m] || 0) + 1;
      if (used[m] > GRACE) return false;
    }
    return true;
  };
  for (const d of dates) {
    if (last && bridge(last, d)) run += 1;
    else { run = 1; used = {}; }
    best = Math.max(best, run);
    last = d;
  }
  return { now: last && bridge(last, today) ? run : 0, best, today: last === today };
}
export const MEDALS = [7, 30, 100];

/** A random open box worth `max` or less. */
export function mystery(plan, max, rand = Math.random) {
  const open = boxes(plan).filter((b) => !b.done && b.amount <= max);
  return open.length ? open[Math.floor(rand() * open.length)] : null;
}

/* ---- jodi: a small card about one jar, sent as a link or code. No server is involved. ---- */
export function jodiCode({ id, name, saved, goal, date, cur = 'INR' }) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, id, name, saved, goal, date, ...(cur === 'INR' ? [] : [cur])]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function cleanJodi(j) {
  const ok = j && /^[a-z0-9]{4,24}$/.test(j.id) && typeof j.name === 'string' && isDate(j.date)
    && Number.isInteger(j.saved) && Number.isInteger(j.goal) && j.saved >= 0 && j.goal > 0 && j.goal <= 1e12 && j.saved <= j.goal && (j.cur === undefined || isCur(j.cur));
  const name = ok && j.name.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24);
  return name ? { id: j.id, name, saved: j.saved, goal: j.goal, date: j.date, ...(j.cur && j.cur !== 'INR' ? { cur: j.cur } : {}) } : null;
}
export function readJodi(text) {
  const m = /(?:#jodi-|^)([A-Za-z0-9_-]{20,600})$/.exec(String(text).trim());
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const [v, id, name, saved, goal, date, cur] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    return v === 1 ? cleanJodi({ id, name, saved, goal, date, cur }) : null;
  } catch { return null; }
}
