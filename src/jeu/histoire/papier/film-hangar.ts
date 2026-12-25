/* 2. Hangar 13. Un inconnu leur dit qu'ils ne savent pas tomber. Le père est sûr de ne jamais tomber ; Nora, si. Elle
   leur apprend : cela servira au Big One. */
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { echange } from './echange';
import { gamelle, lecon } from './lecon';
import { bouge, claque, dit, joue } from './outils';
import { traversee } from './scenes';
import { type FilmPapier, type PistePapier, type PlanPapier, type QuiPapier } from './types';

const VUES = bilan({
  video: 1,
  titre: 'MARSEILLE',
  acquis: 'ON SAIT ROULER',
  extrait: 'saut',
  stickers: ['port'],
  de: 0,
  vers: 12,
  commentaires: [
    { t: 0.6, de: 'MAMIE', texte: 'JE VOUS AI REGARDÉS 9 FOIS !' },
    { t: 1.8, de: 'TEO13', texte: 'SAVEZ-VOUS TOMBER ? ALLEZ VOIR NORA, AU HANGAR 13.' },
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
    ...dit('mar-1', 'TU SAIS TOMBER, TOI ?', 0.2, 1.9),
    ...dit('mat', 'JE NE TOMBE JAMAIS.', 1.9, mesures(3)),
    claque('HANGAR 13', 2.3, mesures(3), { taille: 4 }),
  ],
});

const PART = mesures(2);
const DECOLLE = PART + 0.6;
const TOMBE = mesures(3) + 0.1;

/** Tout le plan est vu dans le viseur du fils : l'annonce, l'envol, la gamelle. */
const ARCHIVE: PlanPapier = {
  duree: mesures(4),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'refrain', mesures: 1 },
    { genre: 'doute', mesures: 1 },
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
      'p8_rate_vol',
      [TOMBE, TOMBE + 0.6],
      [
        { t: TOMBE, x: 440, z: 10 },
        { t: TOMBE + 0.6, x: 520, z: 10, f: 'sortie' },
      ],
    ),
    joue('mat', 'p8_rate_sonne', [TOMBE + 0.6, mesures(4)], { x: 520, z: 10 }),
  ],
  camera: [
    { t: 0, x: 4, y: 34, dist: 170, tour: 12, haut: 2 },
    { t: PART, x: 14, y: 36, dist: 190, tour: 4, haut: 2, f: 'lineaire' },
    { t: DECOLLE, x: 170, y: 44, dist: 270, tour: -4, haut: 0 },
    { t: TOMBE, x: 430, y: 50, dist: 270, tour: 2, haut: 0, f: 'lineaire' },
    { t: TOMBE + 0.5, x: 520, y: 18, dist: 150, tour: 10, haut: 8, roulis: 6, f: 'sortie' },
    { t: mesures(4), x: 516, y: 26, dist: 140, tour: 2, haut: 4, f: 'lineaire' },
  ],
  secousses: [TOMBE],
  sons: [
    [DECOLLE, 'ollie'],
    [TOMBE, 'chute'],
  ],
  mots: [...dit('mat', 'CELLE-LÀ, JE LA PASSAIS AVANT TA NAISSANCE.', 0.1, PART)],
};

const NORA = echange({
  lieu: 'hangar',
  mesures: 4,
  genre: 'ska',
  legende: 'nora',
  repliques: [
    {
      t: 0.05,
      qui: 'nora',
      texte: 'JOLIE CHUTE. MAIS TU TOMBES MAL.',
      mat: 'p8_mal_dos',
      mar1: 'p8_fou_rire',
    },
    { t: 2.1, qui: 'mat', texte: 'ÇA S’APPREND ?', mat: 'p8_gene', mar1: 'p8_reac_moque' },
    {
      t: 3.5,
      qui: 'nora',
      texte: 'C’EST PAR LÀ QU’ON COMMENCE.',
      montre: true,
      mat: 'p8_repos',
      mar1: 'p8_victoire',
    },
  ],
});

const RAYON = 15;
const [SAUTE, POSE] = [0.6, 1.25];

/** Un tour complet sur soi-même, le long de 100 unités, sans que le milieu du corps (à `rayon`) monte. */
const tourne = (x: number, z: number, rayon: number) =>
  Array.from({ length: 13 }, (_, i) => {
    const u = i / 12;
    const a = -360 * u;
    const rad = (a * Math.PI) / 180;
    return {
      t: SAUTE + (POSE - SAUTE) * u,
      x: x + 100 * u + rayon * Math.sin(rad),
      y: rayon * (1 - Math.cos(rad)) - (rayon - RAYON) * Math.abs(Math.sin(rad)),
      z,
      a,
    };
  });

/** Il tombe, roule sur l'épaule comme une roue, et se relève dans l'élan. */
function roulade(qui: QuiPapier, x: number, z: number): PistePapier[] {
  const arrive = [
    { t: 0, x: x - 130, z },
    { t: SAUTE, x, z },
  ];
  const debout = qui === 'mat' ? 'p8_fierte' : 'p8_victoire';
  return [
    bouge(qui, 'p8_sk_pousse', [0, SAUTE], arrive),
    bouge(qui, 'p8_accroupi', [SAUTE, POSE], tourne(x, z, RAYON)),
    joue(qui, debout, [POSE, mesures(2)], { x: x + 100, z }, { boucle: true }),
  ];
}

const TOMBER = lecon({
  lieu: 'hangar',
  legende: 'nora',
  place: { x: 105, z: -24 },
  camera: { x: 22, y: 38, dist: 235 },
  demo: {
    cles: [{ t: 0, x: -170, z: 6 }, ...tourne(-60, 6, 22)],
    roule: [[0, SAUTE]],
    crie: [[POSE, mesures(1)]],
  },
  rates: [
    { numero: 1, tombe: 0.75, pistes: gamelle('mat', 0.6, 0) },
    { numero: 9, tombe: 0.75, pistes: gamelle('mar-1', 0.6, 0) },
  ],
  reussi: { numero: 23, a: POSE, pistes: [...roulade('mat', -30, 2), ...roulade('mar-1', -78, 20)] },
});

export const FILM_HANGAR: FilmPapier = {
  ton: 2,
  plans: [VUES, ARRIVEE, ARCHIVE, NORA, ...TOMBER, check({ lieu: 'hangar', gestes: 2, video: 2 })],
};
