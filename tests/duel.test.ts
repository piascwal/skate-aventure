import { describe, expect, it } from 'vitest';
import { MARGE_CHRONO, REPOS_DEPASSEMENT, avancee, bornesDe, creeDuel, suitDuel } from '../src/jeu/duel';
import { niveauxDuMode } from '../src/jeu/modes';
import { NIVEAUX } from '../src/jeu/niveaux';
import { creePartie } from '../src/jeu/partie';

const joueurs = (...mesures: number[]) => mesures.map((mesure, id) => ({ id, mesure }));

describe('qui est devant', () => {
  it('au départ, range sans annoncer de dépassement, à égalité dans l’ordre du salon', () => {
    const d = creeDuel();
    suitDuel(d, joueurs(0, 0, 40), 0, 0);
    expect(d).toEqual({ ordre: [2, 0, 1], dernier: null });
  });

  it('annonce qui passe devant qui, une seule fois', () => {
    const d = creeDuel();
    suitDuel(d, joueurs(100, 50), 0, 0);
    suitDuel(d, joueurs(100, 300), 0, 2);
    expect(d).toEqual({ ordre: [1, 0], dernier: { id: 1, passe: 0, quand: 2 } });
    suitDuel(d, joueurs(100, 400), 0, 9);
    expect(d.dernier?.quand).toBe(2);
  });

  it('côte à côte en chrono, l’ordre ne clignote pas', () => {
    const d = creeDuel();
    suitDuel(d, joueurs(0, 0), MARGE_CHRONO, 0);
    for (let t = 0; t < 60; t++) suitDuel(d, joueurs(t * 9, t * 9 + (t % 2 ? 60 : -60)), MARGE_CHRONO, t);
    expect(d).toEqual({ ordre: [0, 1], dernier: null });
    suitDuel(d, joueurs(600, 600 + MARGE_CHRONO + 1), MARGE_CHRONO, 60);
    expect(d.ordre).toEqual([1, 0]);
  });

  it('deux dépassements ne s’enchaînent pas sans pause', () => {
    const d = creeDuel();
    suitDuel(d, joueurs(10, 0), 0, 0);
    suitDuel(d, joueurs(10, 20), 0, 1);
    suitDuel(d, joueurs(30, 20), 0, 1.1);
    expect(d.ordre).toEqual([1, 0]);
    suitDuel(d, joueurs(30, 20), 0, 1 + REPOS_DEPASSEMENT);
    expect(d.ordre).toEqual([0, 1]);
  });

  it('un joueur qui part puis revient ne fait pas de faux dépassement', () => {
    const d = creeDuel();
    suitDuel(d, joueurs(10, 90, 50), 0, 0);
    suitDuel(d, joueurs(10), 0, 2);
    suitDuel(d, joueurs(10, 90, 50), 0, 4);
    expect(d).toEqual({ ordre: [1, 2, 0], dernier: null });
  });
});

describe('barre de course', () => {
  it('va du départ à l’arrivée de chaque niveau de chrono', () => {
    for (const { numero } of niveauxDuMode('chrono')) {
      const p = creePartie(NIVEAUX[numero - 1]!());
      const b = bornesDe(p);
      expect(b.arrivee).toBeGreaterThan(b.depart + 1000);
      expect(avancee(p.skateur.corps.x, b)).toBeCloseTo(0, 2);
      expect(avancee(b.arrivee + 500, b)).toBe(1);
    }
  });
});
