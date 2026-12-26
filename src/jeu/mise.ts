/* Skate coins en jeu : ceux ramassés pendant un combo sont misés. Combo posé, ils sont encaissés ; à la chute, ils
   s'échappent, puis retrouvent leur place dans le niveau. Ceux déjà encaissés ne se perdent jamais. */
import { type Jeton, eparpille } from './objets';
import { type Partie } from './partie';
import { JEU } from './reglages';

/** Un skate coin de plus : misé si un combo est en cours, sinon encaissé. Dans un contest, il chauffe le public. */
export function gagneJeton(p: Partie, jeton: Jeton): void {
  jeton.pris = true;
  if (p.skateur.tricks.combo.elements.length) p.mise.push(jeton);
  else p.jetons++;
  p.sons.push('jeton');
  if (p.contest) p.ferveur = Math.min(1, p.ferveur + JEU.ferveurJeton);
}

/** Le combo est posé : les skate coins en jeu sont gagnés. */
export function encaisseMise(p: Partie): void {
  if (!p.mise.length) return;
  p.jetons += p.mise.length;
  p.mise = [];
  p.sons.push('encaisse');
}

/** Le combo est perdu : les skate coins en jeu s'échappent du skateur. */
export function perdMise(p: Partie, x: number, y: number): void {
  if (!p.mise.length) return;
  p.objets.perdus.push(...eparpille(x, y, p.mise));
  p.mise = [];
  if (!p.sons.includes('perte')) p.sons.push('perte');
}
