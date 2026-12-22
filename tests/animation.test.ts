import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { poseAttente } from '../src/jeu/attente';
import { type Perso, animsDe } from '../src/jeu/histoire/scenario';
import { NOMS_ANIMS, animsDuPerso } from '../src/jeu/noms-anims';
import { PERSOS } from '../src/jeu/persos';
import { Lecteur } from '../src/rendu/lecteur';

const fiche = (perso: string) => `public/sprites/animations/${perso}/animations.json`;

function animsPresentes(perso: string): Set<string> {
  const f = JSON.parse(readFileSync(fiche(perso), 'utf8')) as {
    sheets: Record<string, { animations: { name: string }[] }>;
  };
  return new Set(Object.values(f.sheets).flatMap((s) => s.animations.map((a) => a.name)));
}

describe('animations', () => {
  it('à l’arrêt, le skateur finit par descendre de sa planche puis s’endormir', () => {
    expect(poseAttente(1, 'jour', false).horsPlanche).toBe(false);
    expect(poseAttente(10, 'jour', false).horsPlanche).toBe(true);
    expect(poseAttente(500, 'jour', false).anim).toBe('p8_dort');
    expect(poseAttente(9, 'jour', true).anim).toBe('p8_essouffle');
  });

  it('le lecteur boucle ou s’arrête sur la dernière image', () => {
    const l = new Lecteur();
    const pose = { anim: 'a', cle: 'a', boucle: false, horsPlanche: false, images: [1, 2, 3] };
    l.avance(pose, 0);
    l.avance(pose, 0.45);
    expect(l.image(pose, { frames: 4, fps: 10 })).toBe(3);
    expect(l.image({ ...pose, boucle: true }, { frames: 4, fps: 10 })).toBe(2);
  });

  it.skipIf(!existsSync(fiche('mat')))('la banque fournit toutes les animations demandées', () => {
    const presentes = animsPresentes('mat');
    expect(NOMS_ANIMS.filter((n) => !presentes.has(n))).toEqual([]);
  });

  it.skipIf(!existsSync(fiche('mar-1')))(
    'chaque skateur a une image pour tout ce que le jeu lui demande',
    () => {
      for (const p of PERSOS) {
        const presentes = animsPresentes(p.id);
        const manque = animsDuPerso(p.style).filter((n) => !presentes.has(p.replis[n]?.anim ?? n));
        expect(manque, p.nom).toEqual([]);
      }
    },
  );

  it.skipIf(!existsSync(fiche('roro')))('chaque personnage de l’histoire a ses animations', () => {
    for (const perso of ['mat', 'clem', 'roro'] as Perso[]) {
      const presentes = animsPresentes(perso);
      expect(
        animsDe(perso).filter((n) => !presentes.has(n)),
        perso,
      ).toEqual([]);
    }
  });
});
