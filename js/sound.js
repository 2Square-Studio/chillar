/** Coin sounds, made in the browser: no audio files. Starts only after a tap, as phones require. */

let ctx, out, sounds, on = true, last = 0;

function ring(rate, seconds, partials, noise) {
  const n = Math.floor(rate * seconds), buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let v = (Math.random() * 2 - 1) * noise * Math.exp(-t * 1400);
    for (const [hz, amp, fade] of partials) v += Math.sin(6.28318 * hz * t) * amp * Math.exp(-t * fade);
    d[i] = v * Math.min(1, i / 12);
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < n; i++) d[i] /= peak;
  return buf;
}

/** Call from a tap. Safe to call every time. */
export function wakeSound() {
  if (!on) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const squash = ctx.createDynamicsCompressor();
      squash.threshold.value = -16; squash.ratio.value = 8;
      out = ctx.createGain(); out.gain.value = .55;
      out.connect(squash).connect(ctx.destination);
      const r = ctx.sampleRate;
      const coin = (f) => ring(r, .34, [[f, 1, 19], [f * 1.47, .75, 24], [f * 2.09, .5, 34], [f * 2.71, .32, 46], [f * .53, .22, 40]], .7);
      const glass = (f) => ring(r, .42, [[f, 1, 15], [f * 2.32, .55, 22], [f * 4.25, .3, 36]], .45);
      sounds = { coin: [3650, 4100, 4720, 5300].map(coin), glass: [1720, 2050, 2380].map(glass), flick: [ring(r, .8, [[4300, 1, 6], [6350, .6, 8], [8900, .25, 12]], .3)],
        knock: [ring(r, .2, [[410, 1, 42], [830, .7, 60], [1490, .4, 90]], 1)],
        blip: [660, 880, 990].map((f) => ring(r, .22, [1, 3, 5, 7].map((k) => [f * k, 1 / k, 14]), 0)) };
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}

/** kind: coin, glass, flick, knock or blip. force 0..1 */
export function clink(kind, force) {
  if (!on || !ctx || ctx.state !== 'running') return false;
  const t = ctx.currentTime;
  if ((kind === 'coin' || kind === 'glass') && t - last < .022) return false;
  last = t;
  const s = ctx.createBufferSource(), g = ctx.createGain(), list = sounds[kind];
  s.buffer = list[Math.floor(Math.random() * list.length)];
  s.playbackRate.value = .93 + Math.random() * .16;
  g.gain.value = Math.min(1, force);
  s.connect(g).connect(out);
  s.start();
  return true;
}

export function setSound(v) { on = v; if (!v && ctx) ctx.suspend(); }
