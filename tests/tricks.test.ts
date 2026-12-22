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
    e.hasard.tire = () => 0; // le premier flip reste un flip de base
    decolle(e);
    flip(e, 'haut');
    expect(e.figure?.def.nom).toBe('IMPOSSIBLE');
    const f = etatTricks();
    f.hasard.tire = () => 0;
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
    e.hasard.tire = () => 0; // première variante de chaque famille
    decolle(e);
    flip(e, 'bas');
    attends(e, TRICKS.dureeFlip);
    flip(e, 'arriere');
    // le deuxième flip du saut est composé : heelflip et pose du corps, avec son bonus
    const second = e.combo.elements[1]!;
    expect(second.nom).toMatch(/ HEELFLIP$/);
    attends(e, TRICKS.dureeFlip + 0.5);
    reception(e, repos, false);
    for (let t = 0; t < TRICKS.fenetreManual + 0.05; t += DT) majSol(e, repos, DT);
    const banque = e.evenements.find((ev) => ev.type === 'banque');
    expect(banque).toMatchObject({ multiplicateur: 2, points: (80 + second.points) * 2 });
  });

  it('le même trick répété rapporte moins', () => {
    const e = etatTricks();
    e.hasard.tire = () => 0; // que des flips de base au premier
    decolle(e);
    flip(e, 'bas');
    attends(e, TRICKS.dureeFlip);
    e.pointsSaut = 0; // comme au saut suivant : le flip n'est pas composé
    flip(e, 'bas');
    expect(e.combo.elements[1]!.points).toBeLessThan(e.combo.elements[0]!.points);
  });

  it('la stat Style rapporte plus de points et accélère les flips', () => {
    const e = etatTricks(talentsDe({ vitesse: 1, pop: 1, equilibre: 1, style: 4 }));
    decolle(e);
    flip(e, 'bas');
    expect(e.combo.elements[0]!.points).toBeGreaterThan(80);
    attends(e, TRICKS.dureeFlip * 0.9);
    expect(e.figure).toBeNull();
  });
});

describe('manual et slide', () => {
  it('Manual appuyé pendant le saut : on retombe en manual ; lâcher ne le termine pas, un saut si', () => {
    const e = etatTricks();
    decolle(e);
    majAir(e, { ...repos, manualAppui: true }, DT);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.6);
    reception(e, repos, false);
    expect(e.phase).toBe('manual');
    expect(e.evenements.some((ev) => ev.type === 'parfait')).toBe(false);
    majSol(e, repos, 0.5);
    expect(e.phase).toBe('manual');
    decolle(e);
    expect(e.phase).toBe('air');
    expect(e.combo.elements.length).toBe(2);
  });

  it('sans Manual pendant le saut, le combo est encaissé après la réception', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true }, DT);
    majSol(e, repos, 0.5);
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.3);
    reception(e, repos, false);
    expect(e.phase).toBe('sol');
    for (let t = 0; t < TRICKS.fenetreManual + 0.05; t += DT) majSol(e, repos, DT);
    expect(e.evenements.some((ev) => ev.type === 'banque')).toBe(true);
  });

  it('Manual pressé juste avant de toucher le sol : manual parfait', () => {
    const e = etatTricks();
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.3);
    majAir(e, { ...repos, manualAppui: true, manualTenu: true }, DT);
    attends(e, TRICKS.fenetreManualParfait * 0.5, { ...repos, manualTenu: true });
    reception(e, { ...repos, manualTenu: true }, false);
    expect(e.phase).toBe('manual');
    expect(e.evenements.some((ev) => ev.type === 'parfait' && ev.manual)).toBe(true);
  });

  it('manual, saut, flip, manual : le combo continue', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true, manualTenu: true }, DT);
    majSol(e, { ...repos, manualTenu: true }, 0.5);
    decolle(e);
    flip(e);
    attends(e, TRICKS.dureeFlip + 0.1);
    reception(e, { ...repos, manualTenu: true }, false);
    expect(e.phase).toBe('manual');
    expect(e.combo.elements.map((x) => x.id)).toContain('manual');
    expect(e.combo.elements.length).toBeGreaterThanOrEqual(3);
  });

  it('un manual trop court (saut aussitôt) ne rapporte rien', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true }, DT);
    majSol(e, repos, DT);
    decolle(e);
    expect(e.combo.elements.length).toBe(0);
  });

  it('un manual sans correction finit par tomber', () => {
    const e = etatTricks();
    majSol(e, { ...repos, manualAppui: true, manualTenu: true }, DT);
    for (let t = 0; t < 5 && e.phase === 'manual'; t += DT) majSol(e, { ...repos, manualTenu: true }, DT);
    expect(e.phase).toBe('chute');
  });

  it('tomber sur une barre fait toujours un slide ; la direction le choisit, le joystick ne le change plus', () => {
    const e = etatTricks();
    decolle(e);
    attends(e, 0.3);
    expect(e.arme).toBe(true);
    reception(e, { ...repos, cap: 'arriere' }, true);
    expect(e.phase).toBe('grind');
    expect(e.combo.elements[0]!.nom).toBe('BOARDSLIDE');
    majSol(e, { ...repos, cap: 'haut' }, DT);
    expect(e.combo.elements.map((el) => el.nom)).toEqual(['BOARDSLIDE']);
  });

  it('sauter de la barre et y retomber change de slide, le combo continue', () => {
    const e = etatTricks();
    decolle(e);
    reception(e, { ...repos, cap: 'arriere' }, true);
    decolle(e);
    attends(e, 0.3);
    reception(e, { ...repos, cap: 'haut' }, true);
    expect(e.combo.elements.map((el) => el.nom)).toEqual(['BOARDSLIDE', 'CROOKED']);
  });
});

describe('figures au hasard', () => {
  it('joystick vers l’avant ou neutre : une figure au hasard, jamais deux fois la même de suite', () => {
    const e = etatTricks();
    const noms: string[] = [];
    decolle(e);
    for (let i = 0; i < 30; i++) {
      flip(e, i % 2 ? 'avant' : 'neutre');
      noms.push(e.figure!.def.nom);
      attends(e, TRICKS.dureeFlip + DT);
    }
    expect(new Set(noms).size).toBeGreaterThan(3);
    expect(noms.every((n, i) => i === 0 || n !== noms[i - 1])).toBe(true);
  });

  it('un tirage fixé donne la figure attendue', () => {
    const e = etatTricks();
    const tirages = [0.99, 0];
    e.hasard.tire = () => tirages.shift()!;
    decolle(e);
    flip(e, 'avant');
    expect(e.figure?.def.nom).toBe('POP SHOVE-IT');
  });
});
