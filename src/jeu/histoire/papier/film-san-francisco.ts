/* 5. San Francisco. On commence à y croire : reste la rue la plus raide du monde, et personne n'a de freins. */
import { Tortue } from '../../geometrie/tortue';
import { mesures } from '../../musique/partition';
import { bilan } from './bilan';
import { check } from './check';
import { gamelle, lecon } from './lecon';
import { claque, dit, presente } from './outils';
import { traversee } from './scenes';
import { type DecorPapier, type FilmPapier, type PlanPapier, type QuiPapier } from './types';

const VUES = bilan({
  video: 4,
  titre: 'VENICE BEACH',
  acquis: 'ON SAIT GLISSER',
  extrait: 'looping',
  stickers: ['port', 'hangar', 'ville', 'plage'],
  de: 21400,
  vers: 186000,
  commentaires: [
    { t: 0.6, de: 'MAMIE', texte: 'VOUS ÉTIEZ À L’ENVERS ?!' },
    { t: 1.8, de: 'SAM', texte: 'ET LA GRANDE RUE DE SAN FRANCISCO, SANS FREINER, AVEC JOE ?' },
  ],
});

const ARRIVEE = traversee({
  de: 'plage',
  vers: 'san-francisco',
  mesures: 3,
  genre: 'refrain',
  mene: 'mar-1',
  sauts: {
    mat: [{ t: 2, duree: 0.85, hauteur: 60, anim: 'p8_sk_method' }],
    mar1: [{ t: 1.8, duree: 0.85, hauteur: 62, anim: 'p8_sk_melon' }],
  },
  camera: [
    { t: 0, x: 0, y: 38, dist: 330, tour: 26, haut: 7 },
    { t: 2, x: 0, y: 42, dist: 350, tour: -4, haut: 2 },
    { t: mesures(3), x: 0, y: 66, dist: 430, tour: -24, haut: 10 },
  ],
  mots: [...dit('mar-1', 'IL A DIT « SANS FREINER » ?', 0.1, 2.1), claque('SAN FRANCISCO', 2.3, mesures(3))],
});

/** Trois pâtés de maisons, chacun plus bas que le précédent, avec un replat à chaque croisement. */
const COTE = new Tortue(-600, -330)
  .droit(700)
  .rejoint(480, -220, 60)
  .droit(110)
  .rejoint(970, -110, 60)
  .droit(110)
  .rejoint(1470, 0, 60)
  .droit(1100)
  .fin(0, 'sol');
const DECOR: DecorPapier = { lieu: 'san-francisco', x0: -900, x1: 2700, foule: null };
const DUO = ['mat', 'mar-1'] as const;
const HAUT = 680;
const [REPONSE, SECRET] = [1.4, 2.72];
/** Joe roule juste derrière eux */
const JOE = HAUT - 112;

/** Tout en haut, la ville à leurs pieds. */
const SOMMET: PlanPapier = {
  duree: mesures(4),
  musique: [
    { genre: 'calme', mesures: 3 },
    { genre: 'montee', mesures: 1 },
  ],
  decors: [DECOR],
  parcours: COTE,
  plein: true,
  figurants: [{ qui: 'joe', cles: [{ t: 0, s: JOE }], surPiste: true, roule: [[0, mesures(4)]] }],
  pistes: DUO.map((qui, i) => ({
    qui,
    anim: 'p8_sk_roule',
    debut: 0,
    fin: mesures(4),
    surPiste: true,
    images: [0],
    cles: [{ t: 0, s: HAUT - i * 52 }],
  })),
  camera: [
    { t: 0, x: 120, y: 390, dist: 420, tour: -34, haut: 10 },
    { t: 1.2, x: 62, y: 364, dist: 200, tour: -20, haut: 5 },
    { t: SECRET, x: 58, y: 362, dist: 175, tour: -8, haut: 3, f: 'lineaire' },
    { t: SECRET + 0.3, x: -10, y: 366, dist: 185, tour: 12, haut: 3, f: 'sortie' },
    { t: mesures(4), x: -4, y: 366, dist: 170, tour: 8, haut: 3, f: 'lineaire' },
  ],
  mots: [
    ...dit('mat', 'T’AS DES FREINS ?', 0.05, REPONSE),
    ...dit('mar-1', 'NON. ET TOI ?', REPONSE, SECRET),
    ...presente('joe', SECRET),
    ...dit('joe', 'FREINER ? REGARDEZ LOIN, PAS VOS PIEDS.', SECRET, mesures(4)),
  ],
};

const RATES = lecon({
  lieu: 'san-francisco',
  legende: 'joe',
  place: { x: 95, z: -30 },
  camera: { x: 20, y: 38, dist: 235 },
  rates: [
    { numero: 1, tombe: 0.75, pistes: gamelle('mat', 0.6, 0) },
    { numero: 6, tombe: 0.75, pistes: gamelle('mar-1', 0.6, 0) },
  ],
});

/** À chaque croisement, la rue s'arrête et eux non : [instant du décollage, abscisse], pour celui de devant. */
const VOLS = [
  { t: 0.85, s: 1010, fin: 1.45, vers: 1330, hauteur: 34 },
  { t: 1.85, s: 1560, fin: 2.55, vers: 1960, hauteur: 48 },
] as const;
const RETARD = 0.12;
const FIGURES: Record<QuiPapier, readonly string[]> = {
  mat: ['p8_sk_ollie', 'p8_sk_superman'],
  'mar-1': ['p8_sk_ollie', 'p8_sk_indy'],
};

function descend(qui: QuiPapier, retard: number) {
  let depuis = { t: 0, s: HAUT - retard * 430 };
  const pistes: PlanPapier['pistes'][number][] = [];
  const piste = (anim: string, t: number, s: number, arc = 0) => {
    const vers = { t, s, arc };
    pistes.push({ qui, anim, debut: depuis.t, fin: t, surPiste: true, cles: [depuis, vers] });
    depuis = { t, s };
  };
  VOLS.forEach((v, i) => {
    piste('p8_sk_roule', v.t + retard, v.s);
    piste(FIGURES[qui][i]!, v.fin + retard, v.vers, v.hauteur);
  });
  piste('p8_sk_roule', mesures(3), 2830 - retard * 620);
  return pistes;
}

const DESCENTE: PlanPapier = {
  duree: mesures(3),
  musique: [{ genre: 'envol', mesures: 3 }],
  viseur: 5,
  ferveur: 1,
  decors: [DECOR],
  parcours: COTE,
  plein: true,
  figurants: [
    {
      qui: 'joe',
      cles: [
        { t: 0, s: HAUT - 150 },
        { t: mesures(3), s: 2640 },
      ],
      surPiste: true,
      roule: [[0, mesures(3)]],
    },
  ],
  pistes: [...descend('mat', 0), ...descend('mar-1', RETARD)],
  suit: 'mat',
  camera: [
    { t: 0, x: 20, y: 150, dist: 300, tour: 36, haut: 6 },
    { t: 1.2, x: 10, y: 110, dist: 330, tour: 14, haut: 4 },
    { t: 2.3, x: 0, y: 66, dist: 330, tour: -10, haut: 2 },
    { t: mesures(3), x: -20, y: 34, dist: 270, tour: -34, haut: 5 },
  ],
  sons: [[0.1, 'boost'], ...VOLS.flatMap((v) => [[v.t, 'ollie'] as const, [v.fin, 'reception'] as const])],
  mots: [claque('ESSAI 20', 0.05, 1.4, { taille: 3, y: -48 })],
};

export const FILM_SAN_FRANCISCO: FilmPapier = {
  ton: 1,
  plans: [VUES, ARRIVEE, SOMMET, ...RATES, DESCENTE, check({ lieu: 'san-francisco', gestes: 5, video: 5 })],
};
