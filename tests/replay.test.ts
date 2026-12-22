/* Replay du meilleur combo en 3D : rythme, profondeur, caméra, adaptation au téléphone. */
import { describe, expect, it } from 'vitest';
import { creeTrace } from '../src/jeu/geometrie/trace';
import { type ImageRalenti } from '../src/jeu/ralenti';
import { LectureRalenti } from '../src/jeu/ralenti-lecture';
import { CameraReplay, raideur } from '../src/jeu/replay/camera';
import { Fluidite } from '../src/jeu/replay/fluidite';
import { lisse } from '../src/jeu/replay/lissage';
import { profondeurSur, profondeurs } from '../src/jeu/replay/profondeur';
import { SUPER_RALENTI, grandsSauts, rythme } from '../src/jeu/replay/rythme';

const DT = 1 / 60;
const image = (i: number, plus: Partial<ImageRalenti> = {}): ImageRalenti => ({
  x: i * 6,
  y: 0,
  angle: 0,
  sens: 1,
  anim: 'p8_sk_roule',
  image: 0,
  horsPlanche: false,
  planche: 0,
  progres: 0,
  camX: 0,
  camY: 0,
  sol: 0,
  dt: DT,
  piste: { trace: 0, s: i * 6 },
  ...plus,
});

/** Une seconde au sol, un saut de `vol` images avec une figure, une seconde au sol. */
function combo(vol: number): ImageRalenti[] {
  return Array.from({ length: 120 + vol }, (_, i) => {
    const enLAir = i >= 60 && i < 60 + vol;
    const im = image(i, i === 65 ? { figure: 'KICKFLIP' } : {});
    if (enLAir) delete im.piste;
    return im;
  });
}

describe('super ralenti', () => {
  it('étire le sommet des grands sauts, et rien d’autre', () => {
    const images = combo(60);
    const grands = grandsSauts(images);
    expect(grands).toHaveLength(1);
    const r = rythme(images, grands);
    expect(r[0]).toBe(1);
    expect(r[60]).toBe(1);
    expect(r[90]).toBeCloseTo(SUPER_RALENTI);
    expect(r[125]).toBe(1);
  });

  it('laisse les petits sauts à la vitesse choisie', () => {
    expect(grandsSauts(combo(20))).toEqual([]);
  });

  it('ralentit la lecture', () => {
    const images = combo(60);
    const temps = (l: LectureRalenti) => {
      l.vitesse = 1;
      let t = 0;
      while (!l.enPause) l.avance((t += DT) && DT);
      return t;
    };
    const normal = temps(new LectureRalenti(images));
    expect(temps(new LectureRalenti(images, rythme(images, grandsSauts(images))))).toBeGreaterThan(
      normal + 0.5,
    );
  });
});

describe('profondeur', () => {
  // un plat, une boucle (points 1 à 3), un plat
  const t = creeTrace(
    0,
    'sol',
    [0, 400, 500, 600, 1000].map((x) => ({ x, y: 0 })),
    [[1, 3]],
  );

  it('l’entrée du looping passe devant sa sortie, sans à-coup', () => {
    expect(profondeurSur(t, 0)).toBe(0);
    expect(profondeurSur(t, 400)).toBeGreaterThan(20);
    expect(profondeurSur(t, 600)).toBeCloseTo(0);
    for (let s = 0; s < 1000; s += 5)
      expect(Math.abs(profondeurSur(t, s + 5) - profondeurSur(t, s))).toBeLessThan(1.5);
  });

  it('jamais derrière le plan de la piste', () => {
    const z = profondeurs(
      Array.from({ length: 200 }, (_, i) => image(i)),
      [t],
    );
    expect(Math.min(...z)).toBeGreaterThanOrEqual(-1e-9);
  });
});

describe('caméra', () => {
  const filme = (images: ImageRalenti[]) => {
    const c = new CameraReplay(images, grandsSauts(images), () => false);
    return images.map((_, i) => c.maj(i, DT * 2, false));
  };

  it('part du cadrage du jeu et vise toujours le skateur', () => {
    const images = combo(60);
    const vues = filme(images);
    expect(Math.abs(vues[0]!.tour)).toBeLessThan(5);
    expect(vues[0]!.dist).toBeGreaterThan(590);
    vues.forEach((v, i) => expect(Math.abs(v.x - images[i]!.x)).toBeLessThan(25));
  });

  it('tourne autour de lui pendant un grand saut', () => {
    const tours = filme(combo(60))
      .slice(60, 120)
      .map((v) => v.tour);
    expect(Math.max(...tours) - Math.min(...tours)).toBeGreaterThan(40);
  });

  it('se remet presque de face sur une paroi et au plafond', () => {
    expect(raideur(0)).toBe(0);
    expect(raideur(-Math.PI / 2)).toBe(1);
    expect(raideur(Math.PI * 2)).toBeCloseTo(0);
    const images = Array.from({ length: 200 }, (_, i) =>
      image(i, { angle: i > 60 ? -Math.PI : 0, ...(i % 40 === 0 ? { figure: 'LOOPING' } : {}) }),
    );
    for (const v of filme(images).slice(100)) {
      expect(Math.abs(v.tour)).toBeLessThanOrEqual(16);
      expect(v.haut).toBeLessThanOrEqual(3);
    }
  });
});

describe('lissage', () => {
  it('garde une droite et adoucit un saut', () => {
    const images = Array.from({ length: 60 }, () => ({ dt: DT }));
    const droite = lisse(
      images.map((_, i) => i),
      images,
      0.1,
    );
    expect(droite[30]).toBeCloseTo(30);
    const marche = lisse(
      images.map((_, i) => (i < 30 ? 0 : 10)),
      images,
      0.1,
    );
    expect(marche[30]).toBeGreaterThan(3);
    expect(marche[30]).toBeLessThan(7);
  });
});

describe('adaptation au téléphone', () => {
  const images = (f: Fluidite, n: number, ms: number) => {
    for (let i = 0; i < n; i++) f.mesure(ms);
    return f.qualite;
  };

  it('allège, puis revient à la 2D si ça rame encore', () => {
    const f = new Fluidite();
    expect(images(f, 200, 17)).toBe('pleine');
    expect(images(f, 60, 60)).toBe('legere');
    expect(images(f, 200, 50)).toBe('legere');
    expect(images(f, 80, 110)).toBe('abandon');
  });

  it('ignore une interruption', () => {
    const f = new Fluidite();
    images(f, 30, 17);
    f.mesure(5000);
    expect(images(f, 100, 17)).toBe('pleine');
  });
});
