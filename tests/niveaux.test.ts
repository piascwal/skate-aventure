import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;

/** Joueur automatique très simple : tient la droite, saute s'il est bloqué. */
function joueSeul(p: Partie, secondes: number, suivi?: (p: Partie) => void): { bloque: number[] } {
  let lent = 0;
  let charge = 0;
  const bloque: number[] = [];
  for (let t = 0; t < secondes && p.arrivee === null; t += DT) {
    const e: EntreeJeu = { ...entreeVide(), dirX: 1 };
    const sol = p.skateur.corps.sol;
    lent = sol && Math.abs(sol.vitesse) < 60 ? lent + DT : 0;
    if (lent > 1.5 && charge === 0) {
      charge = 0.45;
      bloque.push(Math.round(p.skateur.corps.x));
    }
    if (charge > 0) {
      charge -= DT;
      e.saut = { tenu: charge > 0, appui: Math.abs(charge - 0.45 + DT) < DT / 2, relache: false };
    }
    majPartie(p, e, DT);
    suivi?.(p);
  }
  return { bloque };
}

describe('niveaux', () => {
  NIVEAUX.forEach((creer, i) => {
    it(`niveau ${i + 1} : on peut aller au bout en tenant la droite`, () => {
      const p = creePartie(creer());
      const { bloque } = joueSeul(p, 240);
      expect(
        p.arrivee,
        `bloqué vers x = ${bloque.join(', ')} ; fini en x = ${Math.round(p.skateur.corps.x)}`,
      ).not.toBeNull();
    });

    it(`niveau ${i + 1} : chaque lien mène à un tracé existant`, () => {
      const n = creer();
      for (const t of n.traces) for (const l of t.liens) expect(n.traces[l.vers]).toBeDefined();
    });
  });

  it('niveau 1 : la tour de ressorts mène jusqu’aux toits, puis on redescend sur le quai', () => {
    const p = creePartie(NIVEAUX[0]!());
    let surLesToits = false;
    joueSeul(p, 240, (q) => {
      const c = q.skateur.corps;
      if (c.sol && c.y < -1900 && c.x > 10000 && c.x < 12000) surLesToits = true;
    });
    expect(surLesToits).toBe(true);
    expect(p.arrivee).not.toBeNull();
  });
});
