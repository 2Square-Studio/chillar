/** Coins that fly over the page: from the tapped box into the jar, and a shower at each quarter. */

let sign = '₹';
export const coinSign = (s) => { sign = s; };
const FLIGHT = 620, GAP = 75;     // GAP matches how fast the jar lets coins in
const GOLD = ['#ffe08a', '#d79a2b', '#8a5a0c'], STEEL = ['#f6f8fa', '#aab1b9', '#656b72'];
let c, g, dpr = 1, raf = 0, flights = [], sparks = [], shower = [];

function start(canvas) {
  c = canvas; g = c.getContext('2d');
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * dpr; c.height = innerHeight * dpr; };
  size(); addEventListener('resize', size);
}

function coin(x, y, r, spin, turn, art) {
  if (art instanceof HTMLCanvasElement) {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, Math.max(.07, Math.abs(Math.cos(spin)))); g.drawImage(art, -r, -r, 2 * r, 2 * r); g.restore();
    return;
  }
  const [a, b, ink] = art, k = Math.cos(spin), thin = Math.max(.07, Math.abs(k));
  g.save(); g.translate(x, y); g.rotate(turn);
  g.fillStyle = ink; g.beginPath(); g.ellipse(0, r * .13 * (1 - thin), r, r * thin + r * .08, 0, 0, 7); g.fill();
  g.scale(1, thin);
  const m = g.createLinearGradient(-r, -r, r, r);
  m.addColorStop(0, k > 0 ? a : b); m.addColorStop(.5, k > 0 ? b : a); m.addColorStop(1, a);
  g.fillStyle = m; g.beginPath(); g.arc(0, 0, r * .94, 0, 7); g.fill();
  g.strokeStyle = ink; g.globalAlpha *= .45; g.lineWidth = r * .07; g.beginPath(); g.arc(0, 0, r * .74, 0, 7); g.stroke();
  g.globalAlpha /= .45;
  g.fillStyle = ink; g.font = `700 ${r * (sign.length > 1 ? 1.5 / sign.length : 1)}px -apple-system,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, 0, r * .06);
  g.restore();
}

function star(x, y, r, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, l = i % 2 ? r * .22 : r; g.lineTo(Math.cos(q) * l, Math.sin(q) * l); }
  g.fill(); g.restore();
}

export function sparkle(x, y, n = 5, push = 2.4) {
  for (let i = 0; i < n && sparks.length < 160; i++) {
    const a = Math.random() * 6.28, v = push * (.4 + Math.random());
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, r: 3 + Math.random() * 6, a });
  }
  run();
}

/** Sends n coins from a point to the mouth of a jar. `mouth` is asked every frame, so scrolling is fine. */
export function fly(canvas, from, mouth, n, size, onLaunch, arts = []) {
  if (!c) start(canvas);
  const now = performance.now();
  for (let i = 0; i < n; i++) {
    flights.push({ t0: now + i * GAP, x: from.x + (Math.random() - .5) * Math.min(from.w * .5, 24 * n), y: from.y, mouth,
      bend: (Math.random() - .5) * 170, lift: 90 + Math.random() * 90, spin: 3 + Math.floor(Math.random() * 3), size, kind: arts.length && Math.random() < .7 ? arts[Math.floor(Math.random() * arts.length)] : Math.random() < .55 ? GOLD : STEEL, onLaunch });
  }
  run();
  return FLIGHT;
}

export function coinShower(canvas, arts = []) {
  if (!c) start(canvas);
  for (let i = 0; i < 54; i++) shower.push({ x: Math.random() * innerWidth, y: -40 - Math.random() * innerHeight * .9, vx: (Math.random() - .5) * 1.6, vy: 3 + Math.random() * 3, r: 11 + Math.random() * 17, s: Math.random() * 6, vs: .1 + Math.random() * .2, a: Math.random() * 6, kind: arts.length && Math.random() < .5 ? arts[Math.floor(Math.random() * arts.length)] : Math.random() < .7 ? GOLD : STEEL });
  run();
}

function run() {
  if (raf || !c) return;
  let prev = performance.now();
  const loop = (now) => {
    const dt = Math.min(3, (now - prev) / 16.67); prev = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    flights = flights.filter((f) => {
      const t = (now - f.t0) / FLIGHT;
      if (t < 0) return true;
      if (f.onLaunch) { f.onLaunch(); f.onLaunch = null; }
      if (t >= 1) return false;
      const to = f.mouth(), e = t * t * (3 - 2 * t), u = 1 - e;
      const mx = (f.x + to.x) / 2 + f.bend, my = Math.max(24, Math.min(f.y, to.y) - f.lift);
      const x = u * u * f.x + 2 * u * e * mx + e * e * to.x, y = u * u * f.y + 2 * u * e * my + e * e * to.y;
      if (Math.random() < .55 * dt && sparks.length < 160) sparks.push({ x, y, vx: (Math.random() - .5) * .7, vy: .3, life: .8, r: 2 + Math.random() * 5, a: Math.random() * 3 });
      const r = f.size + (to.r - f.size) * e + Math.sin(t * Math.PI) * 9;
      coin(x, y, r, t * f.spin * Math.PI * 2, f.bend * .004, f.kind);
      return true;
    });
    for (const s of shower) { s.x += s.vx * dt; s.vy += .13 * dt; s.y += s.vy * dt; s.s += s.vs * dt; coin(s.x, s.y, s.r, s.s, s.a, s.kind); }
    shower = shower.filter((s) => s.y < innerHeight + 40);
    g.fillStyle = '#f2b632';
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += .07 * dt; s.life -= .034 * dt; g.globalAlpha = Math.max(0, s.life); star(s.x, s.y, s.r * Math.max(0, s.life), s.a); }
    g.globalAlpha = 1;
    sparks = sparks.filter((s) => s.life > 0);
    raf = flights.length || sparks.length || shower.length ? requestAnimationFrame(loop) : 0;
    if (!raf) g.clearRect(0, 0, innerWidth, innerHeight);
  };
  raf = requestAnimationFrame(loop);
}
