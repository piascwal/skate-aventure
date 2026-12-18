import { describe, expect, it } from 'vitest';
import { TRICKS } from '../src/jeu/reglages';
import { type EntreeTricks, decolle, etatTricks, majAir, majSol, reception } from '../src/jeu/tricks/figures';

const DT = 1 / 120;
const repos: EntreeTricks = { appui: false, tenu: false, relache: false, variante: false, cap: 'neutre' };

function attends(e: ReturnType<typeof etatTricks>, s: number, entree = repos): void {
  for (let t = 0; t < s; t += DT) majAir(e, entree, DT);
}

function flip(e: ReturnType<typeof etatTricks>, cap: EntreeTricks['cap'] = 'neutre'): void {
  majAir(e, { ...repos, appui: true, tenu: true, cap }, DT);
  majAir(e, { ...repos, relache: true, cap }, DT);
}

describe('figures en l’air', () => {
  it('appui court = flip, choisi par la direction tenue', () => {
    const e = etatTricks();
    decolle(e);
    flip(e, 'avant');
    expect(e.figure?.def.nom).toBe('360 FLIP');
  });

  it('appui long = grab, tenu tant que le bouton est tenu', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, TRICKS.seuilGrab + 0.05, { ...repos, appui: true, tenu: true });
    expect(e.figure?.def.famille).toBe('grab');
    expect(e.figure?.tenu).toBe(true);
  });

  it('se réceptionner pendant un flip = chute, combo perdu', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    expect(reception(e, repos, false)).toBe('chute');
    expect(e.combo.elements).toHaveLength(0);
  });

  it('lâcher le grab juste avant de toucher le sol = réception parfaite', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, 0.4, { ...repos, tenu: true, appui: true });
    attends(e, TRICKS.recuperationGrab + 0.02);
    expect(reception(e, repos, false)).toBe('parfait');
  });

  it('deux flips enchaînés puis réception : combo ×2 encaissé après la fenêtre du manual', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip);
    flip(e, 'arriere');
    attends(e, TRICKS.dureeFlip + 0.5);
    reception(e, repos, false);
    for (let t = 0; t < TRICKS.fenetreManual + 0.05; t += DT) majSol(e, repos, DT);
    const banque = e.evenements.find((ev) => ev.type === 'banque');
    expect(banque).toMatchObject({ multiplicateur: 2, points: (100 + 120) * 2 });
  });

  it('le même trick répété rapporte moins', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip);
    flip(e);
    expect(e.combo.elements[1]!.points).toBeLessThan(e.combo.elements[0]!.points);
  });
});

describe('manual et grind', () => {
  it('tenir Trick à la réception enchaîne un manual, le lâcher encaisse', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.3);
    reception(e, { ...repos, tenu: true }, false);
    expect(e.phase).toBe('manual');
    majSol(e, { ...repos, tenu: true }, 0.5);
    majSol(e, repos, DT);
    expect(e.evenements.some((ev) => ev.type === 'banque')).toBe(true);
  });

  it('un manual trop court ne rapporte rien', () => {
    const e = etatTricks();
    majSol(e, { ...repos, appui: true, tenu: true }, DT);
    majSol(e, repos, DT);
    expect(e.evenements.some((ev) => ev.type === 'banque')).toBe(false);
  });

  it('un manual sans correction finit par tomber', () => {
    const e = etatTricks();
    majSol(e, { ...repos, appui: true, tenu: true }, DT);
    for (let t = 0; t < 5 && e.phase === 'manual'; t += DT) majSol(e, { ...repos, tenu: true }, DT);
    expect(e.phase).toBe('chute');
  });

  it('se poser sur un rail lance un grind qui compte dans le combo', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, 0.3);
    reception(e, { ...repos, cap: 'arriere' }, true);
    expect(e.phase).toBe('grind');
    expect(e.combo.elements[0]!.nom).toBe('BOARDSLIDE');
  });
});
