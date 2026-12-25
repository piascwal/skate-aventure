import { afterEach, describe, expect, it, vi } from 'vitest';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Sauvegarde, chargeSauvegarde, enregistreSauvegarde } from '../src/ui/sauvegarde';

const CLE = 'skate-aventure:progression';

function navigateur(sauvegarde?: object): Map<string, string> {
  const m = new Map<string, string>(sauvegarde ? [[CLE, JSON.stringify(sauvegarde)]] : []);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  });
  return m;
}

describe('le parcours', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('va de Marseille au contest de Montpellier', () => {
    expect(NIVEAUX.map((creer) => creer().nom)).toEqual([
      'MARSEILLE',
      'HANGAR 13',
      'BARCELONE',
      'VENICE BEACH',
      'SAN FRANCISCO',
      'THE BIG ONE',
      'FISE DE MONTPELLIER',
      'LE CONTEST',
    ]);
  });

  it('une ancienne sauvegarde suit ses niveaux : 5 et 6 échangés, une seule fois', () => {
    navigateur({
      debloque: 7,
      records: { 1: 100, 5: 555, 6: 666 },
      rangs: { 5: 'A', 6: 'C' },
      stats: { vitesse: 3, pop: 1, equilibre: 1, style: 1 },
      libres: 1,
      acquis: { 5: { missions: ['planche'], stats: [2] }, 6: { missions: ['combo'], stats: [0, 1] } },
    });
    const verifie = (s: Sauvegarde) => {
      const mat = s.arcade.mat!;
      for (const r of [s.histoire, mat]) {
        expect(r.records).toEqual({ 1: 100, 5: 666, 6: 555 });
        expect(r.rangs).toEqual({ 5: 'C', 6: 'A' });
      }
      expect(mat.acquis[5]).toEqual({ missions: ['combo'], stats: [0, 1] });
      // les paliers prouvés par le rang A suivent le niveau eux aussi
      expect(mat.acquis[6]).toEqual({ missions: ['planche', 'score1', 'score2'], stats: [2] });
      expect([mat.libres, mat.stats.vitesse]).toEqual([1, 3]);
      // l'ancienne progression, commune aux deux, va à MAT : MAR-1 commence la sienne
      expect(s.arcade['mar-1']).toMatchObject({ records: {}, acquis: {}, libres: 0 });
    };
    verifie(chargeSauvegarde());
    verifie(chargeSauvegarde());
    for (let i = 0; i < 2; i++) {
      enregistreSauvegarde(chargeSauvegarde());
      verifie(chargeSauvegarde());
    }
  });

  it('seul l’ancien 5 fini : The Big One reste fini, San Francisco reste à faire', () => {
    navigateur({ debloque: 6, records: { 5: 10 }, rangs: { 5: 'B' } });
    expect(chargeSauvegarde().histoire.rangs).toEqual({ 6: 'B' });
  });

  it('une nouvelle partie est rangée dans l’ordre actuel', () => {
    navigateur();
    const s = chargeSauvegarde();
    s.histoire.records[5] = 50;
    s.arcade['mar-1']!.records[6] = 60;
    enregistreSauvegarde(s);
    expect(chargeSauvegarde().histoire.records).toEqual({ 5: 50 });
    expect(chargeSauvegarde().arcade['mar-1']!.records).toEqual({ 6: 60 });
    expect(chargeSauvegarde().arcade.mat!.records).toEqual({});
  });
});
