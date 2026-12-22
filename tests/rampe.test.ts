/* Sauts sur les rampes verticales de tous les niveaux : vers le haut de la rampe, le saut monte ; vers le bas,
   il écarte de la paroi ; au-dessus du bord, on retombe dedans ou, avec la flèche, on sort sur le plat. */
import { describe, expect, it } from 'vitest';
import { bordVise } from '../src/jeu/coping';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { niveauHangar } from '../src/jeu/niveaux/hangar';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { PHYSIQUE } from '../src/jeu/reglages';

const DT = 1 / 120;
const MUR_DROIT = 11;

/** Lâche un saut à `reste` sous le bord de la rampe, en roulant vers ce bord. */
function lache(p: Partie, trace: number, cote: 1 | -1, reste: number, vitesse: number, charge = 0.05) {
  const t = p.niveau.traces[trace]!;
  const bord = t.points[cote === 1 ? t.points.length - 1 : 0]!;
  let i = cote === 1 ? t.points.length - 1 : 0;
  while (t.points[i]!.y < bord.y + reste) i -= cote;
  const c = p.skateur.corps;
  Object.assign(c, t.points[i]!);
  c.sol = { trace, s: t.cumul[i]!, vitesse: cote * vitesse };
  p.skateur.charge = charge;
  return bord;
}

/** Joue jusqu'à la réception ; renvoie la hauteur au-dessus du bord, l'écart le plus grand vers la rampe. */
function vol(p: Partie, bord: { x: number; y: number }, cote: 1 | -1, e: Partial<EntreeJeu> = {}) {
  let haut = 0;
  let recul = 0;
  let duree = 0;
  let saute = 0;
  let envol = false;
  let avant = p.skateur.corps.x;
  const depart = avant;
  do {
    majPartie(p, { ...entreeVide(), ...e }, DT);
    const c = p.skateur.corps;
    haut = Math.max(haut, bord.y - c.y);
    recul = Math.max(recul, (depart - c.x) * cote);
    saute = Math.max(saute, Math.abs(c.x - avant));
    avant = c.x;
    duree += DT;
    if (!c.sol) envol = true;
  } while (!(envol && p.skateur.corps.sol) && duree < 4);
  return { haut, recul, duree, saute };
}

/** Toutes les rampes de tous les niveaux qui finissent à la verticale (hors murs du bout du monde). */
const RAMPES = NIVEAUX.flatMap((cree, n) => {
  const p = creePartie(cree());
  return p.niveau.traces.flatMap((t) =>
    ([1, -1] as const).flatMap((cote) => {
      const s = cote === 1 ? t.longueur - 1 : 1;
      const c = { ...p.skateur.corps, ...t.points[cote === 1 ? t.points.length - 1 : 0]! };
      c.sol = { trace: t.id, s, vitesse: cote * 100 };
      return bordVise(c, p.terrain) ? [{ nom: p.niveau.nom, n, trace: t.id, cote }] : [];
    }),
  );
});

describe('saut vers le haut d’une rampe verticale', () => {
  it('le jeu en a dans presque tous les niveaux', () => {
    expect(RAMPES.length).toBeGreaterThan(18);
  });

  it.each(RAMPES)(
    '$nom, rampe $trace ($cote) : on monte, le temps d’un grab, et l’on retombe dedans',
    (r) => {
      for (const reste of [2, 30, 60])
        for (const vitesse of [150, 420, 700]) {
          const p = creePartie(NIVEAUX[r.n]!());
          const bord = lache(p, r.trace, r.cote, reste, vitesse);
          const { haut, recul, duree, saute } = vol(p, bord, r.cote);
          const cas = `reste ${reste}, vitesse ${vitesse}`;
          expect(haut, cas).toBeGreaterThan(65);
          expect(recul, cas).toBeLessThan(1);
          expect(saute, cas).toBeLessThan(8);
          // lancé à fond, on peut monter jusque sur une passerelle au-dessus de la rampe
          if (vitesse < 700) expect(duree, cas).toBeGreaterThan(0.75);
          if (vitesse < 700) expect(p.skateur.corps.sol?.trace, cas).toBe(r.trace);
          expect(p.skateur.chute, cas).toBeLessThanOrEqual(0);
        }
    },
  );

  it('avec la flèche du côté du plateau, on se pose sur le plat', () => {
    for (const reste of [2, 60, 120]) {
      const p = creePartie(niveauHangar());
      const bord = lache(p, MUR_DROIT, 1, reste, 500);
      vol(p, bord, 1, { dirX: 1 });
      expect(p.skateur.corps.sol?.trace).not.toBe(MUR_DROIT);
      expect(p.skateur.corps.y).toBeLessThan(bord.y + 1);
      expect(p.skateur.corps.x).toBeGreaterThan(bord.x);
    }
  });

  it('vers le bas de la rampe, le saut écarte toujours de la paroi', () => {
    const p = creePartie(niveauHangar());
    const bord = lache(p, MUR_DROIT, 1, 200, 400);
    const { haut, recul } = vol(p, bord, 1);
    expect(haut).toBe(0);
    expect(recul).toBeGreaterThan(10);
  });

  it('un saut tenu jusqu’au bord part aussi, comme un saut lâché juste avant', () => {
    const p = creePartie(niveauHangar());
    const bord = lache(p, MUR_DROIT, 1, 2, 300, 0.1);
    const tenu = { appui: false, tenu: true, relache: false };
    const { haut } = vol(p, bord, 1, { saut: tenu });
    expect(haut).toBeGreaterThan(PHYSIQUE.sautBordMin ** 2 / (2 * PHYSIQUE.gravite) - 10);
  });
});
