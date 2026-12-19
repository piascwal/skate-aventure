import { describe, expect, it } from 'vitest';
import { talentsDe } from '../src/jeu/progression';
import { TRICKS } from '../src/jeu/reglages';
import { capDe } from '../src/jeu/tricks/catalogue';
import {
  ENTREE_TRICKS_VIDE as repos,
  type EntreeTricks,
  decolle,
  etatTricks,
  majAir,
  majSol,
  reception,
} from '../src/jeu/tricks/figures';

const DT = 1 / 120;

function attends(e: ReturnType<typeof etatTricks>, s: number, entree = repos): void {
  for (let t = 0; t < s; t += DT) majAir(e, entree, DT);
}

const flip = (e: ReturnType<typeof etatTricks>, cap: EntreeTricks['cap'] = 'neutre') =>
  majAir(e, { ...repos, flip: true, cap }, DT);

const grab: EntreeTricks = { ...repos, grabAppui: true, grabTenu: true };

describe('figures en l’air', () => {
  it('Flip + direction choisit le flip', () => {
    const e = etatTricks();
    decolle(e);
    flip(e, 'avant');
    expect(e.figure?.def.nom).toBe('360 FLIP');
    const f = etatTricks();
    decolle(f);
    flip(f, 'bas');
    expect(f.figure?.def.nom).toBe('POP SHOVE-IT');
  });

  it('Grab tenu = grab tenu tant que le bouton est tenu', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, 0.2, { ...grab, cap: 'haut' });
    expect(e.figure?.def.nom).toBe('STALEFISH');
    expect(e.figure?.tenu).toBe(true);
  });

  it('le joystick vers le haut ou le bas l’emporte sur la diagonale', () => {
    expect(capDe(1, -1, 1)).toBe('haut');
    expect(capDe(-1, 0, 1)).toBe('arriere');
    expect(capDe(-1, 0, -1)).toBe('avant');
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
    attends(e, 0.4, grab);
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

  it('la stat Style rapporte plus de points et accélère les flips', () => {
    const e = etatTricks(talentsDe({ vitesse: 1, pop: 1, equilibre: 1, style: 4 }));
    decolle(e);
    flip(e);
    expect(e.combo.elements[0]!.points).toBeGreaterThan(100);
    attends(e, TRICKS.dureeFlip * 0.9);
    expect(e.figure).toBeNull();
  });
});

describe('manual et slide', () => {
  it('tenir Slide à la réception enchaîne un manual, le lâcher encaisse', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.3);
    reception(e, { ...repos, manualTenu: true }, false);
    expect(e.phase).toBe('manual');
    majSol(e, { ...repos, manualTenu: true }, 0.5);
    majSol(e, repos, DT);
    expect(e.evenements.some((ev) => ev.type === 'banque')).toBe(true);
  });

  it('un manual trop court ne rapporte rien', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true, manualTenu: true }, DT);
    majSol(e, repos, DT);
    expect(e.evenements.some((ev) => ev.type === 'banque')).toBe(false);
  });

  it('un manual sans correction finit par tomber', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true, manualTenu: true }, DT);
    for (let t = 0; t < 5 && e.phase === 'manual'; t += DT) majSol(e, { ...repos, manualTenu: true }, DT);
    expect(e.phase).toBe('chute');
  });

  it('tomber sur une barre fait toujours un slide ; la direction le choisit, puis le change', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, 0.3);
    expect(e.arme).toBe(true);
    reception(e, { ...repos, cap: 'arriere' }, true);
    expect(e.phase).toBe('grind');
    expect(e.combo.elements[0]!.nom).toBe('BOARDSLIDE');
    majSol(e, { ...repos, cap: 'avant' }, DT);
    expect(e.combo.elements.map((el) => el.nom)).toEqual(['BOARDSLIDE', 'NOSESLIDE']);
  });
});
