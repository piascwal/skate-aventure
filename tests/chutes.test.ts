import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;

/** Joueur au hasard (graine fixe) : tient la droite, saute, tape ou tient Trick, se baisse parfois. */
function joueAuHasard(graine: number): string[] {
  let g = graine;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const p = creePartie(NIVEAUX[0]!());
  const sauts: string[] = [];
  let saut = 0;
  let trick = 0;
  let avant = { saut: false, trick: false };
  for (let t = 0; t < 200 && p.arrivee === null; t += DT) {
    if (saut <= 0 && r() < 0.004) saut = 0.1 + r() * 0.4;
    if (trick <= 0 && r() < 0.006) trick = r() < 0.5 ? 0.05 : 0.5;
    const tenu = { saut: saut > 0, trick: trick > 0 };
    const e: EntreeJeu = {
      ...entreeVide(),
      dirX: 1,
      dirY: r() < 0.002 ? 1 : 0,
      saut: { tenu: tenu.saut, appui: tenu.saut && !avant.saut, relache: !tenu.saut && avant.saut },
      trick: { tenu: tenu.trick, appui: tenu.trick && !avant.trick, relache: !tenu.trick && avant.trick },
    };
    avant = tenu;
    saut -= DT;
    trick -= DT;
    const x = p.skateur.corps.x;
    majPartie(p, e, DT);
    // un bond de plus de 300 u en une image : chute hors du niveau (on repart d'une balise) ou téléportation
    if (Math.abs(p.skateur.corps.x - x) > 300) sauts.push(`t = ${t.toFixed(1)} s, x = ${Math.round(x)}`);
  }
  return sauts;
}

describe('niveau 1 joué au hasard', () => {
  [7, 1234, 99991].forEach((graine) => {
    it(`graine ${graine} : jamais de chute à travers le sol ni de téléportation`, { timeout: 60000 }, () => {
      expect(joueAuHasard(graine)).toEqual([]);
    });
  });
});
