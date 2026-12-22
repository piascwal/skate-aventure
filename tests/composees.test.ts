import { describe, expect, it } from 'vitest';
import { MOUVEMENTS, PLANCHE_DE_BASE, mouvementDe, numeroMouvement } from '../src/jeu/planches';
import { comboVide } from '../src/jeu/tricks/combo';
import { POSES_CORPS } from '../src/jeu/tricks/composees';
import { figureCourte, figureTenue } from '../src/jeu/tricks/speciaux';
import { COTE, pixelsPlanche, rotationDe } from '../src/rendu/planche-pixels';

const hasard = (v: number) => ({ tire: () => v, dernier: null });

describe('figures composées', () => {
  it('le premier flip du saut garde son image, les suivants sont composés', () => {
    const premier = figureCourte(hasard(0), 'haut', comboVide(), false);
    expect(premier.mouvement).toBeUndefined();
    const suivant = figureCourte(hasard(0), 'haut', comboVide(), true);
    expect(suivant.mouvement).toBe('impossible');
    expect(suivant.nom).toMatch(/^[A-Z ]+ IMPOSSIBLE$/);
    expect(POSES_CORPS.map((p) => p.anim)).toContain(suivant.anim);
    expect(suivant.points).toBeGreaterThan(premier.points);
  });

  it('jamais deux fois la même pose de suite', () => {
    const combo = comboVide();
    combo.elements.push({ id: `${POSES_CORPS[0]!.id}-kickflip`, nom: '', points: 0 });
    expect(figureCourte(hasard(0), 'haut', combo, true).id.startsWith(POSES_CORPS[0]!.id)).toBe(false);
  });

  it('en feu : tapé, toujours un flip ; tenu, une figure spéciale au lieu du grab', () => {
    expect(figureCourte(hasard(0), 'haut', comboVide(), true).famille).toBe('flip');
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
    expect(profil).toHaveLength(COTE * COTE);
    expect(compte(dessous, PLANCHE_DE_BASE.dominante)).toBeGreaterThan(
      2 * compte(profil, PLANCHE_DE_BASE.dominante),
    );
  });

  it('a un contour noir et ne touche jamais le bord de la grille', () => {
    for (const m of MOUVEMENTS)
      for (let t = 0; t < 1; t += 0.125) {
        const g = pixelsPlanche(PLANCHE_DE_BASE, rotationDe(m, t));
        expect(compte(g, '#111114')).toBeGreaterThan(0);
        for (let i = 0; i < COTE; i++) {
          expect(g[i]).toBeNull();
          expect(g[(COTE - 1) * COTE + i]).toBeNull();
        }
      }
  });
});
