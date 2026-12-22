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
      score: 1250,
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
      score: 0,
    });
    expect(decode(faux)).toBeNull();
  });

  it('valide les messages du salon', () => {
    const depart = { t: 'depart', mode: 'chrono', niveau: 3, course: 2 };
    expect(valideCtrl(depart)).toEqual(depart);
    expect(valideCtrl({ ...depart, niveau: 200 })).toBeNull();
    expect(valideCtrl({ ...depart, mode: 'autre' })).toBeNull();
    expect(valideCtrl({ t: 'constructor' })).toBeNull();
    const mat = { nom: 'MAT', version: '1.0.0', perso: 'mar-1' };
    expect(valideCtrl({ t: 'bonjour', ...mat })).toEqual({ t: 'bonjour', ...mat });
    expect(valideCtrl({ t: 'bonjour', ...mat, nom: 'mat<b>' })).toBeNull();
    expect(valideCtrl({ t: 'bonjour', ...mat, perso: '../x' })).toBeNull();
    const reglages = { mode: 'tricks', niveau: 2 };
    expect(valideCtrl({ t: 'salon', joueurs: [mat], vous: 0, reglages })).not.toBeNull();
    expect(valideCtrl({ t: 'salon', joueurs: new Array(20).fill(mat), vous: 0, reglages })).toBeNull();
  });

  it('valide les résultats et le classement', () => {
    const resultat = { fini: true, score: 1200, combos: 3, meilleurCombo: 800, temps: 61.5 };
    expect(valideCtrl({ t: 'arrivee', course: 1, resultat })).toEqual({ t: 'arrivee', course: 1, resultat });
    expect(valideCtrl({ t: 'arrivee', course: 1, resultat: { ...resultat, temps: -1 } })).toBeNull();
    const lignes = [{ nom: 'MAT', perso: 'mat', ...resultat }];
    expect(valideCtrl({ t: 'classement', lignes })).toEqual({ t: 'classement', lignes });
  });

  it('valide les annonces de partie', () => {
    const a = { nom: 'MAT', joueurs: 2, version: '0.1.0', mode: 'tricks' };
    expect(valideAnnoncePartie(a)).toEqual(a);
    expect(valideAnnoncePartie({ ...a, joueurs: 0 })).toBeNull();
    expect(valideAnnoncePartie({ ...a, mode: undefined })).toBeNull();
  });
});
