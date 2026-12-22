import { describe, expect, it } from 'vitest';
import { hauteurVisible } from '../src/moteur/taille-ecran';

const telephone = { largeur: 800, hauteur: 360, pleinEcran: true, ecranLargeur: 800, ecranHauteur: 360 };

describe('hauteur visible du jeu', () => {
  it('garde la hauteur annoncée quand elle est juste', () => {
    expect(hauteurVisible(telephone)).toBe(360);
  });
  it('en plein écran, ne dépasse pas l’écran quand la hauteur annoncée est périmée', () => {
    expect(hauteurVisible({ ...telephone, hauteur: 416 })).toBe(360);
    expect(hauteurVisible({ ...telephone, hauteur: 800 })).toBe(360);
  });
  it('hors plein écran, suit la fenêtre', () => {
    expect(hauteurVisible({ ...telephone, pleinEcran: false, hauteur: 304 })).toBe(304);
  });
  it('ne coupe pas une page dézoomée', () => {
    expect(hauteurVisible({ ...telephone, largeur: 1600, hauteur: 720 })).toBe(720);
  });
});
