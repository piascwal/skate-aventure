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

  it('niveau 1 : les ressorts au pied des murs mènent jusqu’en haut, puis on redescend sur le quai', () => {
    const n = NIVEAUX[0]!();
    const p = creePartie(n);
    const quai = n.traces[n.depart.trace]!;
    const yQuai = Math.min(...quai.points.filter((q) => q.x > 9600 && q.x < 13000).map((q) => q.y));
    let monte = 0;
    joueSeul(p, 240, (q) => {
      const c = q.skateur.corps;
      if (c.sol && c.x > 9600 && c.x < 13000) monte = Math.max(monte, yQuai - c.y);
    });
    expect(monte).toBeGreaterThan(550);
    expect(p.arrivee).not.toBeNull();
  });
});

describe('ordre des niveaux', () => {
  it('le FISE est toujours la finale (parcours, puis contest), et chaque niveau porte son numéro', () => {
    const niveaux = NIVEAUX.map((creer) => creer());
    expect(niveaux.slice(-2).map((n) => n.nom)).toEqual(['FISE DE MONTPELLIER', 'LE CONTEST']);
    niveaux.forEach((n, i) => expect(n.numero).toBe(i + 1));
  });
});
