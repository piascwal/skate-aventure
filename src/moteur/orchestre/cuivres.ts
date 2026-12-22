/* Trompette et trombone : deux ondes en dents de scie presque accordées, un filtre qui s'ouvre à l'attaque, et un
   vibrato quand la note est tenue. Écrit directement dans la piste, échantillon par échantillon. */
import { hertz } from './cordes';

const DESACCORD = [2 ** (-5 / 1200), 2 ** (6 / 1200)] as const;
const RELACHE = 0.09;

/** Dent de scie adoucie à la cassure (sans cela, les notes aiguës grésillent). */
function scie(phase: number, pas: number): number {
  let y = 2 * phase - 1;
  if (phase < pas) {
    const u = phase / pas;
    y -= u + u - u * u - 1;
  } else if (phase > 1 - pas) {
    const u = (phase - 1) / pas;
    y -= u * u + u + u + 1;
  }
  return y;
}

/** Volume au cours de la note : attaque franche, léger creux, fin douce. */
function enveloppe(t: number, duree: number): number {
  const attaque = Math.min(1, t / 0.022);
  const corps = 0.78 + 0.22 * Math.exp(-Math.max(0, t - 0.05) / 0.08);
  return attaque * corps * (t > duree ? Math.exp(-(t - duree) / 0.022) : 1);
}

export interface NoteCuivre {
  t: number;
  duree: number;
  note: number;
  force: number;
  volume: number;
}

export function souffle(piste: Float32Array, frequence: number, n: NoteCuivre): void {
  const f = hertz(n.note);
  const debut = Math.round(n.t * frequence);
  const total = Math.min(piste.length - debut, Math.ceil((n.duree + RELACHE) * frequence));
  const phases = [0.1, 0.6];
  // filtre passe-bas résonant (variables d'état)
  let bas = 0;
  let bande = 0;
  for (let i = 0; i < total; i++) {
    const t = i / frequence;
    const vibre = n.duree > 0.4 ? Math.min(1, Math.max(0, (t - 0.22) / 0.2)) * 0.009 : 0;
    const hauteur = f * (1 - 0.025 * Math.exp(-t / 0.015)) * (1 + vibre * Math.sin(2 * Math.PI * 5.6 * t));
    let x = 0;
    for (let k = 0; k < 2; k++) {
      const pas = (hauteur * DESACCORD[k]!) / frequence;
      phases[k] = (phases[k]! + pas) % 1;
      x += scie(phases[k]!, pas);
    }
    const ouverture = 3.4 + 4 * n.force * Math.min(1, t / 0.045) * Math.exp(-Math.max(0, t - 0.05) / 0.12);
    const g = 2 * Math.sin((Math.PI * Math.min(7000, f * ouverture)) / frequence);
    bas += g * bande;
    bande += g * (x - bas - 0.85 * bande);
    piste[debut + i]! += bas * enveloppe(t, n.duree) * n.volume;
  }
}
