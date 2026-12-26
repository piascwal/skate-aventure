import { afterEach, describe, expect, it, vi } from 'vitest';
import { lieuxOuverts } from '../src/jeu/deblocage';
import { niveauAJouer } from '../src/jeu/suite';
import {
  type Sauvegarde,
  chargeSauvegarde,
  decouvre,
  noteResultat,
  ouverts,
  reinitialise,
} from '../src/ui/sauvegarde';

const liste = (s: Set<number>) => [...s].sort((a, b) => a - b);
const ouvre = (histoire: object, ...arcade: object[]) =>
  liste(lieuxOuverts({ histoire: { ...histoire }, arcade: arcade.map((a) => ({ ...a })) }, 8));

/** Un navigateur où cette progression était enregistrée. */
function navigateur(enregistree?: object): Map<string, string> {
  const m = new Map<string, string>();
  if (enregistree) m.set('skate-aventure:progression', JSON.stringify(enregistree));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => m.set(k, v),
  });
  return m;
}

describe('les lieux s’ouvrent dans l’ordre de l’histoire', () => {
  it('au début, seul le premier est ouvert', () => expect(ouvre({})).toEqual([1]));
  it('finir un lieu en histoire ouvre le suivant, quel que soit le rang', () =>
    expect(ouvre({ 1: 'C', 2: 'S' })).toEqual([1, 2, 3]));
  it('finir en arcade n’ouvre rien de plus', () => expect(ouvre({}, { 1: 'S' })).toEqual([1]));
  it('un lieu déjà joué en arcade reste ouvert', () =>
    expect(ouvre({ 1: 'B' }, { 6: 'C' })).toEqual([1, 2, 6]));
  it('le dernier n’ouvre rien au-delà', () => expect(ouvre({ 8: 'A' })).toEqual([1, 8]));
  it('en arcade, on reprend au premier lieu ouvert pas encore fini', () =>
    expect(niveauAJouer({ 1: 'A' }, 8, new Set([1, 3]))).toBe(3));
});

describe('dans la sauvegarde', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('une progression d’avant garde ses lieux ouverts, sans les redécouvrir', () => {
    navigateur({
      parcours: 2,
      histoire: { records: {}, rangs: { 1: 'B', 2: 'C' } },
      arcade: { mat: { rangs: { 5: 'C' }, acquis: { 7: { missions: ['planche'], stats: [] } } } },
    });
    const s = chargeSauvegarde();
    expect(liste(ouverts(s))).toEqual([1, 2, 3, 5, 7]);
    expect(decouvre(s).size).toBe(0);
  });

  it('un lieu ouvert se découvre une seule fois, même en relançant le jeu', () => {
    navigateur();
    const s: Sauvegarde = chargeSauvegarde();
    noteResultat(s.histoire, 1, 100, 'C');
    expect([...decouvre(s)]).toEqual([2]);
    expect(decouvre(s).size).toBe(0);
    expect(decouvre(chargeSauvegarde()).size).toBe(0);
  });

  it('tout recommencer referme les lieux', () => {
    navigateur({ parcours: 2, histoire: { records: { 1: 9 }, rangs: { 1: 'S', 2: 'S' } }, arcade: {} });
    const s = chargeSauvegarde();
    reinitialise(s);
    expect(liste(ouverts(s))).toEqual([1]);
    noteResultat(s.histoire, 1, 100, 'C');
    expect([...decouvre(s)]).toEqual([2]);
  });
});
