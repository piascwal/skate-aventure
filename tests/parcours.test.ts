import { afterEach, describe, expect, it, vi } from 'vitest';
import { NIVEAUX } from '../src/jeu/niveaux';
import { chargeProgression, enregistreProgression } from '../src/ui/preferences';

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
    const p = chargeProgression();
    const verifie = (q: typeof p) => {
      expect(q.records).toEqual({ 1: 100, 5: 666, 6: 555 });
      expect(q.rangs).toEqual({ 5: 'C', 6: 'A' });
      expect(q.acquis[5]).toEqual({ missions: ['combo'], stats: [0, 1] });
      // les paliers prouvés par le rang A suivent le niveau eux aussi
      expect(q.acquis[6]).toEqual({ missions: ['planche', 'score1', 'score2'], stats: [2] });
      expect([q.debloque, q.libres, q.stats.vitesse]).toEqual([7, 1, 3]);
    };
    verifie(p);
    verifie(chargeProgression());
    enregistreProgression(p);
    verifie(chargeProgression());
    enregistreProgression(chargeProgression());
    verifie(chargeProgression());
  });

  it('seul l’ancien 5 fini : The Big One reste fini, San Francisco reste à faire', () => {
    navigateur({ debloque: 6, records: { 5: 10 }, rangs: { 5: 'B' } });
    const p = chargeProgression();
    expect(p.rangs).toEqual({ 6: 'B' });
    expect(p.debloque).toBe(6);
  });

  it('une nouvelle partie est rangée dans l’ordre actuel', () => {
    navigateur();
    const p = chargeProgression();
    p.records[5] = 50;
    enregistreProgression(p);
    expect(chargeProgression().records).toEqual({ 5: 50 });
  });
});
