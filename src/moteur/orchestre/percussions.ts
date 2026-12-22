/* Batterie synthétisée : chaque frappe est calculée une fois, puis rejouée autant qu'il faut. */

/** Hasard répétable : le morceau est identique à chaque écoute. */
export function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Remplit un son échantillon par échantillon ; `f` reçoit le temps en secondes. */
function son(ctx: BaseAudioContext, duree: number, f: (t: number) => number): AudioBuffer {
  const b = ctx.createBuffer(1, Math.ceil(duree * ctx.sampleRate), ctx.sampleRate);
  const d = b.getChannelData(0);
  const fin = Math.min(0.01, duree / 4);
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate;
    d[i] = f(t) * Math.min(1, (duree - t) / fin);
  }
  return b;
}

/** Bruit blanc dont on garde les aigus, au-dessus de `coupe` hertz. */
function bruitAigu(ctx: BaseAudioContext, coupe: number, graine: number): () => number {
  const r = hasard(graine);
  const k = Math.exp((-2 * Math.PI * coupe) / ctx.sampleRate);
  let bas = 0;
  return () => {
    const x = r() * 2 - 1;
    bas = k * bas + (1 - k) * x;
    return x - bas;
  };
}

/** Peau frappée : une hauteur qui chute de `haut` à `bas` hertz, un claquement au début. */
function peau(ctx: BaseAudioContext, haut: number, bas: number, chute: number, tenue: number): AudioBuffer {
  let phase = 0;
  const clac = bruitAigu(ctx, 1500, 7);
  return son(ctx, tenue * 5, (t) => {
    phase += (2 * Math.PI * (bas + (haut - bas) * Math.exp(-t / chute))) / ctx.sampleRate;
    return Math.tanh(1.6 * Math.sin(phase)) * Math.exp(-t / tenue) + clac() * 0.5 * Math.exp(-t / 0.004);
  });
}

function caisseClaire(ctx: BaseAudioContext): AudioBuffer {
  const timbre = bruitAigu(ctx, 1200, 11);
  return son(ctx, 0.32, (t) => {
    const corps = Math.sin(2 * Math.PI * 196 * t) + 0.6 * Math.sin(2 * Math.PI * 331 * t);
    return Math.tanh(1.5 * (corps * 0.55 * Math.exp(-t / 0.045) + timbre() * 1.1 * Math.exp(-t / 0.075)));
  });
}

function metal(
  ctx: BaseAudioContext,
  duree: number,
  tenue: number,
  coupe: number,
  graine: number,
): AudioBuffer {
  const b = bruitAigu(ctx, coupe, graine);
  const partiels = [3170, 4210, 5390, 6870, 8130];
  return son(ctx, duree, (t) => {
    let m = 0;
    for (const f of partiels) m += Math.sign(Math.sin(2 * Math.PI * f * t));
    return (b() * 0.8 + m * 0.045) * Math.exp(-t / tenue);
  });
}

export interface Batterie {
  'grosse-caisse': AudioBuffer;
  'caisse-claire': AudioBuffer;
  charley: AudioBuffer;
  'charley-ouvert': AudioBuffer;
  cymbale: AudioBuffer;
  tom: AudioBuffer;
  baguette: AudioBuffer;
}

/** note du tom enregistré (les autres sont accélérés ou ralentis) */
export const NOTE_TOM = 45;

export const batterie = (ctx: BaseAudioContext): Batterie => ({
  'grosse-caisse': peau(ctx, 190, 52, 0.022, 0.085),
  'caisse-claire': caisseClaire(ctx),
  charley: metal(ctx, 0.09, 0.022, 6500, 3),
  'charley-ouvert': metal(ctx, 0.35, 0.11, 5500, 5),
  cymbale: metal(ctx, 1.8, 0.5, 3200, 9),
  tom: peau(ctx, 210, 110, 0.05, 0.11),
  baguette: son(ctx, 0.05, (t) => Math.sin(2 * Math.PI * 1750 * t) * Math.exp(-t / 0.008)),
});
