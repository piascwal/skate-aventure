import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DUREE_VOLET,
  PRISE_FIXE,
  cameraA,
  dureeClip,
  imageClip,
  planSuivant,
  positionA,
} from '../src/jeu/histoire/clip';
import { CLIPS_POUR_TESTS, clipAvant } from '../src/jeu/histoire/clips';

const fiche = (perso: string) => `public/sprites/animations/${perso}/animations.json`;

function animsDe(perso: string): Set<string> {
  const f = JSON.parse(readFileSync(fiche(perso), 'utf8')) as {
    sheets: Record<string, { animations: { name: string }[] }>;
  };
  return new Set(Object.values(f.sheets).flatMap((s) => s.animations.map((a) => a.name)));
}

describe('films entre les niveaux', () => {
  it('un film se joue plan après plan puis s’arrête', () => {
    const c = clipAvant(2, 'LA VILLE', 'S');
    const d = dureeClip(c);
    expect(d).toBeGreaterThan(8);
    expect(d).toBeLessThan(16);
    expect(imageClip(c, 0)?.plan).toBe(c.plans[0]);
    expect(imageClip(c, c.plans[0]!.duree + 0.5)?.plan).toBe(c.plans[1]);
    expect(imageClip(c, d + 0.01)).toBeNull();
  });

  it('les images clés s’enchaînent, sans saut avant la première ni après la dernière', () => {
    const cles = [
      { t: 1, x: 0, y: 0 },
      { t: 2, x: 100, y: 50, e: 2 },
    ];
    expect(positionA(cles, 0).x).toBe(0);
    expect(positionA(cles, 1.5).x).toBeCloseTo(50);
    expect(positionA(cles, 3)).toMatchObject({ x: 100, y: 50, e: 2 });
  });

  it('le volet couvre l’écran au changement de plan, pas au début ni à la fin', () => {
    const c = clipAvant(1, 'MARSEILLE', null);
    const d1 = c.plans[0]!.duree;
    expect(imageClip(c, 0)!.volet).toBe(0);
    expect(imageClip(c, d1 - 0.001)!.volet).toBeGreaterThan(0.9);
    expect(imageClip(c, d1 + DUREE_VOLET)!.volet).toBe(0);
    expect(imageClip(c, dureeClip(c) - 0.001)!.volet).toBe(0);
  });

  it('un mauvais rang au niveau d’avant donne un film de revanche', () => {
    const textes = (r: 'S' | 'C') =>
      clipAvant(2, 'LA VILLE', r).plans.flatMap((p) => p.mots.map((m) => m.texte));
    expect(textes('C')).toContain('REVANCHE !');
    expect(textes('S')).not.toContain('REVANCHE !');
  });

  it.skipIf(!existsSync(fiche('roro')))('la banque a toutes les animations des films, pour chacun', () => {
    for (const qui of ['joueur', 'clem', 'roro']) {
      const presentes = animsDe(qui === 'joueur' ? 'mat' : qui);
      const demandees = CLIPS_POUR_TESTS().flatMap((c) =>
        c.plans.flatMap((p) => p.pistes.filter((x) => x.qui === qui).map((x) => x.anim)),
      );
      expect(
        demandees.filter((n) => !presentes.has(n)),
        qui,
      ).toEqual([]);
    }
  });

  it('les légendes tiennent à l’écran', () => {
    for (const c of CLIPS_POUR_TESTS())
      for (const p of c.plans)
        for (const m of p.mots) expect(m.texte.length * 6 * m.taille, m.texte).toBeLessThan(320);
  });

  it('un toucher passe au plan suivant', () => {
    const c = clipAvant(1, 'MARSEILLE', null);
    expect(planSuivant(c, 0.1)).toBeCloseTo(c.plans[0]!.duree);
  });
});

describe('caméra des films', () => {
  it('suit son mouvement dans le plan, puis reste au cadrage final', () => {
    const plan = {
      duree: 2,
      fond: { genre: 'uni' as const, couleurs: ['#000', '#111', '#222'] as const },
      pistes: [],
      mots: [],
      camera: { de: { x: -10, y: 0, zoom: 1 }, vers: { x: 10, y: 4, zoom: 2 }, f: 'lineaire' as const },
    };
    expect(cameraA(plan, 0)).toEqual({ x: -10, y: 0, zoom: 1 });
    expect(cameraA(plan, 1).x).toBeCloseTo(0);
    expect(cameraA(plan, 2)).toEqual({ x: 10, y: 4, zoom: 2 });
    expect(cameraA({ duree: 2, fond: plan.fond, pistes: [], mots: [] }, 1)).toEqual(PRISE_FIXE);
  });
});
