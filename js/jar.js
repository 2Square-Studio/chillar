/** A glass jar on a canvas. Coins fall, settle, and tumble when the jar is dragged. */

import { EXTRA_ART } from './looks.js';

const W = 340, H = 400;           // the jar's own units; the canvas scales them
const R = 15.5, FULL = 78;        // coin radius, coins in a full jar
const FLOOR = 372, TOP = 46;      // glass floor, rim
const CX = W / 2;
export const MOST = 20;           // the most coins one fill sends in

const KINDS = [
  { n: '1', rim: '#8f949b', face: ['#f4f6f8', '#b4bac2'], ink: '#6b7178' },
  { n: '2', rim: '#8f949b', face: ['#eceff2', '#a9b0b8'], ink: '#656b72' },
  { n: '5', rim: '#a8741a', face: ['#ffe08a', '#d79a2b'], ink: '#8a5a0c' },
  { n: '10', rim: '#a8741a', face: ['#ffdb80', '#cf9026'], ink: '#656b72', core: ['#f4f6f8', '#b9bfc6'] },
];

/** Half the inner width of the glass at height y: neck, shoulder, body, rounded foot. */
function half(y) {
  if (y < 74) return 88;
  if (y < 128) { const t = (y - 74) / 54; return 88 + 36 * (t * t * (3 - 2 * t)); }
  const foot = FLOOR - 40;
  if (y > foot) { const k = Math.min(1, (y - foot) / 40); return 84 + 40 * Math.sqrt(1 - k * k); }
  return 124;
}

export class Jar {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.coins = [];
    this.kinds = KINDS;
    this.queue = 0;
    this.still = 0;
    this.openAt = 0;                // coins wait outside until this time
    this.tilt = 0; this.vt = 0;
    this.onHit = null;              // (force 0..1, 'coin' | 'glass', x, y in jar units)
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.outline = this.glass();
    this.size();
    new ResizeObserver(() => { this.size(); this.draw(); }).observe(canvas);
    let last = null;
    canvas.addEventListener('pointermove', (e) => {
      if (last && e.buttons) this.shake((e.clientX - last.x) * .16, (e.clientY - last.y) * .08);
      else if (last && e.pointerType === 'mouse') this.shake(Math.max(-1.2, Math.min(1.2, (e.clientX - last.x) * .04)), 0);   // a hover only nudges
      last = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerleave', () => { last = null; });
    canvas.addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; this.shake((Math.random() - .5) * 5, -5); });
  }

  size() {
    const w = this.c.clientWidth || W;
    const dpr = Math.min(3, devicePixelRatio || 1);
    this.c.width = Math.round(w * dpr);
    this.c.height = Math.round(w * H / W * dpr);
    this.k = this.c.width / W;
    this.art = this.kinds.map((kind) => this.coinArt(kind));
    this.tagArt = Object.fromEntries(Object.entries(EXTRA_ART).map(([t, draw]) => [t, this.coinArt({ draw })]));
  }

  coinArt(kind) {
    const s = Math.ceil(R * 2 * this.k) + 4, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.translate(s / 2, s / 2); g.scale(this.k, this.k);
    if (kind.draw) { kind.draw(g, R); return c; }
    const disc = (r, fill) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = fill; g.fill(); };
    const metal = ([a, b], r) => { const m = g.createLinearGradient(-r, -r, r, r); m.addColorStop(0, a); m.addColorStop(1, b); return m; };
    disc(R, kind.rim); disc(R - 1.3, metal(kind.face, R));
    if (kind.core) { disc(R * .68, kind.rim); disc(R * .64, metal(kind.core, R * .7)); }
    else { g.beginPath(); g.arc(0, 0, R - 3.4, 0, 7); g.lineWidth = .7; g.strokeStyle = kind.ink + '66'; g.stroke(); }
    g.fillStyle = kind.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${kind.n.length > 1 ? 10.5 : 13}px -apple-system, system-ui, sans-serif`;
    g.fillText(kind.n, 0, .8);
    return c;
  }

  glass() {
    const p = new Path2D(), pad = 7;
    const pts = [], end = FLOOR + 9;
    for (let y = TOP; y <= end; y += 1) pts.push([half(y < FLOOR - 40 ? y : Math.max(FLOOR - 40, y - 9)) + pad, y]);
    p.moveTo(CX - pts[0][0], TOP);
    for (const [h, y] of pts) p.lineTo(CX - h, y);
    for (const [h, y] of pts.reverse()) p.lineTo(CX + h, y);
    return p;
  }

  /** Earned coins shine. */
  glint(c) {
    const g = this.x, t = (performance.now() / 900 + c.k) % 6.28, r = 7 + Math.sin(t) * 2;
    g.save(); g.translate(c.x + 8, c.y - 8); g.rotate(t * .3); g.fillStyle = '#fff'; g.shadowColor = '#fff6b0'; g.shadowBlur = 8 * this.k;
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .18 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore();
  }

  /** How many coins a jar shows: by money, but never fewer than one per filled box early on. */
  static coinsFor(progress, count) {
    return count ? Math.max(Math.round(Math.min(1, progress) * FULL), Math.min(count, 24)) : 0;
  }

  /** Coins are added from above or taken off the top until `want` are in the jar. */
  level(want, animate = true) {
    const mine = this.coins.filter((c) => !c.tag), have = mine.length + this.queue;
    if (want < have) {
      this.queue = 0;
      const gone = new Set(mine.sort((a, b) => b.y - a.y).slice(want));
      this.coins = this.coins.filter((c) => !gone.has(c));
      this.wake();
    } else this.queue += want - have;
    if (!animate || this.calm) {
      while (this.queue) { this.queue--; this.add(FLOOR - 20 - Math.random() * 230); }
      this.settle();
    } else this.wake();
  }

  settle() { const h = this.onHit; this.onHit = null; for (let i = 0; i < 420; i++) this.step(); this.onHit = h; this.tilt = this.vt = 0; this.draw(); }

  /** Keeps exactly n coins of an extra kind: earned coins, or a partner's. */
  extra(tag, n, animate = true) {
    const have = this.coins.filter((c) => c.tag === tag);
    if (have.length === n) return;
    if (have.length > n) { const gone = new Set(have.slice(n)); this.coins = this.coins.filter((c) => !gone.has(c)); }
    for (let i = have.length; i < n; i++) this.add(animate && !this.calm ? -20 - i * 34 : FLOOR - 20 - Math.random() * 230, tag);
    if (animate && !this.calm) this.wake(); else this.settle();
  }

  look({ tokens = [], dark }) {
    this.kinds = [...KINDS, ...tokens.map((draw) => ({ draw }))];
    this.night = dark;
    for (const c of this.coins) c.k = this.pick();
    this.size(); this.draw();
  }

  pick() {
    const extra = this.kinds.length - KINDS.length;
    return extra && Math.random() < .55 ? KINDS.length + Math.floor(Math.random() * extra) : Math.floor(Math.random() * KINDS.length);
  }

  /** Every fill is seen: at least `n` coins fall. In a fuller jar they replace coins at the bottom. */
  rain(n, wait = 0) {
    if (this.calm) { this.onHit?.(.7, 'coin', CX, FLOOR); return; }
    this.openAt = performance.now() + wait;
    const swap = Math.min(n, MOST) - this.queue;
    if (swap > 0) {
      const gone = new Set(this.coins.filter((c) => !c.tag).sort((a, b) => b.y - a.y).slice(0, swap));
      this.coins = this.coins.filter((c) => !gone.has(c));
      this.queue += swap;
    }
    this.wake();
  }

  add(y = -20, tag = '') {
    const x = CX + (Math.random() - .5) * 90;
    this.coins.push({ x, y, px: x - (Math.random() - .5) * 1.6, py: y - (y < 0 ? 5 : 0), a: Math.random() * 6, tag, k: this.pick(), flip: y < 0 ? Math.random() * 6 : 0, air: y < 0, v: 0 });
  }

  shake(dx, dy) {
    if (this.calm) return;
    const m = (v) => Math.max(-7, Math.min(7, v));
    for (const c of this.coins) {
      c.px = c.x - m(c.x - c.px + m(dx) * (.5 + Math.random() * .6));
      if (!c.air) c.py = c.y - m(c.y - c.py + Math.min(0, m(dy)) * Math.random());
    }
    this.wake();
  }

  wake() {
    this.still = 0;
    if (this.raf) return;
    let prev = performance.now(), owed = 0, tick = 0;
    const loop = (now) => {
      owed = Math.min(50, owed + now - prev); prev = now;
      while (owed >= 8.33) {
        owed -= 8.33;
        if (this.queue && now >= this.openAt && tick++ % 9 === 0) { this.queue--; this.add(); }
        this.step();
      }
      this.draw();
      this.raf = this.queue || this.still < 60 ? requestAnimationFrame(loop) : 0;
    };
    this.raf = requestAnimationFrame(loop);
  }

  step() {
    const cs = this.coins, n = cs.length;
    let fastest = 0;
    for (const c of cs) {
      let vx = (c.x - c.px) * .992, vy = (c.y - c.py) * .992;
      c.px = c.x; c.py = c.y;
      c.x += vx; c.y += Math.min(13, vy + .11);
    }
    for (let it = 0; it < 7; it++) {
      for (let i = 0; i < n; i++) {
        const a = cs[i];
        for (let j = i + 1; j < n; j++) {
          const b = cs[j], dx = b.x - a.x, dy = b.y - a.y;
          if (dx > 2 * R || dx < -2 * R || dy > 2 * R || dy < -2 * R) continue;
          const d = Math.hypot(dx, dy) || .01;
          if (d >= 2 * R) continue;
          const push = (2 * R - d) / d * .46;
          a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        }
      }
      for (const c of cs) {
        if (c.y > FLOOR - R) c.y = FLOOR - R;
        if (!c.air && c.y < TOP + R + 14) c.y = TOP + R + 14;   // landed coins never leave the jar
        if (c.y > 0) { const h = half(Math.min(c.y + R * .4, FLOOR - 8)) - R; c.x = Math.max(CX - h, Math.min(CX + h, c.x)); }
      }
    }
    for (const c of cs) {
      const vx = c.x - c.px, vy = c.y - c.py, v = Math.hypot(vx, vy);
      c.a += vx / R;
      if (v < .16) { c.px = c.x - vx * .55; c.py = c.y - vy * .55; }
      else if (c.y > TOP + 80) { c.px = c.x - vx * .975; c.py = c.y - vy * .985; }
      if (v > fastest) fastest = v;
      if (c.air) c.flip += .19;
      const lost = c.v - v;
      if (lost > .9 && c.y > TOP) {
        const force = Math.min(1, lost / 6), glass = c.y > FLOOR - R - 1 || Math.abs(c.x - CX) > half(Math.min(c.y, FLOOR - 40)) - R - 1.5;
        if (lost > 1.6) { c.py = c.y + c.v * .42; c.px -= (Math.random() - .5) * lost * .3; c.a += .3; }   // bounce
        if (c.air) this.vt += (c.x - CX) / 120 * force * .4;   // only a falling coin rocks the jar, never a hover or shake
        c.air = false;
        this.onHit?.(force, glass ? 'glass' : 'coin', c.x, c.y);
      }
      c.v = Math.hypot(c.x - c.px, c.y - c.py);
    }
    this.vt = (this.vt - this.tilt * .035) * .94; this.tilt = Math.max(-1.5, Math.min(1.5, this.tilt + this.vt));
    if (Math.abs(this.tilt) + Math.abs(this.vt) > .06) fastest = 1;
    this.still = fastest < .13 ? this.still + 1 : 0;
  }

  draw() {
    const g = this.x, dark = this.night ?? (getComputedStyle(this.c).colorScheme === 'dark'
      || (getComputedStyle(this.c).colorScheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
    const line = dark ? '255,255,255' : '60,72,88';
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.clearRect(0, 0, W, H);
    this.c.style.transform = this.calm ? '' : `rotate(${this.tilt.toFixed(3)}deg)`;

    const shade = g.createRadialGradient(CX, 389, 10, CX, 389, 140);
    shade.addColorStop(0, `rgba(0,0,0,${dark ? .5 : .2})`); shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(0, 389 * .93); g.scale(1, .07); g.fillStyle = shade; g.fillRect(0, 200, W, 380); g.restore();

    const back = g.createLinearGradient(CX - 130, 0, CX + 130, 0);
    const tint = dark ? [.16, .05, .12] : [.13, .03, .1];
    back.addColorStop(0, `rgba(${line},${tint[0]})`); back.addColorStop(.5, `rgba(${line},${tint[1]})`); back.addColorStop(1, `rgba(${line},${tint[2]})`);
    g.fillStyle = back; g.fill(this.outline);
    g.lineWidth = 3; g.strokeStyle = `rgba(${line},.22)`;
    g.beginPath(); g.ellipse(CX, TOP, 95, 11, 0, Math.PI, 2 * Math.PI); g.stroke();

    for (const c of this.coins) {
      const s = c.tag ? this.tagArt[c.tag] : this.art[c.k], w = s.width / this.k;
      g.save(); g.translate(c.x, c.y); g.rotate(c.a); if (c.air) g.scale(1, Math.max(.12, Math.abs(Math.cos(c.flip)))); g.drawImage(s, -w / 2, -w / 2, w, w); g.restore();
      if (c.tag && c.tag !== 'p') this.glint(c);
    }

    g.lineWidth = 2.2; g.strokeStyle = `rgba(${line},${dark ? .42 : .34})`; g.stroke(this.outline);
    g.beginPath(); g.ellipse(CX, TOP, 95, 11, 0, 0, Math.PI); g.lineWidth = 5; g.strokeStyle = `rgba(${line},${dark ? .3 : .2})`; g.stroke();
    g.beginPath(); g.ellipse(CX, TOP + 17, 95, 11, 0, 0, Math.PI); g.lineWidth = 2; g.strokeStyle = `rgba(${line},.2)`; g.stroke();

    g.lineCap = 'round';
    const shine = g.createLinearGradient(0, 130, 0, 340);
    shine.addColorStop(0, `rgba(255,255,255,${dark ? .5 : .95})`); shine.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = shine; g.lineWidth = 9; g.beginPath(); g.moveTo(CX - 110, 146); g.lineTo(CX - 110, 318); g.stroke();
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(CX + 113, 150); g.lineTo(CX + 113, 262); g.stroke();
  }
}
