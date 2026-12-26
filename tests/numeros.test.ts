import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ATTENTE,
  CHOISI,
  DE_COTE,
  EN_BALADE,
  FILMEUR,
  demonstration,
  imageDuPassage,
  instantDe,
} from '../src/jeu/numeros';
import { STATS, STAT_MAX } from '../src/jeu/progression';

const sommet = (niveau: number) => {
  const n = demonstration('pop', niveau);
  return Math.max(...Array.from({ length: 100 }, (_, i) => instantDe(n, i / 100).hauteur));
};

describe('numéros des personnages dans les menus', () => {
  it('le choisi saute, retombe, puis fête et roule sans jamais refaire son saut', () => {
    expect(instantDe(CHOISI, 0.4).hauteur).toBeGreaterThan(20);
    for (let t = 1; t < 30; t += 0.1) expect(instantDe(CHOISI, t).hauteur).toBe(0);
    expect(instantDe(CHOISI, 20).rang).toBeGreaterThanOrEqual(CHOISI.reprise);
  });

  it('un saut étale son animation, le reste tourne en boucle', () => {
    expect(imageDuPassage(instantDe(CHOISI, 0.17), 4, 12)).toBe(0);
    expect(imageDuPassage(instantDe(CHOISI, 0.77), 4, 12)).toBe(3);
    expect(imageDuPassage(instantDe(EN_BALADE, 0.6), 2, 4)).toBe(0);
  });

  it('plus de pop saute plus haut', () => {
    for (let n = 2; n <= STAT_MAX; n++) expect(sommet(n)).toBeGreaterThan(sommet(n - 1));
  });

  it('chaque animation existe pour les deux personnages', () => {
    const numeros = [
      ATTENTE,
      CHOISI,
      DE_COTE,
      EN_BALADE,
      FILMEUR,
      ...STATS.map((s) => demonstration(s.id, 3)),
    ];
    for (const perso of ['mat', 'mar-1']) {
      const fiche = JSON.parse(
        readFileSync(`public/sprites/animations/${perso}/animations.json`, 'utf8'),
      ) as { sheets: Record<string, { animations: { name: string }[] }> };
      const noms = new Set(Object.values(fiche.sheets).flatMap((s) => s.animations.map((a) => a.name)));
      for (const n of numeros) for (const p of n.passages) expect(noms).toContain(p.anim);
    }
  });
});
