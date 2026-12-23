import { describe, expect, it } from 'vitest';
import { type ImageRalenti } from '../src/jeu/ralenti';
import { LectureRalenti, PAUSE_FIN, VITESSES } from '../src/jeu/ralenti-lecture';
import { tempsFilme } from '../src/rendu/viseur';

const image = (figure?: string): ImageRalenti => ({
  x: 0,
  y: 0,
  angle: 0,
  sens: 1,
  anim: 'a',
  image: 0,
  horsPlanche: false,
  planche: 0,
  progres: 0,
  camX: 0,
  camY: 0,
  sol: 0,
  dt: 0.1,
  ...(figure ? { figure } : {}),
});

describe('lecture du ralenti', () => {
  it('les figures apparaissent une à une, puis pause sur le combo entier, puis on recommence', () => {
    const l = new LectureRalenti([image(), image('KICKFLIP'), image(), image('INDY'), image()]);
    l.vitesse = 1;
    l.avance(0.15);
    expect(l.noms.map((n) => n.nom)).toEqual(['KICKFLIP']);
    l.avance(0.3);
    expect(l.noms.map((n) => n.nom)).toEqual(['KICKFLIP', 'INDY']);
    expect(l.enPause).toBe(true);
    l.avance(PAUSE_FIN);
    expect(l.enPause).toBe(false);
    expect(l.noms).toEqual([]);
    expect(l.i).toBe(0);
  });

  it('la vitesse se choisit en boucle, plus lente au ralenti', () => {
    const l = new LectureRalenti([image(), image('KICKFLIP'), image()]);
    expect(l.vitesse).toBe(VITESSES[1]);
    l.avance(0.15);
    expect(l.noms).toEqual([]);
    expect([l.vitesseSuivante(), l.vitesseSuivante()]).toEqual([VITESSES[2], VITESSES[0]]);
  });

  it('le temps filmé suit le ralenti et repart à zéro avec le combo', () => {
    const l = new LectureRalenti([image(), image('KICKFLIP'), image(), image()]);
    l.vitesse = 0.5;
    l.avance(0.3);
    expect(l.filme).toBeCloseTo(0.15);
    l.avance(1);
    expect(l.enPause).toBe(true);
    l.avance(PAUSE_FIN);
    expect(l.filme).toBe(0);
  });

  it('le compteur du viseur passe les dix secondes et la minute', () => {
    expect(tempsFilme(0)).toBe('00:00:00');
    expect(tempsFilme(12.5)).toBe('00:12:15');
    expect(tempsFilme(61)).toBe('01:01:00');
  });
});
