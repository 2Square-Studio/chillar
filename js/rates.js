/** Today's exchange rates from frankfurter.dev: free, no key. Only currency codes are asked for, never an amount. */
import { CUR } from './money.js';

const KEY = 'chillar.rates', HOURS = 12;
const codes = Object.keys(CUR).filter((c) => c !== 'USD');
let now = null;

/** Turns the answer into { date, rates }, or null when anything is missing or odd. */
export function readRates(list) {
  if (!Array.isArray(list)) return null;
  const rates = { USD: 1 };
  let date = '';
  for (const x of list) if (x?.base === 'USD' && x.quote !== 'USD' && Object.hasOwn(CUR, x.quote) && Number.isFinite(x.rate) && x.rate > 0) { rates[x.quote] = x.rate; if (!date || x.date < date) date = x.date; }
  return codes.every((c) => rates[c]) && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date, rates } : null;
}
export const ratesNow = () => now;
export async function loadRates() {
  let old = null;
  try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* none saved */ }
  if (!old || !codes.every((c) => old.rates?.[c] > 0)) old = null;
  if (old && Date.now() - old.at < HOURS * 36e5 && Date.now() >= old.at) return (now = old);
  try {
    const r = await fetch(`https://api.frankfurter.dev/v2/rates?base=USD&quotes=${codes.join(',')}`, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' });
    const got = r.ok ? readRates(await r.json()) : null;
    if (got) { now = { ...got, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* storage is off */ } return now; }
  } catch { /* offline */ }
  return (now = old); // an older rate, shown with its date
}
