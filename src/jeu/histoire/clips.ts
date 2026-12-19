/* Les films entre les niveaux : titre du niveau qui claque, trois cases de BD où le personnage enchaîne
   ses figures, puis gros plan sur l'élan avant le départ. Tout est écrit pour « le joueur » : le même
   film marche avec n'importe quel personnage qui a les planches de skate 8 bits. */
import { type Rang } from '../sequences';
import { type CaseBd, type Clip, type Fond, type Mot, type Piste, type Plan } from './clip';

type Couleurs = readonly [string, string, string];

/** Couleurs de chaque niveau : fond, motif, accent (la dernière sert aussi au film final). */
const TEINTES: readonly Couleurs[] = [
  ['#3b2a5e', '#f6965e', '#ffd84a'],
  ['#1f4f8f', '#7dbcf6', '#ffd84a'],
  ['#0c1230', '#4ab0ff', '#ff5a4a'],
  ['#4a6a98', '#e8f4ff', '#ff5a4a'],
];
const OR: Couleurs = ['#6a2a1a', '#ffb43a', '#fff2a0'];
const ENCRE = '#1a1a24';
const CREME = '#fff2d6';

const teinte = (n: number): Couleurs => TEINTES[Math.min(TEINTES.length, Math.max(1, n)) - 1]!;
const fond = (genre: Fond['genre'], couleurs: Couleurs): Fond => ({ genre, couleurs });

const mot = (texte: string, debut: number, fin: number, place: Partial<Mot> = {}): Mot => ({
  texte,
  debut,
  fin,
  x: 0,
  y: 0,
  taille: 5,
  entree: 'claque',
  couleur: CREME,
  ombre: ENCRE,
  ...place,
});

const joueur = (
  anim: string,
  debut: number,
  fin: number,
  cles: Piste['cles'],
  extra: Partial<Piste> = {},
) => ({
  qui: 'joueur',
  anim,
  debut,
  fin,
  cles,
  ...extra,
});

/** Plan 1 : il arrive en poussant, le numéro et le nom du niveau claquent. */
function planTitre(n: number, nom: string, c: Couleurs): Plan {
  return {
    duree: 2,
    fond: fond('vitesse', c),
    pistes: [
      joueur('p8_sk_pousse', 0, 0.9, [
        { t: 0, x: -260, y: 55, e: 1.6 },
        { t: 0.9, x: -90, y: 55, e: 1.6, f: 'sortie' },
      ]),
      joueur('p8_sk_ollie', 0.9, 2, [
        { t: 0.9, x: -90, y: 55, e: 1.6 },
        { t: 1.25, x: -60, y: 20, e: 1.6, a: -8, f: 'sortie' },
        { t: 1.6, x: -30, y: 55, e: 1.6, f: 'entree' },
        { t: 2, x: -10, y: 55, e: 1.6 },
      ]),
    ],
    mots: [
      mot(`NIVEAU ${n}`, 0.35, 2, { x: 55, y: -50, taille: 4, couleur: c[2] }),
      mot(nom, 0.6, 2, { x: 55, y: -18, taille: 3, entree: 'glisse' }),
    ],
    secousses: [0.35],
  };
}

/** Une case de BD en biais, du haut au bas de l'écran. */
function caseBd(i: number, debut: number, c: Couleurs): CaseBd {
  const x0 = -200 + i * 133;
  const biais = 18;
  return {
    points: [
      [x0 + biais, -110],
      [x0 + 133 + biais, -110],
      [x0 + 133 - biais, 110],
      [x0 - biais, 110],
    ],
    debut,
    fond: fond(i === 1 ? 'rayons' : 'trame', i === 1 ? [c[1], c[2], c[0]] : c),
  };
}

const FIGURES: readonly { anim: string; nom: string; saut: number }[] = [
  { anim: 'p8_sk_kickflip', nom: 'FLIP !', saut: 50 },
  { anim: 'p8_sk_indy', nom: 'GRAB !', saut: 60 },
  { anim: 'p8_sk_5050', nom: 'SLIDE !', saut: 0 },
];

/** Plan 2 : trois cases de BD, une figure par case. */
function planFigures(c: Couleurs): Plan {
  const pistes: Piste[] = FIGURES.map((f, i) => {
    const x = -133 + i * 133;
    const debut = 0.15 + i * 0.35;
    return joueur(
      f.anim,
      debut,
      2.4,
      [
        { t: debut, x: x - 40, y: 60, e: 1.5 },
        { t: debut + 0.4, x, y: 60 - f.saut, e: 1.5, f: 'sortie' },
        { t: 2.4, x: x + 20, y: 50 - f.saut, e: 1.5 },
      ],
      { boucle: true, cadre: i },
    );
  });
  return {
    duree: 2.4,
    fond: fond('uni', [ENCRE, ENCRE, ENCRE]),
    cases: [0, 1, 2].map((i) => caseBd(i, i * 0.35, c)),
    pistes,
    mots: FIGURES.map((f, i) =>
      mot(f.nom, 0.4 + i * 0.35, 2.4, { x: -140 + i * 133, y: -78, taille: 2, couleur: c[2] }),
    ),
    secousses: [0, 0.35, 0.7].map((t) => t + 0.4),
  };
}

/** Plan 3 : gros plan sur l'élan, puis il part en trombe. */
function planElan(c: Couleurs, revanche: boolean): Plan {
  const pose = { x: 0, y: 75, e: 3 };
  return {
    duree: 2.3,
    fond: fond('rayons', c),
    pistes: [
      joueur('p8_sk_elan_debut', 0, 0.22, [{ t: 0, ...pose }]),
      joueur('p8_sk_elan', 0.22, 1.5, [{ t: 0.22, ...pose }]),
      joueur('p8_sk_depart', 1.5, 2.3, [
        { t: 1.5, ...pose },
        { t: 2.1, x: 520, y: 75, e: 3.4, f: 'entree' },
      ]),
    ],
    mots: [
      mot(revanche ? 'REVANCHE !' : 'PRÊT ?', 0.3, 1.5, { y: -62, taille: 4, couleur: c[2] }),
      mot('GO !', 1.5, 2.3, { y: -45, taille: 8, couleur: c[2] }),
    ],
    secousses: [0.3, 0.8, 1.5],
    flashs: [1.5],
  };
}

const bon = (r: Rang | null): boolean => r === 'S' || r === 'A';

/** Film joué avant le niveau `n` (rang : celui obtenu au niveau précédent, s'il y en a un). */
export function clipAvant(n: number, nom: string, rangPrecedent: Rang | null): Clip {
  const c = teinte(n);
  const revanche = rangPrecedent !== null && !bon(rangPrecedent);
  return { plans: [planTitre(n, nom, c), planFigures(c), planElan(c, revanche)] };
}

/** Film final, après le dernier niveau : la fête si le rang est bon, sinon la promesse de revenir. */
export function clipFinal(rang: Rang | null): Clip {
  const gagne = bon(rang);
  const c = gagne ? OR : teinte(TEINTES.length);
  const centre = { x: 0, y: 70, e: 2.6 };
  return {
    plans: [
      {
        duree: 3,
        fond: fond(gagne ? 'rayons' : 'trame', c),
        pistes: [
          joueur(gagne ? 'p8_sk_fete' : 'p8_tristesse', 0, 1.4, [{ t: 0, ...centre }], { boucle: true }),
          joueur(gagne ? 'p8_victoire' : 'p8_fierte', 1.4, 3, [{ t: 1.4, ...centre }], { boucle: true }),
        ],
        mots: [
          mot(gagne ? 'CHAMPION !' : 'PRESQUE…', 0.3, 3, { y: -62, taille: 4, couleur: c[2] }),
          mot(gagne ? 'LE GRAND CONTEST' : 'L’AN PROCHAIN', 1.4, 3, { y: -35, taille: 3, entree: 'machine' }),
        ],
        secousses: [0.3],
        flashs: gagne ? [0.3, 1.4] : [],
      },
    ],
  };
}

/** Animations demandées par tous les films (pour vérifier la banque). */
export const CLIPS_POUR_TESTS = (): Clip[] => [
  clipAvant(1, 'LE PORT', null),
  clipAvant(2, 'LA VILLE', 'C'),
  clipFinal('S'),
  clipFinal('C'),
];
