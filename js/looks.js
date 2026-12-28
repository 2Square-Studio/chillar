/** Jar looks. Every scene and token is an original drawing: no film, team or game is shown. */

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const move = (attr, values, dur) => (calm ? '' : `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite"/>`);
const slide = (values, dur, type = 'translate') => (calm ? '' : `<animateTransform attributeName="transform" type="${type}" values="${values}" dur="${dur}s" repeatCount="indefinite"/>`);
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440" viewBox="0 0 400 440" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
const sky = (a, b, c) => `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="400" height="440" fill="url(#s)"/>`;

const cloud = (x, y, k, d) => `<g transform="translate(${x} ${y}) scale(${k})"><g fill="#fff" opacity=".9">${slide('0 0;26 0;0 0', d)}<rect width="86" height="24" rx="12"/><circle cx="30" cy="2" r="17"/><circle cx="54" cy="5" r="13"/></g></g>`;
const travel = svg(`${sky('#6cc6f5', '#c5ebfb', '#fff0cf')}
<circle cx="322" cy="92" r="33" fill="#ffd45c"/>${cloud(18, 96, .9, 16)}${cloud(262, 168, .7, 21)}
<path d="M-10 330 80 196 150 292 214 214 312 330z" fill="#7f9bd0"/><path d="M80 196 57 230l15-5 10 11 13-9 9 4zM214 214l-22 27 14-4 10 9 12-9 11 5z" fill="#fff"/>
<path d="M180 340 310 226 420 330v20z" fill="#5f7fbd"/><path d="M0 330q110-52 220-12t190-14v140H0z" fill="#59b57c"/><path d="M0 376q130-44 250-8t160-10v90H0z" fill="#3f9d68"/>
<path d="M200 440q-34-44 8-62t-14-44" fill="none" stroke="#f4e3bd" stroke-width="9" stroke-linecap="round"/>
<g>${slide('-70 40;470 -60', 13)}<path d="M-88 74q40 8 74-3" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 7"/><path d="M0 66l40-10q12-2 12 4t-12 8L4 76l-10-10zM16 66 4 44l8-2 20 20zM18 70 16 90l7-2 13-21z" fill="#fff" stroke="#38517f" stroke-width="2" stroke-linejoin="round"/></g>`);

const tower = (x, flip) => `<g transform="translate(${x} 0) scale(${flip} 1)"><path d="M0 330V86" stroke="#d7e2e6" stroke-width="7"/><rect x="-27" y="44" width="54" height="42" rx="6" fill="#40575f"/>${rep(6, (i) => `<circle cx="${-16 + (i % 3) * 16}" cy="${56 + Math.floor(i / 3) * 18}" r="6" fill="#fffbe0"/>`)}<path d="M-22 90 40 360h110z" fill="#fffbe0" opacity=".16"/></g>`;
const cricket = svg(`${sky('#0e3554', '#2d7893', '#8fd0c4')}
<path d="M0 250q200-66 400 0v80H0z" fill="#22495c"/>${rep(150, (i) => `<circle cx="${(i * 53) % 400}" cy="${246 + (i * 29) % 58}" r="3" fill="${['#ffcf5c', '#ff7a59', '#fff', '#57c4e5'][i % 4]}" opacity=".75"/>`)}
${tower(42, 1)}${tower(358, -1)}<ellipse cx="200" cy="404" rx="330" ry="112" fill="#3aa85b"/>${rep(4, (i) => `<ellipse cx="200" cy="${404 + i * 8}" rx="${290 - i * 66}" ry="${94 - i * 20}" fill="${i % 2 ? '#3aa85b' : '#47bb6a'}"/>`)}
<path d="M172 318h56l44 122H128z" fill="#dcb980"/><g stroke="#fff3d6" stroke-width="5" stroke-linecap="round"><path d="M38 372v-50M52 372v-50M66 372v-50"/><path d="M37 320h30" stroke-width="4"/></g>
<g transform="translate(346 372) rotate(28)"><rect x="-9" y="-58" width="18" height="58" rx="6" fill="#e9c48b"/><rect x="-3.500" y="-88" width="7" height="34" rx="3" fill="#c5383a"/></g>
<g>${slide('60 300;200 10;420 150', 5)}<circle r="9" fill="#d8322f"/><path d="M-6-6q6 6 0 12M6-6q-6 6 0 12" stroke="#fff" stroke-width="1.500" fill="none"/></g>`);

const px = (rows, x, y, s, colors) => rows.map((r, j) => [...r].map((ch, i) => (colors[ch] ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s + .3}" height="${s + .3}" fill="${colors[ch]}"/>` : '')).join('')).join('');
const gaming = svg(`${sky('#071a2b', '#0d3a4f', '#0f6a6d')}
${rep(46, (i) => `<rect x="${(i * 89) % 400}" y="${(i * 47) % 250}" width="4" height="4" fill="${i % 5 ? '#bdf5ee' : '#ff6fa5'}">${i % 4 ? '' : move('opacity', '1;.15;1', 1.5 + i % 3)}</rect>`)}
${rep(20, (i) => { const h = [40, 72, 56, 100, 64, 88, 48, 76, 112, 60][i % 10]; return `<rect x="${i * 20}" y="${322 - h}" width="20.500" height="${h + 10}" fill="#0b2c40"/><rect x="${i * 20 + 6}" y="${334 - h}" width="6" height="6" fill="${i % 3 ? '#35e0d0' : '#ffcf5c'}" opacity=".8"/>`; })}
<rect y="322" width="400" height="118" fill="#0a2233"/>${rep(9, (i) => `<path d="M${200 + (i - 4) * 26} 322 ${200 + (i - 4) * 98} 440" stroke="#35e0d0" stroke-width="2" opacity=".7"/>`)}${rep(5, (i) => `<path d="M0 ${322 + i * i * 7}h400" stroke="#35e0d0" stroke-width="2" opacity=".7"/>`)}
<g>${slide('0 0;0 -12;0 0', 2.4)}${px(['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], 24, 122, 7, { r: '#ff5b7f', w: '#fff' })}</g>
<g>${slide('0 -8;0 6;0 -8', 3)}${px(['..cc..', '.cwcc.', 'cwcccc', '.cccd.', '..cd..'], 334, 96, 7, { c: '#48e2ff', w: '#fff', d: '#1ba6cf' })}</g>`);

const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">${rep(8, (i) => `<circle cx="${(Math.cos(i * .785) * r * .6).toFixed(1)}" cy="${(Math.sin(i * .785) * r * .6).toFixed(1)}" r="${r * .42}" fill="${c}"/>`)}<circle r="${r * .5}" fill="#ffd94f"/></g>`;
const garland = (x0, x1, y, sag, n) => rep(n, (i) => { const t = i / (n - 1); return flower((x0 + (x1 - x0) * t).toFixed(1), (y + Math.sin(t * Math.PI) * sag).toFixed(1), 11, i % 2 ? '#ff9a1f' : '#ffb52e'); });
const arch = (x, w, h) => `<path d="M${x} 440V${440 - h * .62}q0-${h * .2} ${w * .28}-${h * .26} ${w * .16}-${h * .03} ${w * .22}-${h * .12} ${w * .06} ${h * .09} ${w * .22} ${h * .12} ${w * .28} ${h * .06} ${w * .28} ${h * .26}V440z"`;
const bollywood = svg(`${sky('#7a1250', '#d92f6e', '#ff9a56')}
<g opacity=".25" fill="#fff2c9"><path d="M60-20 0 440h170z">${move('opacity', '1;.3;1', 3)}</path><path d="M340-20 230 440h180z">${move('opacity', '.3;1;.3', 3)}</path></g>
${arch(-34, 136, 330)} fill="#8d1a58"/>${arch(298, 136, 330)} fill="#8d1a58"/>${arch(-20, 108, 300)} fill="#ffb45e"/>${arch(312, 108, 300)} fill="#ffb45e"/>
<ellipse cx="200" cy="416" rx="270" ry="64" fill="#5d0d3f"/><ellipse cx="200" cy="404" rx="250" ry="54" fill="#a51f5f"/>${rep(15, (i) => `<circle cx="${18 + i * 26}" cy="${424 - Math.sin((i + .5) / 15 * 3.14) * -22}" r="5" fill="#ffe08a">${move('opacity', i % 2 ? '1;.25;1' : '.25;1;.25', 1.2)}</circle>`)}
${garland(-8, 138, 10, 44, 11)}${garland(138, 264, 10, 34, 10)}${garland(264, 408, 10, 44, 11)}${rep(4, (i) => garland([12, 134, 268, 390][i], [12, 134, 268, 390][i], 0, 0, 1) + rep(5, (j) => flower([12, 134, 268, 390][i], 26 + j * 17, 9, j % 2 ? '#fff0d0' : '#ff9a1f')))}
${rep(16, (i) => `<g><ellipse cx="${(i * 71) % 400}" cy="0" rx="4" ry="7" fill="${i % 2 ? '#ff7fa8' : '#ffd0dc'}"/>${slide(`0 -20;${i % 2 ? 24 : -24} 220;0 460`, 6 + i % 5)}</g>`)}`);

const bulbs = (y) => rep(17, (i) => `<circle cx="${8 + i * 24}" cy="${y}" r="5.500" fill="#fff0b0">${move('opacity', i % 2 ? '1;.25;1' : '.25;1;.25', 1)}</circle>`);
const curtain = (flip) => `<g transform="${flip ? 'translate(400 0) scale(-1 1)' : ''}">${rep(5, (i) => `<path d="M${i * 23 - 8} 30h26q${8 - i * 3} 190-${i * 9} 410h-24q${2 + i * 6}-230-2-410z" fill="${i % 2 ? '#b31c2b' : '#8c1220'}"/>`)}<path d="M-8 262q58 20 74-10" stroke="#f2c14e" stroke-width="8" fill="none"/></g>`;
const hollywood = svg(`${sky('#0b1230', '#1c2a5c', '#49539a')}
<g fill="#fff6cf" opacity=".3"><path d="M200 440 60-20h56z">${slide('-7 200 440;9 200 440;-7 200 440', 7, 'rotate')}</path><path d="M200 440 290-20h56z">${slide('8 200 440;-8 200 440;8 200 440', 8, 'rotate')}</path></g>
${rep(24, (i) => `<circle cx="${(i * 97) % 400}" cy="${50 + (i * 61) % 210}" r="${1.500 + i % 2}" fill="#fff">${i % 3 ? '' : move('opacity', '1;.2;1', 2 + i % 3)}</circle>`)}
<path d="M0 350h400v90H0z" fill="#3a0c17"/><path d="M130 350h140l70 90H60z" fill="#c22335"/><path d="M130 350 60 440M270 350l70 90" stroke="#f2c14e" stroke-width="5"/>
${curtain(0)}${curtain(1)}<rect width="400" height="34" fill="#f2c14e"/><rect width="400" height="26" fill="#8c1220"/>${bulbs(13)}`);

/* ---- tokens that mix with the coins: drawn in a circle of radius r ---- */
const disc = (g, r, c, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
const poly = (g, pts, c) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); g.fillStyle = c; g.fill(); };
const starPts = (r, k = .45) => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const line = (g, c, w, ...pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const base = (g, r, rim, face) => { disc(g, r, rim); disc(g, r - 1.4, face); };

const T = {
  plane(g, r) { base(g, r, '#2b6ea6', '#58b7ea'); poly(g, [[-9, 1], [8, -7], [3, 9], [0, 3]], '#fff'); },
  compass(g, r) { base(g, r, '#8a5a0c', '#fff6df'); poly(g, [[0, -10], [3.4, 0], [-3.4, 0]], '#e2483d'); poly(g, [[0, 10], [3.4, 0], [-3.4, 0]], '#3b4f6b'); disc(g, 1.8, '#8a5a0c'); },
  beach(g, r) { base(g, r, '#c8453a', '#fff'); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 1.4, i * 2.094, i * 2.094 + 1.05); g.fillStyle = ['#ff6b57', '#ffc83d', '#3fb6e8'][i]; g.fill(); } disc(g, 3, '#fff'); },
  ball(g, r) { base(g, r, '#8e1718', '#d8322f'); g.strokeStyle = '#fff'; g.lineWidth = 1.3; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 17, 0, 14.5, s < 0 ? -.8 : 2.34, s < 0 ? .8 : 3.94); g.stroke(); } for (let i = -2; i < 3; i++) line(g, '#fff', 1, [-2, i * 4], [2, i * 4]); },
  white(g, r) { base(g, r, '#9aa3aa', '#fdfdfb'); for (let i = -3; i < 4; i++) line(g, '#c5383a', 1.4, [-3, i * 3.6 - 1], [3, i * 3.6 + 1]); },
  cup(g, r) { base(g, r, '#1c6b3c', '#3aa85b'); g.strokeStyle = '#ffd45c'; g.lineWidth = 2; g.beginPath(); g.arc(0, -3, 7.5, 0, Math.PI); g.stroke(); poly(g, [[-5.5, -8], [5.5, -8], [3.5, 2], [-3.5, 2]], '#ffd45c'); g.fillRect(-1.3, 1, 2.6, 5); g.fillRect(-4.5, 6, 9, 2.4); },
  pad(g, r) { base(g, r, '#0b2c40', '#35e0d0'); g.fillStyle = '#0b2c40'; g.fillRect(-9, -3, 18, 6); g.fillRect(-3, -9, 6, 18); },
  heart(g, r) { base(g, r, '#8f1d3c', '#ffd3de'); g.fillStyle = '#ff3f6d'; ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, j) => [...row].forEach((v, i) => +v && g.fillRect(-8.75 + i * 2.5, -7 + j * 2.5, 2.7, 2.7))); },
  gem(g, r) { base(g, r, '#ffcf5c', '#0d3a4f'); poly(g, [[-9, -3], [-5, -8], [5, -8], [9, -3], [0, 9]], '#48e2ff'); poly(g, [[-3.5, -3], [3.5, -3], [0, 9]], '#c9f7ff'); },
  marigold(g, r) { for (let i = 0; i < 12; i++) disc(g, 5, i % 2 ? '#ff8a12' : '#ffb02e', Math.cos(i * .524) * (r - 5), Math.sin(i * .524) * (r - 5)); disc(g, r - 5.500, '#ffc23d'); disc(g, r - 9, '#ff9a1f'); },
  reel(g, r) { base(g, r, '#2a2a30', '#5a5a64'); for (let i = 0; i < 5; i++) disc(g, 3.5, '#1a1a1e', Math.cos(i * 1.2566) * 8, Math.sin(i * 1.2566) * 8); disc(g, 2, '#f2c14e'); },
  shades(g, r) { base(g, r, '#8a1249', '#ff6fa0'); g.fillStyle = '#1c0a14'; g.beginPath(); g.roundRect(-11, -4.500, 9.500, 8, 3); g.roundRect(1.5, -4.500, 9.500, 8, 3); g.fill(); g.fillRect(-3, -3.500, 6, 1.800); },
  star(g, r) { base(g, r, '#8c1220', '#c22335'); poly(g, starPts(10.5), '#ffd45c'); },
  popcorn(g, r) { base(g, r, '#b31c2b', '#fff'); g.save(); g.beginPath(); g.arc(0, 0, r - 1.4, 0, 7); g.clip(); for (let i = -2; i < 3; i++) { g.fillStyle = '#e23b4b'; g.fillRect(i * 6 - 1.5, 0, 3, r); } for (const [x, y] of [[-8, -4], [-2, -7], [5, -6], [9, -2], [1, -1], [-5, 0]]) disc(g, 4.4, y < -5 ? '#ffe9a8' : '#ffd45c', x, y); g.restore(); },
};

export const LOOKS = {
  classic: { hi: 'Classic', en: 'Classic', accent: '#f2b632', ink: '#2b1d00', tokens: [] },
  travel: { hi: 'Safar', en: 'Travel', accent: '#ff9c73', ink: '#351003', tokens: [T.plane, T.compass, T.beach], scene: travel },
  cricket: { hi: 'Cricket', en: 'Cricket', accent: '#5fd383', ink: '#03240f', tokens: [T.ball, T.white, T.cup], scene: cricket, dark: true, launch: 'knock' },
  gaming: { hi: 'Gaming', en: 'Gaming', accent: '#35e0d0', ink: '#04211f', tokens: [T.pad, T.heart, T.gem], scene: gaming, dark: true, launch: 'blip' },
  bollywood: { hi: 'Bollywood', en: 'Bollywood', accent: '#ff86a9', ink: '#3a0318', tokens: [T.marigold, T.reel, T.shades], scene: bollywood, dark: true },
  hollywood: { hi: 'Hollywood', en: 'Hollywood', accent: '#ffcb47', ink: '#2b1d00', tokens: [T.star, T.popcorn, T.reel], scene: hollywood, dark: true },
};
export const sceneUrl = (l) => (l.scene ? `data:image/svg+xml,${encodeURIComponent(l.scene)}` : '');

/** Coins you earn, and your partner's coins. */
export const EXTRA_ART = {
  s7(g, r) { base(g, r, '#7d8792', '#f3f7fb'); disc(g, r - 4, '#c3ccd6'); poly(g, starPts(8.5), '#fff'); },
  s30(g, r) { base(g, r, '#9a6500', '#ffd23f'); disc(g, r - 4, '#ffb800'); poly(g, starPts(9.5), '#fff6c9'); },
  s100(g, r) { base(g, r, '#2a7fb8', '#dff6ff'); poly(g, [[-10.5, -3], [-6, -9], [6, -9], [10.5, -3], [0, 11]], '#6fd3ff'); poly(g, [[-4.5, -3], [4.5, -3], [0, 11]], '#fff'); poly(g, [[-6, -9], [0, -3], [6, -9]], '#c9f0ff'); },
  p(g, r) { base(g, r, '#8a3a22', '#f0a183'); disc(g, r - 3.4, '#d97a5c'); poly(g, [[0, 9], [-8.5, 0], [-7, -6], [-3, -7], [0, -3.5], [3, -7], [7, -6], [8.5, 0]], '#fff1ea'); },
};
