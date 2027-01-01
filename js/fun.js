/** The playful parts: looks, goal photo, lucky box, streak, share card, jodi jar, phone shake. */
import * as L from './logic.js';
import { LOOKS, EXTRA_ART, sceneUrl } from './looks.js';
import { Jar } from './jar.js';
import { coinShower } from './fx.js';
import { clink } from './sound.js';
import * as M from './money.js';
import { loadRates, ratesNow } from './rates.js';

const $ = (id) => document.getElementById(id);
const PHOTO = 'chillar.photo';

export function makeFun({ app, f, cur, moneyField, w, save, home, toast, today, inFrame, calm, jars, fill, niceDate }) {
  const look = () => LOOKS[app.look] ?? LOOKS.classic;
  const open = (id) => $(id).showModal();

  /* ---- looks ---- */
  function applyLook() {
    const l = look(), url = sceneUrl(l), root = document.documentElement.style;
    root.setProperty('--brass', l.accent); root.setProperty('--on-brass', l.ink);
    $('scene').hidden = !url;
    if (url && $('scene').src !== url) $('scene').src = url;
    document.querySelector('.pot').classList.toggle('staged', !!url);
    for (const j of jars()) if (j.lookName !== app.look) { j.lookName = app.look; j.look(l); }
  }
  function looksSheet() {
    $('looks').replaceChildren(...Object.entries(LOOKS).map(([k, l]) => {
      const b = document.createElement('button'), pic = document.createElement('span'), t = document.createElement('b');
      if (l.scene) pic.style.backgroundImage = `url("${sceneUrl(l)}")`;
      const c = document.createElement('canvas'); c.width = 168; c.height = 60;
      const g = c.getContext('2d'); g.scale(2, 2);
      const show = l.tokens.length ? l.tokens : [EXTRA_ART.s30, EXTRA_ART.s7, EXTRA_ART.s30];
      show.forEach((draw, i) => { g.save(); g.translate(14 + i * 28, 15); g.scale(.86, .86); draw(g, 15.5); g.restore(); });
      pic.append(c); t.textContent = l[app.lang]; b.append(pic, t);
      b.setAttribute('aria-pressed', k === app.look);
      b.onclick = () => {
        app.look = k; save(); $('look-d').close(); home();
        toast(w('tLook', l[app.lang]));
        for (const j of jars()) j.shake((Math.random() - .5) * 8, -7);
        clink(l.launch || 'flick', .5);
      };
      return b;
    }));
    $('shake-row').hidden = !('DeviceMotionEvent' in window);
    $('shake').hidden = inFrame;
    $('shake').textContent = w(app.motion ? 'shakeOff' : 'shakeOn');
    $('shake-text').textContent = w(inFrame ? 'shakeFrame' : 'shakeText');
  }
  $('a-look').onclick = () => { looksSheet(); open('look-d'); };

  /* ---- phone shake ---- */
  let listening = false;
  function onMotion(e) {
    const a = e.acceleration;
    if (!a || a.x === null || Math.hypot(a.x, a.y) < 2.6) return;
    for (const j of jars()) j.shake(a.x * .5, -Math.abs(a.y) * .5);
  }
  async function motion(on) {
    if (!on) { removeEventListener('devicemotion', onMotion); listening = false; return true; }
    if (listening) return true;
    try {
      if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') return false;
    } catch { return false; }
    addEventListener('devicemotion', onMotion); listening = true;
    return true;
  }
  $('shake').onclick = async () => {
    const want = !app.motion, ok = await motion(want);
    app.motion = want && ok; save(); $('look-d').close();
    toast(w(!ok ? 'tShakeNo' : app.motion ? 'tShake' : 'tShakeOff'));
  };
  /* iPhones ask again on each visit, and only from a tap. */
  if (app.motion && !inFrame) document.addEventListener('click', () => motion(true), { once: true });

  /* ---- goal and photo ---- */
  let photo = '';
  try { photo = localStorage.getItem(PHOTO) || ''; } catch { /* storage is off */ }
  if (!photo.startsWith('data:image/jpeg;base64,')) photo = '';
  function goalCard(s) {
    $('goal-pic').hidden = !photo;
    $('goal').classList.toggle('pic', !!photo);
    if (photo) {
      if ($('goal-pic').src !== photo) $('goal-pic').src = photo;
      $('goal-pic').style.filter = `blur(${(24 * (1 - s.progress) ** 1.25).toFixed(1)}px) saturate(${(.35 + .65 * s.progress).toFixed(2)})`;
    }
    $('goal-title').textContent = app.name || w('goalAsk');
    $('goal-text').textContent = photo ? w(s.progress >= 1 ? 'goalClear' : 'goalBlur', Math.floor(s.progress * 100)) : w(app.name ? 'goalPhoto' : 'goalAskText');
  }
  $('goal').onclick = () => { $('g-name').value = app.name; $('g-remove').hidden = !photo; $('g-err').hidden = true; open('goal-d'); };
  $('goal-form').addEventListener('submit', (e) => {
    e.preventDefault(); app.name = $('g-name').value.trim().slice(0, 30); save(); $('goal-d').close(); home();
  });
  $('g-pick').onclick = () => $('g-file').click();
  $('g-remove').onclick = () => { photo = ''; try { localStorage.removeItem(PHOTO); } catch { /* fine */ } $('goal-d').close(); home(); };
  $('g-file').onchange = async () => {
    const file = $('g-file').files[0]; $('g-file').value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', .78);
      localStorage.setItem(PHOTO, data);
      photo = data; app.name = $('g-name').value.trim().slice(0, 30); save(); $('goal-d').close(); home();
    } catch { $('g-err').hidden = false; }
    URL.revokeObjectURL(url);
  };

  /* ---- lucky box ---- */
  let lucky = null, spinning = 0;
  $('luck').onclick = () => {
    const first = L.boxes(app.plan).find((b) => !b.done);
    if (!first) return;
    if (!app.luck || !L.mystery(app.plan, app.luck)) app.luck = Math.max(first.amount * 5, 50);
    $('l-max').value = M.plain(app.luck, cur());
    resetLuck(); open('luck-d');
  };
  function resetLuck() {
    clearTimeout(spinning); lucky = null;
    $('l-coin').className = 'flip'; $('l-face').textContent = '?';
    $('l-text').textContent = w('luckText'); $('l-go').textContent = w('luckSpin'); $('l-go').disabled = false; $('l-again').hidden = true;
  }
  moneyField($('l-max'), (n) => { app.luck = n; save(); resetLuck(); });
  function spin() {
    const b = L.mystery(app.plan, app.luck);
    if (!b) { $('l-text').textContent = w('luckNone'); return; }
    lucky = null; $('l-go').disabled = true; $('l-again').hidden = true; $('l-face').textContent = '?'; $('l-text').textContent = w('luckWait');
    $('l-coin').className = 'flip'; void $('l-coin').offsetWidth; $('l-coin').className = 'flip spin';
    clink(look().launch || 'flick', .8);
    for (let i = 0; i < 7 && !calm; i++) setTimeout(() => $('luck-d').open && clink('coin', .12 + i * .05), 150 + i * i * 26);
    spinning = setTimeout(() => {
      lucky = b; $('l-face').textContent = M.small(b.amount, cur()); $('l-coin').className = 'flip won';
      $('l-text').textContent = w('luckWon', f(b.amount)); $('l-go').textContent = w('put', f(b.amount)); $('l-go').disabled = false; $('l-again').hidden = false;
      clink('glass', .9);
    }, calm ? 200 : 1650);
  }
  $('l-again').onclick = spin;
  $('l-go').onclick = () => {
    if (!lucky) return spin();
    const day = lucky.day; resetLuck(); $('luck-d').close();
    fill([day], $('luck'));
  };
  $('luck-d').addEventListener('close', () => clearTimeout(spinning));

  /* ---- streak and earned coins ---- */
  const medal = (c, m, got) => {
    const k = 3; c.width = c.height = 44 * k;
    const g = c.getContext('2d'); g.translate(22 * k, 22 * k); g.scale(k * 1.3, k * 1.3);
    if (!got) { g.globalAlpha = .22; g.filter = 'grayscale(1)'; }
    EXTRA_ART[`s${m}`](g, 15.5);
  };
  function streakCard(st) {
    $('st-n').textContent = st.now;
    $('st-title').textContent = w('streak', st.now);
    const next = L.MEDALS.find((m) => m > st.best);
    $('st-text').textContent = !next ? w('streakAll') : st.now ? w('streakNext', next - st.now, w(`m${next}`)) : w('streakStart');
    $('medals').replaceChildren(...L.MEDALS.map((m) => {
      const li = document.createElement('li'), c = document.createElement('canvas'), t = document.createElement('span'), got = st.best >= m;
      medal(c, m, got); t.textContent = w('medal', m, w(`m${m}`)); li.className = got ? 'got' : ''; li.append(c, t);
      if (got) { const y = document.createElement('span'); y.className = 'sr'; y.textContent = w('got'); li.append(y); }
      return li;
    }));
  }

  /* ---- jodi jar ---- */
  if (!/^[a-z0-9]{4,24}$/.test(app.me?.id ?? '')) app.me = { id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join(''), name: '' };
  app.jodi = app.jodi ? L.cleanJodi(app.jodi) : null;
  const myCode = () => { const s = L.summary(app.plan, today()); return L.jodiCode({ id: app.me.id, name: app.me.name, saved: s.saved, goal: s.goal, date: today(), cur: cur() }); };
  const here = () => location.origin + location.pathname;
  let tried = false;
  function jodiCard(s) {
    const j = app.jodi;
    $('jodi-card').hidden = !j;
    if (!j) return;
    /* A partner in another currency is converted at the latest rate. With no rate yet, both amounts stand side by side. */
    const from = j.cur ?? 'INR', r = ratesNow()?.rates, other = from !== cur();
    const theirs = M.convert(j.saved, from, cur(), r), full = M.convert(j.goal, from, cur(), r);
    if (other && full === null && !tried) { tried = true; loadRates().then((x) => { if (x && app.plan) home(); }); }
    const all = s.saved + (theirs ?? 0), goal = s.goal + (full ?? 0), known = full !== null;
    $('j-title').textContent = w('jodiTitle', j.name);
    $('j-total').textContent = known ? (other ? '≈ ' : '') + f(all) : `${f(s.saved)} + ${M.money(j.saved, from)}`;
    $('j-of').textContent = known ? w('jodiOf', f(goal), Math.floor(all / goal * 100)) : '';
    $('j-me').style.width = `${known ? s.saved / goal * 100 : s.progress * 50}%`; $('j-them').style.width = `${known ? theirs / goal * 100 : j.saved / j.goal * 50}%`;
    $('j-names').textContent = w('jodiNames', f(s.saved), j.name, M.money(j.saved, from), niceDate(j.date));
  }
  function jodiSheet() {
    $('j-name').value = app.me.name; $('j-paste').value = ''; $('j-err').hidden = $('j-need').hidden = true;
    $('j-remove').hidden = !app.jodi;
    $('j-send').textContent = w(app.jodi ? 'jodiUpdate' : 'jodiSend');
  }
  $('a-jodi').onclick = $('j-open').onclick = () => { jodiSheet(); open('jodi-d'); };
  $('jodi-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('j-name').value.trim().slice(0, 24);
    $('j-need').hidden = !!name;
    if (!name) { $('j-name').focus(); return; }
    app.me.name = name; save();
    const code = myCode(), text = inFrame ? code : `${w('jodiMsg', name)} ${here()}#jodi-${code}`;
    if (!inFrame && navigator.share) {
      try { await navigator.share({ text }); $('jodi-d').close(); } catch { /* closed the share sheet */ }
      return;
    }
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    $('jodi-d').close(); toast(w(ok ? 'tJodiCopy' : 'tCopyBad'));
  });
  $('j-join').addEventListener('submit', (e) => {
    e.preventDefault();
    const j = L.readJodi($('j-paste').value);
    $('j-err').hidden = !!j && j.id !== app.me.id;
    if (!$('j-err').hidden) return;
    $('jodi-d').close(); join(j);
  });
  $('j-remove').onclick = () => { app.jodi = null; save(); $('jodi-d').close(); home(); toast(w('tJodiGone')); };
  let asked = null;
  function join(j) {
    asked = j;
    const same = app.jodi?.id === j.id;
    $('join-h').textContent = w(same ? 'joinSame' : 'joinNew', j.name);
    $('join-text').textContent = w('joinText', j.name, M.money(j.saved, j.cur), niceDate(j.date)) + (app.jodi && !same ? ` ${w('joinSwap', app.jodi.name)}` : '');
    $('join-yes').textContent = w(same ? 'joinUpdate' : 'joinYes');
    open('join-d');
  }
  $('join-yes').onclick = () => {
    app.jodi = asked; save(); $('join-d').close();
    if (app.plan) { home(); scrollTo(0, 0); if (!calm) coinShower($('fx'), jars()[0] ? [jars()[0].tagArt.p] : []); }
    toast(w(app.plan ? 'tJodi' : 'tJodiFirst', asked.name));
  };
  function fromLink() {
    if (!location.hash.startsWith('#jodi-')) return;
    const j = L.readJodi(location.hash);
    history.replaceState(null, '', location.pathname + location.search);
    if (j && j.id !== app.me.id) join(j); else toast(w(j ? 'tJodiSelf' : 'jodiBad'));
  }
  addEventListener('hashchange', fromLink);

  /* ---- share card: shows a percentage, never an amount ---- */
  let card = null, cardUrl = '';
  $('a-share').onclick = async () => {
    const jar = jars()[0], l = look(), s = L.summary(app.plan, today()), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1080; c.height = 1920;
    const dark = !!l.dark, font = (n, b = 700) => `${b} ${n}px -apple-system,"SF Pro Display",system-ui,sans-serif`;
    g.fillStyle = l.accent; g.fillRect(0, 0, 1080, 1920);
    if (l.scene) {
      const im = new Image(); im.src = sceneUrl(l);
      try { await im.decode(); g.drawImage(im, -75, 0, 1230, 1353); } catch { /* the plain colour stays */ }
    }
    g.textAlign = 'center';
    const jw = 860, jh = jw * 400 / 340;
    if (l.scene) { g.fillStyle = l.accent; g.beginPath(); g.ellipse(540, 1570, 900, 330, 0, 0, 7); g.fill(); g.fillRect(0, 1570, 1080, 350); }
    g.drawImage(jar.c, (1080 - jw) / 2, 250, jw, jh);
    g.fillStyle = l.scene ? (dark ? '#fff' : '#12304a') : l.ink; g.font = font(64);
    if (app.name) g.fillText(app.name, 540, 190, 980);
    g.fillStyle = l.ink; g.font = font(250, 800); g.fillText(`${Math.floor(s.progress * 100)}%`, 540, 1560);
    g.font = font(58); g.fillText(w('shareLine'), 540, 1650, 980);
    g.font = font(42, 600); g.globalAlpha = .75; g.fillText(inFrame ? 'Chillar' : `Chillar  ${(location.host + location.pathname).replace(/\/(index\.html)?$/, '')}`, 540, 1810, 980);
    card = await new Promise((r) => { c.toBlob(r, 'image/png'); });
    if (!card) return;
    URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(card);
    $('sh-pic').src = cardUrl;
    const file = new File([card], 'chillar.png', { type: 'image/png' }), can = !inFrame && navigator.canShare?.({ files: [file] });
    $('sh-go').hidden = inFrame; $('sh-go').textContent = w(can ? 'shareGo' : 'shareSave');
    $('sh-text').textContent = w(inFrame ? 'shareHold' : 'shareSafe');
    $('sh-go').onclick = async () => {
      if (can) { try { await navigator.share({ files: [file] }); } catch { /* closed */ } return; }
      const a = document.createElement('a'); a.href = cardUrl; a.download = 'chillar.png'; a.click();
    };
    open('share-d');
  };

  /** Called on every redraw of the home page. */
  function draw(s) {
    const st = L.streaks(app.plan, today()), j = app.jodi;
    applyLook(); goalCard(s); streakCard(st); jodiCard(s);
    let mine = Jar.coinsFor(s.progress, s.count), theirs = j ? Math.max(Math.round(j.saved / j.goal * 78), j.saved ? 5 : 0) : 0;
    if (mine + theirs > 74) { const k = 74 / (mine + theirs); theirs = Math.round(theirs * k); mine = Math.max(mine ? 1 : 0, Math.round(mine * k)); }
    return { mine, theirs, earned: L.MEDALS.filter((m) => st.best >= m) };
  }
  function extras(jar, { theirs, earned }, animate) {
    jar.extra('p', theirs, animate);
    for (const m of L.MEDALS) jar.extra(`s${m}`, earned.includes(m) ? 1 : 0, animate);
  }
  return { draw, extras, look, fromLink, applyLook };
}
