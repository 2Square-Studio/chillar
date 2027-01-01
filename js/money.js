/**
 * Currencies. A jar keeps whole units: 1 rupee, or 1 cent where `m` is 100, so sums never round.
 * s: symbol, m: units in one rupee/dollar, lakh: 1,00,000 grouping, ph: example income, spending and money in hand.
 */
const WHOLE = [1, 2, 3, 5, 10, 50, 100, 1000], CENTS = [1, 2, 5, 10, 25, 50, 100, 500], COINS = [5, 10, 25, 50, 100, 200, 500, 1000];
const cur = (s, name, many, m, steps, ph, lakh = false) => ({ s, name, many, m, steps, ph, lakh });
const SOUTH = [40000, 28000, 500], WEST = [4000, 2800, 50], GULF = [8000, 6000, 100];
export const CUR = {
  INR: cur('₹', 'Indian rupee', 'rupees', 1, WHOLE, SOUTH, true),
  USD: cur('$', 'US dollar', 'US dollars', 100, CENTS, WEST),
  EUR: cur('€', 'Euro', 'euros', 100, CENTS, WEST),
  GBP: cur('£', 'British pound', 'pounds', 100, CENTS, WEST),
  AED: cur('AED', 'UAE dirham', 'dirhams', 100, COINS, GULF),
  SAR: cur('SAR', 'Saudi riyal', 'Saudi riyals', 100, COINS, GULF),
  QAR: cur('QAR', 'Qatari riyal', 'Qatari riyals', 100, COINS, GULF),
  CAD: cur('C$', 'Canadian dollar', 'Canadian dollars', 100, CENTS, WEST),
  AUD: cur('A$', 'Australian dollar', 'Australian dollars', 100, CENTS, WEST),
  NZD: cur('NZ$', 'New Zealand dollar', 'New Zealand dollars', 100, CENTS, WEST),
  SGD: cur('S$', 'Singapore dollar', 'Singapore dollars', 100, CENTS, WEST),
  MYR: cur('RM', 'Malaysian ringgit', 'ringgit', 100, COINS, WEST),
  NPR: cur('Rs', 'Nepali rupee', 'Nepali rupees', 1, WHOLE, SOUTH, true),
  BDT: cur('৳', 'Bangladeshi taka', 'taka', 1, WHOLE, SOUTH, true),
  PKR: cur('Rs', 'Pakistani rupee', 'Pakistani rupees', 1, WHOLE, [80000, 60000, 500], true),
  LKR: cur('Rs', 'Sri Lankan rupee', 'Sri Lankan rupees', 1, WHOLE, [90000, 70000, 500], true),
  JPY: cur('¥', 'Japanese yen', 'yen', 1, WHOLE, [300000, 220000, 1000]),
  ZAR: cur('R', 'South African rand', 'rand', 100, COINS, [20000, 15000, 100]),
};
export const isCur = (c) => typeof c === 'string' && Object.hasOwn(CUR, c);
const of = (c) => CUR[c] ?? CUR.INR;
const loc = (c) => (c.lakh ? 'en-IN' : 'en-US');
const say = (v, c) => { const d = Number.isInteger(v) ? 0 : 2; return v.toLocaleString(loc(c), { minimumFractionDigits: d, maximumFractionDigits: d }); };

/** 133590 is ₹1,33,590, and in dollars $1,335.90. */
export function money(units, code = 'INR') {
  const c = of(code);
  return c.s + (/[a-z]$/i.test(c.s) ? '\u00a0' : '') + say(Math.round(units) / c.m, c);
}
/** For a small box, without the symbol: 36.5K, 3.65L. */
export function small(units, code = 'INR') {
  const c = of(code), v = units / c.m, cut = (n, d) => +n.toFixed(d);
  if (v < 1e4) return say(v, c);
  if (c.lakh) return v < 1e5 ? `${cut(v / 1e3, 1)}K` : v < 1e7 ? `${cut(v / 1e5, 2)}L` : `${cut(v / 1e7, 2)}Cr`;
  return v < 1e6 ? `${cut(v / 1e3, 1)}K` : v < 1e9 ? `${cut(v / 1e6, 2)}M` : `${cut(v / 1e9, 2)}B`;
}
/** What someone typed, tidied while they type: "1234.567" becomes "1,234.56". */
export function typed(text, code = 'INR') {
  const c = of(code), [a, ...b] = String(text).replace(c.m === 1 ? /\D/g : /[^\d.]/g, '').split('.');
  const whole = a ? Number(a.slice(0, 9)).toLocaleString(loc(c)) : b.length ? '0' : '';
  if (b.length) return `${whole}.${b.join('').slice(0, 2)}`;
  return c.m === 1 && whole === '0' ? '' : whole;
}
/** The same text in units. */
export const units = (text, code = 'INR') => Math.round((Number(typed(text, code).replace(/,/g, '')) || 0) * of(code).m);
/** Units as text for an input. */
export const plain = (n, code = 'INR') => (n ? say(n / of(code).m, of(code)) : '');
/** The page's own words hold rupee examples, so the same lines work in every currency. */
export const inWords = (text, code) => (code === 'INR' ? text : text
  .replace(/₹(\d(?:[\d,]*\d)?)/g, (m, d) => money(Number(d.replace(/,/g, '')), code))
  .replace(' in rupees', ` in ${of(code).many}`).replace(', rupees mein', `, ${of(code).many} mein`));

/** Rates are "how much one US dollar buys". */
export function convert(n, from, to, rates) {
  if (from === to) return n;
  const a = rates?.[from], b = rates?.[to];
  return a > 0 && b > 0 ? Math.round(n / of(from).m / a * b * of(to).m) : null;
}
export function oneIs(from, to, rates) {
  const r = rates[to] / rates[from];
  const s = of(to).s === 'Rs' ? to : of(to).s;
  return `${s}${/[a-z]$/i.test(s) ? '\u00a0' : ''}${r.toLocaleString('en-US', r < .1 ? { maximumSignificantDigits: 3 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** A guess from the phone's time zone. Only ever offered, never switched on by itself. */
export function guess(zone = '') {
  const exact = { 'Europe/London': 'GBP', 'Asia/Dubai': 'AED', 'Asia/Riyadh': 'SAR', 'Asia/Qatar': 'QAR', 'Asia/Singapore': 'SGD', 'Asia/Kuala_Lumpur': 'MYR', 'Asia/Kathmandu': 'NPR', 'Asia/Katmandu': 'NPR', 'Asia/Dhaka': 'BDT', 'Asia/Karachi': 'PKR', 'Asia/Colombo': 'LKR', 'Asia/Tokyo': 'JPY', 'Pacific/Auckland': 'NZD', 'Africa/Johannesburg': 'ZAR' };
  if (exact[zone]) return exact[zone];
  if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns)$/.test(zone)) return 'CAD';
  if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Boise)$|^America\/Indiana|^Pacific\/Honolulu/.test(zone)) return 'USD';
  if (/^Australia\//.test(zone)) return 'AUD';
  if (/^Europe\/(Dublin|Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Athens|Helsinki)$/.test(zone)) return 'EUR';
  return null;
}
