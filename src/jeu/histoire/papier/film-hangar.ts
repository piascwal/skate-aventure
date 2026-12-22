/* 2. Hangar 13. Douze vues, presque toutes de mamie, et un certain Kiro qui les met au défi : au Hangar 13, ils
   tomberont. Le père est sûr que non. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { bouge, claque, dit, joue } from './outils';
import { traversee } from './scenes';
import { type FilmPapier, type PlanPapier } from './types';

const VUES = bilan({
  video: 1,
  titre: 'MARSEILLE',
  extrait: 'saut',
  stickers: ['port'],
  de: 0,
  vers: 12,
  commentaires: [
    { t: 1, de: 'MAMIE', texte: 'JE VOUS AI REGARDÉS 9 FOIS !' },
    { t: 2.5, de: 'KIRO', texte: 'TROP FACILE. AU HANGAR 13, VOUS TOMBEZ.' },
  ],
});

const ARRIVEE = traversee({
  de: 'port',
  vers: 'hangar',
  mesures: 3,
  genre: 'refrain',
  sauts: {
    mat: [{ t: 1.8, duree: 0.85, hauteur: 62, anim: 'p8_sk_melon' }],
    mar1: [{ t: 2, duree: 0.8, hauteur: 52, anim: 'p8_sk_ollie' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 340, tour: -28, haut: 7 },
    { t: 2, x: 0, y: 36, dist: 340, tour: 8, haut: 5 },
    { t: mesures(3), x: 10, y: 60, dist: 420, tour: 28, haut: 12 },
  ],
  mots: [
    ...dit('mar-1', 'IL DIT QU’ON VA TOMBER.', 0.2, 1.9),
    ...dit('mat', 'MOI ? JAMAIS.', 1.9, mesures(3)),
    claque('HANGAR 13', 2.3, mesures(3), { taille: 4 }),
  ],
});

const PART = mesures(2);
const DECOLLE = PART + 0.6;
const TOMBE = mesures(3) + 0.1;
const SE_RELEVE = mesures(4) + 0.2;

/** Tout le plan est vu dans le viseur du fils : l'annonce, l'envol, la gamelle. */
const ARCHIVE: PlanPapier = {
  duree: mesures(5),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'refrain', mesures: 1 },
    { genre: 'doute', mesures: 2 },
  ],
  viseur: 2,
  ferveur: 0,
  decors: [{ lieu: 'hangar', x0: -900, x1: 1300, foule: null }],
  pistes: [
    joue('mat', 'p8_parle', [0, 1.3], { x: 0, z: 10 }, { boucle: true }),
    joue('mat', 'p8_montre', [1.3, PART], { x: 0, z: 10 }, { boucle: true }),
    bouge(
      'mat',
      'p8_sk_pousse',
      [PART, DECOLLE],
      [
        { t: PART, x: 0, z: 10 },
        { t: DECOLLE, x: 170, z: 10 },
      ],
    ),
    bouge(
      'mat',
      'p8_sk_superman',
      [DECOLLE, TOMBE],
      [
        { t: DECOLLE, x: 170, z: 10 },
        { t: TOMBE, x: 440, z: 10, arc: 78 },
      ],
    ),
    bouge(
      'mat',
      'p8_sk_gamelle_rail',
      [TOMBE, SE_RELEVE],
      [
        { t: TOMBE, x: 440, z: 10 },
        { t: TOMBE + 0.6, x: 520, z: 10, f: 'sortie' },
      ],
      { images: [2, 3] },
    ),
    joue('mat', 'p8_rire', [SE_RELEVE, mesures(5)], { x: 520, z: 10 }, { boucle: true }),
  ],
  camera: [
    { t: 0, x: 4, y: 34, dist: 170, tour: 12, haut: 2 },
    { t: PART, x: 14, y: 36, dist: 190, tour: 4, haut: 2, f: 'lineaire' },
    { t: DECOLLE, x: 170, y: 44, dist: 270, tour: -4, haut: 0 },
    { t: TOMBE, x: 430, y: 50, dist: 270, tour: 2, haut: 0, f: 'lineaire' },
    { t: TOMBE + 0.5, x: 520, y: 18, dist: 150, tour: 10, haut: 8, roulis: 6, f: 'sortie' },
    { t: mesures(5), x: 516, y: 30, dist: 140, tour: 2, haut: 4, f: 'lineaire' },
  ],
  secousses: [TOMBE],
  sons: [
    [DECOLLE, 'ollie'],
    [TOMBE, 'chute'],
  ],
  mots: [
    ...dit('mat', 'CELLE-LÀ, JE LA PASSAIS AVANT TA NAISSANCE.', 0.1, PART),
    ...dit('mar-1', 'KIRO VA ADORER.', TOMBE + 0.5, mesures(5)),
  ],
};

export const FILM_HANGAR: FilmPapier = {
  ton: 2,
  plans: [VUES, ARRIVEE, ARCHIVE, check({ lieu: 'hangar', gestes: 2, video: 2 })],
};
