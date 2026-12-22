/* Cordes pincées (guitares et basse) : une impulsion de bruit qui tourne dans une boucle amortie, comme l'onde
   dans une vraie corde. La saturation et l'ampli viennent ensuite (orchestre.ts). */
import { hasard } from './percussions';

export interface Corde {
  /** temps que met la corde à s'éteindre (s) */
  tenue: number;
  /** 0 : médiator doux et rond, 1 : attaque brillante */
  brillance: number;
}

const LONGUEUR_MAX = 3;

export const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** Le son d'une corde, et la vitesse de lecture qui la rend juste. */
export function corde(ctx: BaseAudioContext, note: number, c: Corde): { son: AudioBuffer; vitesse: number } {
  const f = hertz(note);
  const boucle = Math.max(2, Math.round(ctx.sampleRate / f - 0.5));
  const n = Math.ceil(Math.min(LONGUEUR_MAX, c.tenue * 2) * ctx.sampleRate);
  const son = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = son.getChannelData(0);
  const r = hasard(note * 97 + 13);
  let doux = 0;
  for (let i = 0; i < boucle; i++) {
    doux += (r() * 2 - 1 - doux) * (0.15 + 0.85 * c.brillance);
    d[i] = doux;
  }
  // sans composante continue : elle ne s'éteindrait jamais et mangerait la saturation
  const moyenne = d.subarray(0, boucle).reduce((x, y) => x + y, 0) / boucle;
  for (let i = 0; i < boucle; i++) d[i]! -= moyenne;
  // perte par tour, pour que le son ait baissé de 60 dB au bout de `tenue`
  const perte = 10 ** (-3 / (f * c.tenue));
  for (let i = boucle; i < n; i++) {
    const a = d[i - boucle]!;
    const b = i - boucle > 0 ? d[i - boucle - 1]! : 0;
    d[i] = perte * (0.5 * a + 0.5 * b);
  }
  return { son, vitesse: f / (ctx.sampleRate / (boucle + 0.5)) };
}
