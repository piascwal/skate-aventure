import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DUREE_VOLET, animsDuClip, dureeClip, imageClip, positionA } from '../src/jeu/histoire/clip';
import { CLIPS_POUR_TESTS, clipAvant } from '../src/jeu/histoire/clips';

const fiche = 'public/sprites/animations/mat/animations.json';

describe('films entre les niveaux', () => {
  it('un film se joue plan après plan puis s’arrête', () => {
    const c = clipAvant(2, 'LA VILLE', 'S');
    const d = dureeClip(c);
    expect(d).toBeGreaterThan(5);
    expect(d).toBeLessThan(9);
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
    const c = clipAvant(1, 'LE PORT', null);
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

  it.skipIf(!existsSync(fiche))('la banque a toutes les animations des films', () => {
    const f = JSON.parse(readFileSync(fiche, 'utf8')) as {
      sheets: Record<string, { animations: { name: string }[] }>;
    };
    const presentes = new Set(Object.values(f.sheets).flatMap((s) => s.animations.map((a) => a.name)));
    const demandees = CLIPS_POUR_TESTS().flatMap(animsDuClip);
    expect(demandees.filter((n) => !presentes.has(n))).toEqual([]);
  });
});
