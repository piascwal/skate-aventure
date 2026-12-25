/* 6. The Big One. Il manque 360 000 vues : la plus grande rampe, un stade plein, et la plus belle gamelle de leur
   vie. Ils croient avoir tout perdu. Un silence, puis le stade se lève. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { echange } from './echange';
import { bouge, claque, dit, joue } from './outils';
import { scene, traversee } from './scenes';
import { type FilmPapier, type PistePapier, type PlanPapier, type QuiPapier } from './types';

const VUES = bilan({
  video: 5,
  titre: 'SAN FRANCISCO',
  acquis: 'ON SAIT FONCER',
  extrait: 'pente',
  stickers: ['port', 'hangar', 'ville', 'plage', 'san-francisco'],
  de: 186000,
  vers: 640000,
  commentaires: [
    { t: 0.6, de: 'GARAGE PAULO', texte: 'ACHETEZ DES FREINS.' },
    { t: 1.8, de: 'LOU', texte: 'PLUS QU’UNE, ET VOUS Y ÊTES ! THE BIG ONE, CHEZ VICTOR.' },
  ],
});

const ARRIVEE = traversee({
  de: 'san-francisco',
  vers: 'big-one',
  mesures: 3,
  genre: 'refrain',
  sauts: {
    mat: [{ t: 1.9, duree: 0.85, hauteur: 60, anim: 'p8_sk_indy' }],
    mar1: [{ t: 2.05, duree: 0.8, hauteur: 58, anim: 'p8_sk_method' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: -24, haut: 7 },
    { t: 2, x: 0, y: 44, dist: 350, tour: 6, haut: 0 },
    { t: mesures(3), x: 10, y: 76, dist: 450, tour: 22, haut: 6 },
  ],
  mots: [
    ...dit('mat', 'ENCORE UNE, ET ON Y EST.', 0.1, 1.9),
    ...dit('mar-1', 'SURTOUT, ON NE TOMBE PAS.', 1.9, mesures(3)),
    claque('THE BIG ONE', 2.3, mesures(3)),
  ],
});

const VICTOR = echange({
  lieu: 'big-one',
  mesures: 4,
  genre: 'doute',
  legende: 'victor',
  repliques: [
    { t: 0.05, qui: 'victor', texte: 'VOUS AVEZ PEUR ?', mat: 'p8_repos', mar1: 'p8_repos' },
    { t: 1.65, qui: 'mar-1', texte: 'NON.', mat: 'p8_repos', mar1: 'p8_victoire' },
    { t: 2.75, qui: 'mat', texte: 'OUI.', mat: 'p8_peur', mar1: 'p8_repos' },
    {
      t: 3.85,
      qui: 'victor',
      texte: 'MOI AUSSI. ON Y VA.',
      montre: true,
      mat: 'p8_surprise',
      mar1: 'p8_repos',
    },
  ],
});

const RAMPE = new Tortue(0, -430).droit(180).rejoint(760, 0, 150).droit(120).courbe(230, 30).fin(0, 'sol');
const LEVRE = RAMPE.points.at(-1)!;
const LONGUEUR = RAMPE.cumul.at(-1)!;
const PLONGE = 0.45;
const DECOLLE = 2.52;
/** il bascule doucement dans la pente, puis file à toute vitesse */
const BASCULE = { duree: 0.7, l: 150 };
const VOL = 0.9;
/** le fils suit de près : il décolle un peu après, et retombe sur son père */
const RETARD = 0.14;
const CHUTE = 540;

function plonge(qui: QuiPapier, retard: number, s: number, vol: string, tombe: [string, number], y: number) {
  const [part, saute] = [PLONGE + retard, DECOLLE + retard];
  const atterrit = saute + VOL;
  const x = LEVRE.x + CHUTE;
  return [
    { qui, anim: 'p8_sk_roule', debut: 0, fin: part, surPiste: true, images: [0], cles: [{ t: 0, s }] },
    {
      qui,
      anim: 'p8_sk_roule',
      debut: part,
      fin: saute,
      surPiste: true,
      cles: [
        { t: part, s },
        { t: part + BASCULE.duree, s: s + BASCULE.l, f: 'entree' },
        { t: saute, s: LONGUEUR, f: 'lineaire' },
      ],
    },
    bouge(
      qui,
      vol,
      [saute, atterrit],
      [
        { t: saute, x: LEVRE.x, y: -LEVRE.y, a: 30 },
        { t: atterrit, x, y, arc: 120, a: -50 },
      ],
      { boucle: true },
    ),
    bouge(
      qui,
      tombe[0],
      [atterrit, mesures(3)],
      [
        { t: atterrit, x, y },
        { t: atterrit + 0.35, x: x + 60, y, f: 'sortie' },
      ],
      { images: [tombe[1]] },
    ),
  ] satisfies PistePapier[];
}

/** Victor part devant, et lui, il la pose. */
const DEVANT = 0.42;
const VICTOR_PASSE: PlanPapier['figurants'] = [
  {
    qui: 'victor',
    la: [0, DECOLLE - DEVANT],
    surPiste: true,
    roule: [[0, mesures(3)]],
    cles: [
      { t: 0, s: 215 },
      { t: 0.15, s: 215 },
      { t: 0.15 + BASCULE.duree, s: 215 + BASCULE.l, f: 'entree' },
      { t: DECOLLE - DEVANT, s: LONGUEUR },
    ],
  },
  {
    qui: 'victor',
    la: [DECOLLE - DEVANT, mesures(3)],
    roule: [[0, mesures(3)]],
    cles: [
      { t: DECOLLE - DEVANT, x: LEVRE.x, y: -LEVRE.y, a: 30 },
      { t: DECOLLE - DEVANT + VOL, x: LEVRE.x + 640, arc: 110 },
      { t: mesures(3), x: LEVRE.x + 1100 },
    ],
  },
];

const AU_SOL = { mat: ['p8_sk_gamelle_rail', 3], mar1: ['p8_rate_sonne', 0] } as const;

const SAUT: PlanPapier = {
  duree: mesures(3),
  musique: [
    { genre: 'montee', mesures: 2 },
    { genre: 'envol', mesures: 1 },
  ],
  ferveur: 0.8,
  decors: [{ lieu: 'big-one', x0: -700, x1: 2700 }],
  parcours: RAMPE,
  plein: true,
  figurants: VICTOR_PASSE,
  pistes: [
    ...plonge('mat', 0, 150, 'p8_sk_superman', [...AU_SOL.mat], 0),
    ...plonge('mar-1', RETARD, 85, 'p8_rate_vol', [...AU_SOL.mar1], 12),
  ],
  suit: 'mat',
  camera: [
    { t: 0, x: 60, y: 160, dist: 420, tour: -36, haut: 14 },
    { t: PLONGE, x: 20, y: 185, dist: 300, tour: -20, haut: 6, f: 'lineaire' },
    { t: DECOLLE, x: 60, y: 40, dist: 380, tour: 10, haut: 2 },
    { t: DECOLLE + VOL, x: 0, y: 40, dist: 330, tour: -4, haut: 1 },
    { t: mesures(3), x: -6, y: 28, dist: 220, tour: -10, haut: 5 },
  ],
  secousses: [DECOLLE + VOL, DECOLLE + VOL + RETARD],
  sons: [
    [PLONGE, 'boost'],
    [DECOLLE, 'ollie'],
    [DECOLLE + VOL, 'chute'],
    [DECOLLE + VOL + RETARD, 'paf'],
  ],
  mots: [],
};

const SE_REDRESSE = 0.95;
const REPLIQUE = 2.75;
const FIN_SILENCE = mesures(3);

/** Vingt mille personnes qui ne disent plus rien. */
const SILENCE: PlanPapier = {
  duree: FIN_SILENCE,
  musique: [{ genre: 'doute', mesures: 3 }],
  ferveur: 0,
  decors: [scene('big-one', -9)],
  pistes: [
    joue('mat', AU_SOL.mat[0], [0, REPLIQUE - 0.3], { x: 14, z: 6 }, { images: [AU_SOL.mat[1]] }),
    joue('mat', 'p8_etourdi', [REPLIQUE - 0.3, REPLIQUE], { x: 20, z: 6 }, { sens: -1 }),
    joue('mat', 'p8_montre', [REPLIQUE, FIN_SILENCE], { x: 20, z: 6 }, { boucle: true }),
    joue('mar-1', AU_SOL.mar1[0], [0, SE_REDRESSE], { x: 6, y: 12, z: 8 }, { images: [AU_SOL.mar1[1]] }),
    bouge(
      'mar-1',
      'p8_rate_vol',
      [SE_REDRESSE, SE_REDRESSE + 0.25],
      [
        { t: SE_REDRESSE, x: 6, y: 12, z: 8 },
        { t: SE_REDRESSE + 0.25, x: -30, y: 0, z: 10, arc: 6 },
      ],
    ),
    joue('mar-1', AU_SOL.mar1[0], [SE_REDRESSE + 0.25, FIN_SILENCE], { x: -30, z: 10 }),
  ],
  camera: [
    { t: 0, x: 4, y: 70, dist: 420, tour: -8, haut: 12 },
    { t: SE_REDRESSE, x: 2, y: 26, dist: 170, tour: -2, haut: 6, f: 'lineaire' },
    { t: FIN_SILENCE, x: 0, y: 29, dist: 145, tour: 6, haut: 3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mar-1', 'C’EST FICHU, POUR LE MILLION ?', SE_REDRESSE, REPLIQUE),
    ...dit('mat', 'REGARDE-LES.', REPLIQUE, FIN_SILENCE),
  ],
};

const FOU_RIRE: PlanPapier = {
  duree: mesures(2),
  musique: [{ genre: 'refrain', mesures: 2 }],
  ferveur: 1,
  raccord: true,
  decors: [scene('big-one', -9)],
  pistes: [
    joue('mat', 'p8_rire', [0, mesures(2)], { x: 20, z: 6 }, { sens: -1, boucle: true }),
    joue('mar-1', 'p8_rate_rire', [0, mesures(2)], { x: -30, z: 10 }, { boucle: true }),
  ],
  camera: [
    { t: 0, x: 0, y: 29, dist: 145, tour: 6, haut: 3 },
    { t: 1, x: 0, y: 30, dist: 135, tour: -4, haut: 1, f: 'lineaire' },
    { t: mesures(2), x: 0, y: 62, dist: 380, tour: -16, haut: 6 },
  ],
  sons: [[0.05, 'acclamation']],
  mots: [...dit('mar-1', 'NORA SERAIT FIÈRE.', 0.3, mesures(2))],
};

export const FILM_BIG_ONE: FilmPapier = {
  ton: -1,
  plans: [VUES, ARRIVEE, VICTOR, SAUT, SILENCE, FOU_RIRE, check({ lieu: 'big-one', gestes: 6, video: 6 })],
};
