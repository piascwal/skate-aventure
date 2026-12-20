import { describe, expect, it } from 'vitest';
import { decode, encode, valideAnnoncePartie, valideCtrl } from '../src/reseau/protocole';

describe('protocole réseau', () => {
  it('un instantané fait l’aller-retour', () => {
    const i = {
      joueur: 2,
      x: 1234.5,
      y: -80.25,
      angle: 0.5,
      sens: -1 as const,
      anim: 3,
      image: 2,
      horsPlanche: true,
      planche: 4,
      progres: 0.5,
    };
    expect(decode(encode(i))).toEqual(i);
  });

  it('refuse un instantané hors bornes ou de mauvaise taille', () => {
    expect(decode(new ArrayBuffer(12))).toBeNull();
    const faux = encode({
      joueur: 99,
      x: 0,
      y: 0,
      angle: 0,
      sens: 1,
      anim: 0,
      image: 0,
      horsPlanche: false,
      planche: 0,
      progres: 0,
    });
    expect(decode(faux)).toBeNull();
  });

  it('valide les messages du salon', () => {
    expect(valideCtrl({ t: 'depart', niveau: 2 })).toEqual({ t: 'depart', niveau: 2 });
    expect(valideCtrl({ t: 'depart', niveau: 200 })).toBeNull();
    expect(valideCtrl({ t: 'bonjour', nom: 'mat<b>', version: '1.0.0' })).toBeNull();
    expect(
      valideCtrl({ t: 'classement', lignes: [{ nom: 'MAT', total: 1200, temps: 61.5 }] }),
    ).not.toBeNull();
    expect(
      valideCtrl({ t: 'salon', joueurs: new Array(20).fill({ nom: 'A', version: '1' }), vous: 0 }),
    ).toBeNull();
  });

  it('valide les annonces de partie', () => {
    expect(valideAnnoncePartie({ nom: 'MAT', joueurs: 2, version: '0.1.0' })).toEqual({
      nom: 'MAT',
      joueurs: 2,
      version: '0.1.0',
    });
    expect(valideAnnoncePartie({ nom: 'MAT', joueurs: 0, version: '0.1.0' })).toBeNull();
  });
});
