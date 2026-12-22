import { describe, expect, it } from 'vitest';
import {
  COUT_CHUTE,
  classementDe,
  creeContest,
  finDeRun,
  noteCombo,
  noteDe,
  placeDe,
  suitHauteur,
} from '../src/jeu/contest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { niveauContest } from '../src/jeu/niveaux/contest-fise';
import { type Partie, bilan, creePartie, majPartie } from '../src/jeu/partie';
import { PHYSIQUE } from '../src/jeu/reglages';

const DT = 1 / 120;
const GAUCHE = 0;
const DROITE = 1;
const joue = (p: Partie, secondes: number, commande: (p: Partie) => Partial<EntreeJeu> = () => ({})) => {
  for (let t = 0; t < secondes; t += DT) majPartie(p, { ...entreeVide(), ...commande(p) }, DT);
};
const pose = (p: Partie, trace: number, part: number, vitesse: number) => {
  p.skateur.corps.sol = { trace, s: p.niveau.traces[trace]!.longueur * part, vitesse };
};
const sensDuRoulis = (p: Partie) => Math.sign(p.skateur.corps.sol?.vitesse ?? 0) as -1 | 0 | 1;

describe('jury', () => {
  const regles = niveauContest(8).contest!;
  const { objectifs, rivaux } = regles;

  it('ne rien faire vaut zéro, tout réussir vaut cent', () => {
    const c = creeContest(regles);
    expect(noteDe(c).total).toBe(0);
    const ids = Array.from({ length: objectifs.variete }, (_, i) => `figure-${i}`);
    noteCombo(c, ids, objectifs.combo);
    c.hauteur = objectifs.hauteur;
    expect(noteDe(c).total).toBe(100);
  });

  it('répéter la même figure n’ajoute pas de variété, une chute coûte des points', () => {
    const c = creeContest(regles);
    noteCombo(c, Array(8).fill('kickflip') as string[], 1000);
    const avant = noteDe(c);
    expect(avant.variete).toBeLessThan(5);
    c.chutes = 1;
    expect(noteDe(c).total).toBe(avant.total - COUT_CHUTE);
  });

  it('un saut raté ne compte pas pour la hauteur', () => {
    const c = creeContest(regles);
    suitHauteur(c, -300, true, false);
    suitHauteur(c, -140, false, true);
    expect(c.hauteur).toBe(0);
    suitHauteur(c, -300, true, false);
    suitHauteur(c, -140, false, false);
    expect(c.hauteur).toBe(160);
  });

  it('classement : premier au-dessus de tous les rivaux, dernier sans note', () => {
    expect(placeDe(100, rivaux)).toBe(1);
    expect(placeDe(0, rivaux)).toBe(rivaux.length + 1);
    const lignes = classementDe(rivaux[1]!.note, rivaux);
    expect(lignes[1]).toMatchObject({ joueur: true });
    expect(lignes.map((l) => l.note)).toEqual(lignes.map((l) => l.note).sort((a, b) => b - a));
    expect(finDeRun(creeContest(regles), 0)).toBe(true);
  });
});

describe('runs du contest', () => {
  it('deux runs de 45 secondes, le second repart du plateau à zéro, la meilleure note reste', () => {
    const p = creePartie(niveauContest(8));
    joue(p, 5);
    noteCombo(p.contest!, ['a', 'b', 'c'], 4000);
    p.score = 4000;
    joue(p, 40.1);
    expect(p.contest!.notes).toHaveLength(1);
    expect(p.arrivee).toBeNull();
    const note = p.contest!.notes[0]!.total;
    expect(note).toBeGreaterThan(0);
    joue(p, 5);
    expect(p.contest!.run).toBe(1);
    expect(p.score).toBe(0);
    expect(p.temps).toBeLessThan(1);
    joue(p, 45);
    expect(p.contest!.notes).toHaveLength(2);
    expect(p.arrivee).not.toBeNull();
    expect(bilan(p)).toMatchObject({ total: note, score: 4000, etoiles: 0, temps: 0 });
  });
});

describe('mini-rampe', () => {
  /** Hauteurs des sauts successifs au-dessus du coping du côté du plateau. */
  const hauteurs = (pompe: boolean) => {
    const p = creePartie(niveauContest(8));
    pose(p, GAUCHE, 0.5, -400);
    const liste: number[] = [];
    let haut = 0;
    joue(p, 20, () => {
      const c = p.skateur.corps;
      if (!c.sol) haut = Math.max(haut, -c.y);
      else if (haut) {
        liste.push(haut);
        haut = 0;
      }
      const t = p.niveau.traces[GAUCHE]!;
      const descend = c.sol && (c.sol.vitesse > 0 ? c.sol.s < 200 : t.longueur - c.sol.s < 200);
      return { dirX: sensDuRoulis(p), dirY: pompe && descend ? 1 : 0 };
    });
    return liste;
  };

  it('pomper (bas en descendant) fait monter plus haut, sans dépasser le plafond', () => {
    const avec = Math.max(...hauteurs(true));
    expect(avec).toBeGreaterThan(Math.max(...hauteurs(false)) + 40);
    expect(avec).toBeLessThan(140 + PHYSIQUE.vitesseCopingMax ** 2 / (2 * PHYSIQUE.gravite) + 5);
  });

  it('un saut près du bord part tout droit et retombe dans la même courbe', () => {
    const p = creePartie(niveauContest(8));
    pose(p, GAUCHE, 0.95, 400);
    p.skateur.charge = 0.2;
    joue(p, DT);
    expect(p.skateur.corps.sol).toBeNull();
    expect(p.skateur.corps.vx).toBe(0);
    joue(p, 2);
    expect(p.skateur.corps.sol?.trace).toBe(GAUCHE);
    expect(p.skateur.chute).toBeLessThanOrEqual(0);
  });

  it.each([
    [GAUCHE, DROITE, 1],
    [DROITE, GAUCHE, -1],
  ] as const)('spine : de la rampe %i à la rampe %i en tenant l’avant, à toute vitesse', (de, vers, sens) => {
    for (const vitesse of [480, 600, 900]) {
      const p = creePartie(niveauContest(8));
      pose(p, de, 0.5, sens * vitesse);
      let vol = false;
      let arrive: number | null = null;
      joue(p, 3, () => {
        const c = p.skateur.corps;
        if (!c.sol) vol = true;
        else if (vol && arrive === null) {
          arrive = c.sol.trace;
          expect(Math.abs(c.sol.vitesse)).toBeGreaterThan(200);
          expect(p.comboAffiche?.elements.map((e) => e.nom)).toContain('SPINE TRANSFER');
        }
        return { dirX: vol ? sens : 0 };
      });
      expect(arrive, `vitesse ${vitesse}`).toBe(vers);
    }
  });

  it('sans vitesse sur une paroi, on redescend', () => {
    const p = creePartie(niveauContest(8));
    pose(p, GAUCHE, 0.97, 0);
    joue(p, 0.6);
    expect(p.skateur.corps.y).toBeGreaterThan(-60);
  });

  it('on ne sort jamais de la scène, même en tenant toujours la même direction', () => {
    for (const dirX of [-1, 1] as const) {
      const p = creePartie(niveauContest(8));
      joue(p, 40, () => {
        const c = p.skateur.corps;
        expect(c.x).toBeGreaterThanOrEqual(p.niveau.xMin - 1);
        expect(c.x).toBeLessThanOrEqual(p.niveau.xMax + 1);
        return { dirX };
      });
      expect(p.skateur.corps.y).toBeLessThan(10);
    }
  });
});
