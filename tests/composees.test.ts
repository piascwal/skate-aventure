import { describe, expect, it } from 'vitest';
import { MOUVEMENTS, PLANCHE_DE_BASE, mouvementDe, numeroMouvement } from '../src/jeu/planches';
import { TRICKS } from '../src/jeu/reglages';
import { ajoute, comboVide, multiplicateur } from '../src/jeu/tricks/combo';
import { composee, etapeA } from '../src/jeu/tricks/composees';
import { choisitFlip } from '../src/jeu/tricks/catalogue';
import { POSES_CORPS } from '../src/jeu/tricks/poses';
import { dureeFlip, etatTricks } from '../src/jeu/tricks/figures';
import { dureeCourte, figureCourte, figureTenue } from '../src/jeu/tricks/speciaux';
import { melange } from '../src/rendu/pinceau';
import { PIXELS, pixelsPlanche, rotationDe } from '../src/rendu/planche-pixels';

const hasard = (v: number) => ({ tire: () => v, dernier: null });
const saut = (dejaFigure: boolean, reste = 0) => ({ dejaFigure, reste, dureeFlip: TRICKS.dureeFlip });

describe('figures composées', () => {
  it('le premier flip du saut garde son image, les suivants sont composés', () => {
    const premier = figureCourte(hasard(0), 'haut', comboVide(), saut(false));
    expect(premier.etapes).toBeUndefined();
    const suivant = figureCourte(hasard(0), 'haut', comboVide(), saut(true));
    expect(suivant.etapes?.map((e) => e.mouvement)).toEqual(['impossible']);
    expect(suivant.nom).toMatch(/^[A-Z ]+ IMPOSSIBLE$/);
    expect(POSES_CORPS.map((p) => p.anim)).toContain(suivant.anim);
    expect(suivant.points).toBeGreaterThan(premier.points);
  });

  it('jamais deux fois la même pose de suite', () => {
    const combo = comboVide();
    combo.elements.push({ id: `${POSES_CORPS[0]!.id}:kickflip`, nom: '', points: 0 });
    expect(figureCourte(hasard(0), 'haut', combo, saut(true)).id.startsWith(POSES_CORPS[0]!.id)).toBe(false);
  });

  it('un premier flip est parfois inventé', () => {
    expect(figureCourte(hasard(0.99), 'haut', comboVide(), saut(false)).etapes).toBeDefined();
  });

  it('plus il reste de temps en l’air, plus la figure est longue, et elle a toujours le temps de finir', () => {
    const e = etatTricks();
    const nombres = [0.3, 0.7, 1, 1.5].map((reste) => {
      const d = composee(hasard(0), choisitFlip('arriere'), null, reste);
      if (reste > 0.5) expect(dureeCourte(d, dureeFlip(e))).toBeLessThan(reste);
      return d.etapes!.length;
    });
    expect(nombres).toEqual([1, 1, 2, 3]);
    const longue = composee(hasard(0), choisitFlip('arriere'), null, 1.5);
    expect(longue.nom).toBe('VICTORY FIST PUMP SHOCKED DOUBLE HEELFLIP');
  });

  it('les poses s’enchaînent, puis restent sur la dernière', () => {
    const { etapes } = composee(hasard(0), choisitFlip('haut'), null, 1.5);
    expect(etapeA(etapes!, 0).n).toBe(0);
    expect(etapeA(etapes!, 1.5)).toMatchObject({ n: 1, progres: 0.5 });
    expect(etapeA(etapes!, 99)).toMatchObject({ n: 2, progres: 1 });
  });

  it('une figure à trois poses compte pour trois dans le multiplicateur', () => {
    const combo = comboVide();
    ajoute(combo, 'a', 'A', 100, { poids: 3 });
    ajoute(combo, 'b', 'B', 100);
    expect(multiplicateur(combo)).toBe(4);
  });

  it('en feu : tapé, toujours un flip ; tenu, une figure spéciale au lieu du grab', () => {
    expect(figureCourte(hasard(0), 'haut', comboVide(), saut(true)).famille).toBe('flip');
    expect(figureTenue(hasard(0), 5, 'haut', comboVide()).famille).toBe('special');
    expect(figureTenue(hasard(0), 0, 'haut', comboVide()).famille).toBe('grab');
  });

  it('le mouvement passe en nombre et revient', () => {
    for (const m of MOUVEMENTS) expect(mouvementDe(numeroMouvement(m))).toBe(m);
    expect(mouvementDe(0)).toBeNull();
  });
});

describe('planche dessinée en code', () => {
  const compte = (g: (string | null)[], c: string) => g.filter((x) => x === c).length;

  it('de profil elle est fine ; à mi-kickflip on voit tout le dessous, de sa couleur', () => {
    const profil = pixelsPlanche(PLANCHE_DE_BASE, rotationDe('kickflip', 0));
    const dessous = pixelsPlanche(PLANCHE_DE_BASE, rotationDe('kickflip', 0.75));
    expect(profil).toHaveLength(PIXELS * PIXELS);
    // le dessous a des rayons d'un ton plus clair, qui comptent dans sa couleur
    const { dominante } = PLANCHE_DE_BASE;
    const deSaCouleur = (g: (string | null)[]) =>
      compte(g, dominante) + compte(g, melange(dominante, '#ffffff', 0.2));
    expect(deSaCouleur(dessous)).toBeGreaterThan(2 * deSaCouleur(profil));
  });

  it('a un contour noir et ne touche jamais le bord de la grille', () => {
    for (const m of MOUVEMENTS)
      for (let t = 0; t < 1; t += 0.125) {
        const g = pixelsPlanche(PLANCHE_DE_BASE, rotationDe(m, t));
        expect(compte(g, '#111114')).toBeGreaterThan(0);
        for (let i = 0; i < PIXELS; i++) {
          expect(g[i]).toBeNull();
          expect(g[(PIXELS - 1) * PIXELS + i]).toBeNull();
        }
      }
  });
});
