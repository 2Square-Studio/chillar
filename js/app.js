import * as L from './logic.js';
import { Jar, MOST } from './jar.js';
import { makeFun } from './fun.js';
import { LOOKS } from './looks.js';
import { fly, sparkle, coinShower, coinSign } from './fx.js';
import { wakeSound, clink, setSound } from './sound.js';
import { WORDS } from './words.js';
import * as M from './money.js';
import { loadRates, ratesNow } from './rates.js';

const $ = (id) => document.getElementById(id);
const KEY = 'chillar.v1';
const inFrame = (() => { try { return self.top !== self; } catch { return true; } })();
/** The jar's currency. Before there is a jar, the one picked at the top. */
const cur = () => app.plan?.cur ?? app.cur;
const f = (n) => M.money(n, cur());

/* ---- saved state ---- */
let app = { lang: 'en', cur: 'INR', plan: null, upi: '', calc: {}, sound: true, name: '', look: 'classic', luck: 0, motion: false, me: null, jodi: null };
try {
  const raw = JSON.parse(localStorage.getItem(KEY));
  if (raw) app = { ...app, ...raw, plan: raw.plan && L.readBackup(JSON.stringify(raw.plan)) };
} catch { /* first visit, or storage is off */ }
if (!WORDS[app.lang]) app.lang = 'en';
if (!Object.hasOwn(LOOKS, app.look)) app.look = 'classic';
if (typeof app.name !== 'string') app.name = '';
const asked = new URLSearchParams(location.search).get('cur')?.toUpperCase(); // a link such as ?cur=USD
if (!app.plan && M.isCur(asked)) app.cur = asked;
if (!M.isCur(app.cur)) app.cur = 'INR';

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(app)); } catch { toast(w('tNoSave')); }
}
const w = (k, ...a) => { const v = WORDS[app.lang][k]; return typeof v === 'function' ? (k === 'ownBad' ? M.inWords(v(...a), cur()) : v(...a)) : M.inWords(v, cur()); };
const today = () => L.localToday();
const niceDate = (s, o = { day: 'numeric', month: 'short' }) =>
  new Date(`${s}T12:00:00`).toLocaleDateString('en-IN', o);

/* ---- toast with undo ---- */
let toastTimer, undoTo = null;
function toast(text, before = null) {
  undoTo = before;
  $('toast-text').textContent = text;
  $('toast-undo').hidden = !before;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), before ? 6000 : 3200);
}
$('toast-undo').onclick = () => {
  if (undoTo) { app.plan = undoTo; undoTo = null; save(); words(); home(); }
  $('toast').classList.remove('on');
};

function setPlan(plan, text) {
  const before = app.plan;
  app.plan = plan;
  save();
  home();
  toast(text, before);
}

/* ---- words ---- */
function words() {
  document.documentElement.lang = app.lang === 'hi' ? 'hi-Latn' : 'en';
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = w(e.dataset.t); });
  document.querySelectorAll('[data-label]').forEach((e) => e.setAttribute('aria-label', w(e.dataset.label)));
  document.querySelectorAll('[data-alt]').forEach((e) => { e.alt = w(e.dataset.alt); });
  $('lang').textContent = app.lang === 'hi' ? 'EN' : 'हिं';
  $('lang').setAttribute('aria-label', app.lang === 'hi' ? 'Switch to English' : 'Hinglish mein dekho');
  $('sound').setAttribute('aria-pressed', app.sound);
  $('sound').setAttribute('aria-label', w(app.sound ? 'soundOff' : 'soundOn'));
  $('b-get').textContent = w(inFrame ? 'copy' : 'download');
  $('reset').textContent = w('resetBtn');
  signs();
}

/* ---- sound and sparks ---- */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
setSound(app.sound);
for (const e of ['click', 'touchend']) document.addEventListener(e, wakeSound, { capture: true, passive: true });
$('sound').onclick = () => {
  app.sound = !app.sound; save(); setSound(app.sound); words();
  if (app.sound) { wakeSound(); setTimeout(() => clink('flick', .6), 60); }
};
/** Coins that hit something clink, and hard hits throw sparks. */
function hits(j, visible) {
  j.onHit = (force, kind, x, y) => {
    if (!visible()) return;
    clink(kind, .12 + force * .75);
    if (force > .55 && !calm && Math.random() < .6) {
      const b = j.c.getBoundingClientRect(), k = b.width / 340;
      sparkle(b.left + x * k, b.top + y * k, 3, 2.2 * Math.max(.5, k));
    }
  };
}

/* ---- welcome ---- */
let heroJar, jar;
function show() {
  words();
  const has = !!app.plan;
  document.documentElement.classList.remove('has-jar');
  $('welcome').hidden = has;
  $('home').hidden = !has;
  $('open-settings').hidden = !has;
  if (has) {
    if (!jar) { jar = new Jar($('jar')); hits(jar, () => jarSeen); const { mine, ...extra } = fun.draw(L.summary(app.plan, today())); jar.level(mine, false); fun.extras(jar, extra, false); }
    home();
  } else {
    if (!heroJar) { heroJar = new Jar($('hero-jar')); hits(heroJar, () => !app.plan && scrollY < 700); heroJar.level(48); }
    calc();
  }
}

const digits = (s) => M.units(s, cur());
function moneyField(el, onChange) {
  el.addEventListener('input', (e) => {
    if (e.data === ',' && M.CUR[cur()].m > 1) { const at = el.selectionStart; el.value = `${el.value.slice(0, at - 1)}.${el.value.slice(at)}`; } // some keypads only have a comma
    el.value = M.typed(el.value, cur());
    onChange(digits(el.value));
  });
}
for (const k of ['income', 'spend', 'big']) {
  const el = $(`c-${k}`);
  moneyField(el, (n) => { app.calc[k] = n; save(); calc(); });
}
function calc() {
  const { income = 0, spend = 0, big = 0 } = app.calc;
  const ready = income > 0 && spend > 0;
  const r = L.fitStep({ income, spend, big });
  $('c-step').textContent = ready ? f(r.step) : `${M.CUR[cur()].s}?`;
  $('c-text').textContent = !ready ? w('calcEmpty') : !r.step ? w('calcNo')
    : w('calcYes', r, f) + (r.lastMonth > r.monthly ? w('calcPeak', r, f) : '');
  $('c-use').hidden = !ready || !r.step;
  $('c-use').textContent = w('use', f(r.step));
  $('c-use').onclick = () => openSetup(r.step);
}

/* ---- new jar ---- */
let draft = { step: 2, days: 365 };
const own = 'own';
function openSetup(step = M.CUR[cur()].steps[1], days = 365, invited = false) {
  draft = { step, days };
  $('s-from').hidden = !invited;
  const now = today();
  $('s-start').value = now.slice(5, 7) === '12' ? `${Number(now.slice(0, 4)) + 1}-01-01` : now;
  const steps = [...new Set([...M.CUR[cur()].steps, step])].sort((a, b) => a - b);
  const radios = (box, name, list, text) => {
    box.replaceChildren(...list.map((v) => {
      const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
      i.type = 'radio'; i.name = name; i.value = v; i.checked = draft[name] === v;
      i.onchange = () => { draft[name] = v; setupSum(); };
      s.textContent = text(v); l.append(i, s); return l;
    }));
  };
  $('s-own').value = ''; $('s-cur').value = cur();
  radios($('s-steps'), 'step', [...steps, own], (v) => (v === own ? w('ownStep') : f(v)));
  radios($('s-days'), 'days', [100, 181, 365], (n) => w('days', n));
  setupSum();
  if (!$('setup').open) $('setup').showModal();
}
function setupSum() {
  const { days } = draft, isOwn = draft.step === own, step = setupStep();
  if (isOwn && $('s-own-row').hidden) { $('s-own-row').hidden = false; $('s-own').focus(); }
  $('s-own-row').hidden = !isOwn;
  $('s-go').disabled = !step;
  $('s-warn').hidden = true;
  if (!step) { $('s-total').textContent = `${M.CUR[cur()].s}?`; $('s-text').textContent = w('ownBad', f(L.MAX_STEP)); return; }
  const total = step * days * (days + 1) / 2, { income, spend, big = 0 } = app.calc;
  if (income && spend) {
    const year = L.fitStep({ income, spend, big, days }).year;
    $('s-warn').hidden = total <= year;
    $('s-warn').textContent = w('tooMuch', f(Math.max(0, year)));
  }
  $('s-total').textContent = f(total);
  $('s-text').textContent = w('setupText', f(step), f(step * days), f(total / days));
}
function setupStep() {
  const n = draft.step === own ? digits($('s-own').value) : draft.step;
  return n >= 1 && n <= L.MAX_STEP ? n : 0;
}
moneyField($('s-own'), () => setupSum());
document.querySelectorAll('[data-setup]').forEach((b) => { b.onclick = () => openSetup(); });
$('setup').querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!L.isDate($('s-start').value) || !setupStep()) return;
  app.plan = L.newPlan({ start: $('s-start').value, days: draft.days, step: setupStep(), cur: app.cur });
  app.luck = 0;
  month = null;
  save();
  navigator.storage?.persist?.().catch(() => {});
  $('setup').close();
  window.umami?.track?.('jar-made'); // the name only: never the step, dates or amounts
  show();
  scrollTo(0, 0);
});

/* ---- home ---- */
let month = null, shownSaved = null, countRaf, justFilled = [], origin = null;
function countTo(n) {
  cancelAnimationFrame(countRaf);
  const el = $('saved'), from = shownSaved ?? n, t0 = performance.now();
  shownSaved = n;
  if (from === n || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = f(n); return; }
  const go = (t) => {
    const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 4;
    el.textContent = f(from + (n - from) * e);
    if (k < 1) countRaf = requestAnimationFrame(go);
  };
  countRaf = requestAnimationFrame(go);
}

/** When the big jar is scrolled away, a small one drops in so the coin is still seen. */
let mini, miniTimer, jarSeen = true;
new IntersectionObserver(([e]) => { jarSeen = e.intersectionRatio > .45; if (jarSeen) $('peek').classList.remove('on'); }, { threshold: [0, .45, 1] }).observe($('jar'));
function peek(coins, n, wait) {
  const open = $('peek').classList.contains('on');
  $('peek').classList.add('on');
  if (!mini) { mini = new Jar($('mini')); hits(mini, () => $('peek').classList.contains('on')); fun.applyLook(); }
  if (!open) { mini.queue = 0; mini.coins.length = 0; mini.level(Math.max(0, coins - Math.min(n, MOST)), false); }
  mini.level(coins);
  mini.rain(n, wait);
  clearTimeout(miniTimer);
  miniTimer = setTimeout(() => $('peek').classList.remove('on'), 3400 + Math.min(n, MOST) * 75);
}

function home() {
  const p = app.plan, s = L.summary(p, today()), all = L.boxes(p);
  const { mine: coins, ...extra } = fun.draw(s);
  const n = justFilled.length;
  let wait = 0;
  if (n && origin && !calm) {
    const small = !jarSeen, el = $(small ? 'mini' : 'jar');
    wait = fly($('fx'), origin, () => {
      const b = el.getBoundingClientRect(), k = el.clientWidth / 340;
      return { x: b.left + b.width / 2, y: b.top + 40 * k, r: 15 * k };
    }, Math.min(n, MOST), 17, () => clink(fun.look().launch || 'flick', .24), jar.art.slice(4));
  }
  origin = null;
  if (n && !jarSeen) peek(coins, n, wait);
  jar.level(coins);
  if (n) jar.rain(n, wait);
  fun.extras(jar, extra, true);
  countTo(s.saved);
  $('saved').classList.toggle('long', f(s.saved).length > 9);
  $('of').textContent = w('of', s, f);

  /* today */
  const isFull = s.count === p.days;
  const mine = all[s.dayNo - 1], next = all.find((b) => !b.done);
  const target = mine && !mine.done ? mine : next;
  const now = today(), live = !isFull && s.dayNo >= 1 && s.dayNo <= p.days, off = live && L.resting(p, now);
  const until = off ? L.addDays(now, (() => { let n = 0; while (L.resting(p, L.addDays(now, n + 1))) n++; return n; })()) : now;
  const pace = off ? (until > now ? w('restUntil', niceDate(until)) : w('restText')) : s.ahead > 0 ? w('ahead', f(s.ahead)) : w('anyBox');
  $('today-title').textContent = isFull ? w('full') : s.dayNo < 1 ? w('before', 1 - s.dayNo)
    : s.dayNo > p.days ? w('over') : off ? w('restTitle') : mine.done ? w('todayDone') : w('pocketAsk');
  $('today-text').textContent = isFull ? w('fullText', f, s) : s.dayNo < 1 ? w('beforeText') : live && !off ? `${w('today', s.dayNo)}. ${pace}` : pace;
  const btn = $('today-btn');
  const { small, big } = live ? L.pocket(p) : {};
  $('luck').hidden = isFull; $('tight').hidden = !live;
  btn.hidden = isFull || off || (live && (target.day === small.day || target.day === big?.day)); // the same box is already on a pocket
  $('pockets').hidden = !live;
  if (live) {
    $('pk-none').setAttribute('aria-pressed', off);
    $('pk-none-s').textContent = w(off ? 'restEnd' : 'restDay');
    $('pk-ok-s').textContent = w('put', f(small.amount));
    $('pk-full').hidden = !big; if (big) $('pk-full-s').textContent = w('put', f(big.amount));
    $('pk-none').onclick = () => (off ? setPlan(L.wake(app.plan, now), w('tAwake')) : setPlan(L.rest(app.plan, now), w('tRest')));
    $('pk-ok').onclick = () => fillDays([small.day], $('pk-ok'));
    $('pk-full').onclick = () => fillDays([big.day], $('pk-full'));
  }
  if (target) {
    btn.textContent = target === mine ? w('put', f(target.amount)) : w('putNext', f(target.amount));
    btn.onclick = () => fillDays([target.day], btn);
  }

  /* invite: a friend gets the same challenge, never what is saved here */
  const step = p.steps.at(-1).step, link = `${location.origin}/?utm_source=whatsapp&utm_medium=invite${L.inviteHash(p)}`;
  $('invite-go').href = `https://wa.me/?text=${encodeURIComponent(`${w('inviteMsg', p.days, f(step), f(step * p.days * (p.days + 1) / 2))}\n${link}`)}`;

  /* pour */
  document.querySelector('.pour').hidden = isFull;
  pourPreview();

  /* bank */
  const u = s.unbanked;
  $('bank').hidden = !s.count && !p.banked;
  $('bank-title').textContent = u > 0 ? w('bankTitle', f(u)) : u < 0 ? w('bankExtra', f(-u)) : w('bankOk');
  $('bank-text').textContent = u > 0 ? w('bankText') : u < 0 ? w('bankExtraText') : w('bankOkText');
  $('bank-row').hidden = u <= 0;
  $('bank-upi').hidden = $('bank-hint').hidden = !(u > 0 && app.upi && p.cur === 'INR');
  if (u > 0 && app.upi) $('bank-upi').href = L.upiLink(app.upi, u);
  $('bank-done').onclick = () => setPlan({ ...p, banked: s.saved }, w('tBank', f(u)));

  /* boxes, a month at a time */
  $('count').textContent = w('count', s.count, p.days);
  const months = [...new Set(all.map((b) => b.date.slice(0, 7)))];
  const fresh = !months.includes(month);
  if (fresh) month = months.includes(today().slice(0, 7)) ? today().slice(0, 7) : s.dayNo > p.days ? months.at(-1) : months[0];
  $('months').replaceChildren(...months.map((m) => {
    const list = all.filter((b) => b.date.startsWith(m)), b = document.createElement('button'), bar = document.createElement('i');
    b.textContent = niceDate(`${m}-01`, { month: 'short' });
    bar.style.width = `${list.filter((x) => x.done).length / list.length * 100}%`;
    b.append(bar);
    b.setAttribute('aria-pressed', m === month);
    b.onclick = () => { month = m; home(); };
    return b;
  }));
  const on = $('months').querySelector('[aria-pressed=true]');
  $('months').scrollLeft = on.offsetLeft - $('months').offsetLeft - ($('months').clientWidth - on.offsetWidth) / 2;
  const list = all.filter((b) => b.date.startsWith(month)), sum = (l) => l.reduce((t, b) => t + b.amount, 0);
  $('month-sum').textContent = w('monthSum', f(sum(list.filter((b) => b.done))), f(sum(list)));
  $('boxes').replaceChildren(...list.map((b) => {
    const e = document.createElement('button'), d = document.createElement('small');
    e.textContent = M.small(b.amount, p.cur);
    d.textContent = Number(b.date.slice(8));
    e.prepend(d);
    e.setAttribute('aria-pressed', b.done);
    e.setAttribute('aria-label', w('box', b, f(b.amount), niceDate(b.date)));
    e.dataset.day = b.day;
    if (b.date === today()) e.className = 'now';
    if (justFilled.includes(b.day)) e.classList.add('pop');
    return e;
  }));
  justFilled = [];
}

$('boxes').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const day = Number(b.dataset.day), p = app.plan;
  if (p.done[day]) setPlan(L.empty(p, [day]), w('tEmpty', f(p.done[day].amount)));
  else fillDays([day], b);
  $('boxes').querySelector(`[data-day="${day}"]`)?.focus({ preventScroll: true });
});

function fillDays(days, from) {
  const p = app.plan, total = days.reduce((t, d) => t + L.boxAmount(p, d), 0), next = L.wake(L.fill(p, days, today()), today());
  const b = from.getBoundingClientRect();
  origin = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width };
  justFilled = days;
  const quarter = (x) => Math.floor(L.summary(x, today()).progress * 4 + 1e-9), q = quarter(next), before = L.streaks(p, today()).best, medal = L.MEDALS.findLast((m) => m > before && m <= L.streaks(next, today()).best);
  const party = q > quarter(p) || medal;
  navigator.vibrate?.(12);
  setPlan(next, medal ? w('tMedal', w(`m${medal}`)) : party ? w('quarter', q) : w('tFill', f(total)));
  if (party && !calm) {
    setTimeout(() => coinShower($('fx'), medal ? [jar.tagArt[`s${medal}`]] : jar.art.slice(4)), 500);
    for (let i = 0; i < 16; i++) setTimeout(() => clink(i % 3 ? 'coin' : 'flick', .3 + Math.random() * .3), 700 + i * 95);
  }
}

function pourPreview() {
  const n = digits($('pour-in').value), r = L.pickBoxes(app.plan, n);
  $('pour-text').textContent = !n ? w('pourEmpty') : r.days.length ? w('pour', r, f) : w('pourNone');
  $('pour-btn').disabled = !r.days.length;
  return r;
}
moneyField($('pour-in'), pourPreview);
$('pour').addEventListener('submit', (e) => {
  e.preventDefault();
  const r = pourPreview();
  if (!r.days.length) return;
  $('pour-in').value = '';
  $('pour-in').blur();
  if (matchMedia('(max-width: 759px)').matches) { scrollTo(0, 0); jarSeen = true; }
  fillDays(r.days, $('pour-btn'));
});

/* ---- a tight month ---- */
$('tight').onclick = () => {
  const p = app.plan, now = today(), last = L.addDays(p.start, p.days - 1), end = L.monthEnd(now) < last ? L.monthEnd(now) : last, light = L.lighten(p, now);
  $('t-rest-h').textContent = w('tightRest', niceDate(end, { day: 'numeric', month: 'long' }));
  $('t-rest').onclick = () => { $('tight-d').close(); setPlan(L.rest(app.plan, now, end), w('tRestMonth', niceDate(end))); };
  $('t-light').hidden = !light;
  if (light) {
    const day = Math.max(1, L.daysBetween(p.start, now) + 1);
    $('t-light-p').textContent = w('tightLightText', f(L.stepOn(p, day)), f(L.stepOn(light, day)), f(L.summary(p, now).goal), f(L.summary(light, now).goal));
    $('t-light').onclick = () => { $('tight-d').close(); setPlan(light, w('tLight')); };
  }
  $('tight-d').showModal();
};

/* ---- settings ---- */
function stepDraft() {
  const p = app.plan, step = digits($('n-step').value), from = L.isDate($('n-from').value) ? L.daysBetween(p.start, $('n-from').value) + 1 : 0;
  if (!step || step > L.MAX_STEP) return null;
  return from >= 1 && from <= p.days ? L.changeStep(p, from, step) : undefined;
}
function stepText() {
  const d = stepDraft();
  $('n-text').textContent = d ? w('stepPreview', f(L.summary(d, today()).goal)) : d === undefined ? w('stepBad') : '';
}
function settings() {
  const p = app.plan, end = L.addDays(p.start, p.days - 1), now = today();
  $('step-list').replaceChildren(...p.steps.map((x) => {
    const li = document.createElement('li'), t = document.createElement('span');
    t.textContent = w('stepLine', f(x.step), niceDate(L.addDays(p.start, x.from - 1), { day: 'numeric', month: 'short', year: 'numeric' }));
    li.append(t);
    if (x.from > 1) {
      const b = document.createElement('button');
      b.className = 'link'; b.type = 'button'; b.textContent = w('remove');
      b.onclick = () => { setPlan(L.removeStep(app.plan, x.from), w('tStep')); settings(); };
      li.append(b);
    }
    return li;
  }));
  $('n-from').min = p.start; $('n-from').max = end;
  if (!$('n-from').value) $('n-from').value = now > p.start && now <= end ? now : p.start;
  $('upi').value = app.upi; $('upi-form').hidden = p.cur !== 'INR';
  for (const id of ['upi-err', 'b-err', 'b-paste']) $(id).hidden = true;
  $('b-paste').style.display = 'none';
  $('reset').textContent = w('resetBtn'); sure = false;
  stepText();
}
$('open-settings').onclick = () => { settings(); $('settings').showModal(); };
moneyField($('n-step'), stepText);
$('n-from').oninput = stepText;
$('step-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = stepDraft();
  if (!d) return;
  $('n-step').value = '';
  $('settings').close();
  setPlan(d, w('tStep'));
});
$('upi-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('upi').value.trim();
  $('upi-err').hidden = !v || L.isUpi(v);
  if (v && !L.isUpi(v)) return;
  app.upi = v; save(); home();
  $('settings').close();
  toast(w('tUpi'));
});

$('b-get').onclick = async () => {
  const text = JSON.stringify({ ...app.plan, extra: { name: app.name, look: app.look, me: app.me, jodi: app.jodi } });
  if (inFrame) {
    try { await navigator.clipboard.writeText(text); $('settings').close(); toast(w('tCopy')); } catch { $('settings').close(); toast(w('tCopyBad')); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = `chillar-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
function restore(text) {
  const p = L.readBackup(text);
  $('b-err').hidden = !!p;
  if (!p) return;
  const x = JSON.parse(text).extra ?? {};
  if (typeof x.name === 'string') app.name = x.name.slice(0, 30);
  if (Object.hasOwn(LOOKS, x.look)) app.look = x.look;
  if (/^[a-z0-9]{4,24}$/.test(x.me?.id)) app.me = { id: x.me.id, name: String(x.me.name ?? '').slice(0, 24) };
  app.jodi = L.cleanJodi(x.jodi) ?? app.jodi;
  if (p.cur !== cur()) { app.calc = {}; app.luck = 0; }
  app.cur = p.cur;
  month = null; shownSaved = null; $('b-text').value = '';
  $('settings').close();
  setPlan(p, w('tRestore'));
  words();
}
$('b-put').onclick = () => { $('b-paste').hidden = false; $('b-paste').style.display = 'grid'; $('b-text').focus(); };
$('b-pick').onclick = () => $('b-file').click();
$('b-file').onchange = async () => { const x = $('b-file').files[0]; if (x) restore(await x.text()); $('b-file').value = ''; };
$('b-paste').addEventListener('submit', (e) => { e.preventDefault(); restore($('b-text').value); });

let sure = false;
$('reset').onclick = () => {
  if (!sure) { sure = true; $('reset').textContent = w('resetSure'); return; }
  app.cur = app.plan.cur; app.plan = null; shownSaved = null; month = null; undoTo = null;
  save();
  $('settings').close(); $('toast').classList.remove('on');
  show(); scrollTo(0, 0);
};

/* ---- currency and exchange rates ---- */
const options = (el) => el.replaceChildren(...Object.entries(M.CUR).map(([k, c]) => new Option(`${c.name} (${/^Rs$/.test(c.s) ? k : c.s})`, k)));
options($('cur-pick')); options($('s-cur'));
/** Symbols beside the inputs, and example amounts of a sensible size. */
function signs() {
  const c = M.CUR[cur()], ph = (id, v) => { $(id).placeholder = M.typed(String(v), cur()); };
  document.querySelectorAll('.money>b').forEach((e) => { e.textContent = c.s; });
  document.querySelectorAll('.money>input').forEach((e) => { e.inputMode = c.m > 1 ? 'decimal' : 'numeric'; });
  ph('c-income', c.ph[0]); ph('c-spend', c.ph[1]); ph('pour-in', c.ph[2]); ph('s-own', c.m > 1 ? '0.15' : '2500');
  for (const k of ['income', 'spend', 'big']) if (document.activeElement !== $(`c-${k}`)) $(`c-${k}`).value = M.plain(app.calc[k], cur());
  $('money').textContent = c.s; $('money').classList.toggle('wordy', c.s.length > 1);
  coinSign(c.s);
  const near = app.plan || app.cur !== 'INR' ? null : M.guess(Intl.DateTimeFormat().resolvedOptions().timeZone);
  $('near').hidden = !near;
  if (near) { $('near').textContent = w('near', M.CUR[near].many); $('near').onclick = () => useCur(near); }
}
function useCur(code) {
  if (app.plan || !M.isCur(code) || code === app.cur) return;
  app.cur = code; app.calc = {}; save(); show();
}
let ratesFor = 0;
function rateList() {
  const got = ratesNow(), me = cur(), n = digits($('cur-amt').value);
  $('cur-src').textContent = got ? w('ratesFrom', niceDate(got.date < today() ? got.date : today(), { day: 'numeric', month: 'short', year: 'numeric' })) : w('ratesNone');
  $('cur-again').hidden = !!got;
  $('cur-amt-row').hidden = !got;
  $('cur-list').replaceChildren(...(got ? Object.entries(M.CUR).filter(([k]) => k !== me).map(([k, c]) => {
    const li = document.createElement('li'), a = document.createElement('span'), s = document.createElement('small'), b = document.createElement('b');
    a.textContent = c.name; s.textContent = `1 ${k} = ${M.oneIs(k, me, got.rates)}`; b.textContent = M.money(M.convert(n, me, k, got.rates), k); b.className = 'num';
    a.append(s); li.append(a, b); return li;
  }) : []));
}
async function rates() {
  const mine = ++ratesFor;
  $('cur-list').replaceChildren(); $('cur-again').hidden = $('cur-amt-row').hidden = true; $('cur-src').textContent = w('ratesWait');
  await loadRates();
  if (mine === ratesFor) rateList();
}
function curSheet() {
  const p = app.plan;
  $('cur-pick').value = cur(); $('cur-pick-row').hidden = !!p; $('cur-fixed').hidden = !p;
  if (p) $('cur-fixed').textContent = w('curFixed', M.CUR[p.cur].many);
  $('cur-amt').value = M.plain(p ? L.summary(p, today()).goal : M.CUR[cur()].ph[2] * 2 * M.CUR[cur()].m, cur());
  rates();
}
$('money').onclick = () => { curSheet(); $('cur-d').showModal(); };
$('cur-pick').onchange = () => { useCur($('cur-pick').value); curSheet(); };
$('s-cur').onchange = () => { useCur($('s-cur').value); openSetup(); };
$('cur-again').onclick = rates;
moneyField($('cur-amt'), rateList);

/* ---- everything else ---- */
$('lang').onclick = () => { app.lang = app.lang === 'hi' ? 'en' : 'hi'; save(); show(); };
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
let day = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today()) { day = today(); if (app.plan) home(); } });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { jar?.draw(); heroJar?.draw(); });
new MutationObserver(() => { jar?.draw(); heroJar?.draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

const fun = makeFun({ app, f, cur, moneyField, w, save, home, toast, today, inFrame, calm, fill: fillDays, niceDate, jars: () => [jar, mini].filter(Boolean) });
$('invite-go').addEventListener('click', () => window.umami?.track?.('invite-tap'));
function fromInvite() {
  const own = location.hash.startsWith('#start-'); // from our own guide pages, so no friend is mentioned
  if (!own && !location.hash.startsWith('#with-')) return;
  const v = L.readInvite(location.hash.replace('#start-', '#with-'));
  history.replaceState(null, '', location.pathname + location.search);
  if (!v) return;
  if (app.plan) { toast(w('inviteHave')); return; }
  app.cur = v.cur; save(); show();
  openSetup(v.step, v.days, !own);
}
addEventListener('hashchange', fromInvite);

show();
fun.fromLink();
fromInvite();
if (!inFrame && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
