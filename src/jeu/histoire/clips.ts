/* Les films entre les niveaux : le récit avec la bande (recits.ts, chapitres-films.ts), puis le titre du
   niveau qui claque et un gros plan sur l'élan avant le départ. Tout est écrit pour « le joueur » : le
   même film marche avec n'importe quel personnage qui a les planches 8 bits. */
import { type Rang } from '../sequences';
import { type Clip, type Fond, type Mot, type Piste, type Plan } from './clip';
import { recitAvant, recitFinal } from './chapitres-films';
import { filmDuRecit } from './recits';

type Couleurs = readonly [string, string, string];

/** Couleurs de chaque niveau : fond, motif, accent (la dernière sert aussi au film final). */
const TEINTES: readonly Couleurs[] = [
  ['#3b2a5e', '#f6965e', '#ffd84a'],
  ['#2e1a34', '#ff8a3a', '#3ae0ff'],
  ['#1f4f8f', '#7dbcf6', '#ffd84a'],
  ['#1c86c0', '#ffe08a', '#ff5a8a'],
  ['#2f6a70', '#f8c8a8', '#d8482e'],
  ['#260f4c', '#c86aff', '#ffe14a'],
  ['#3a2a5e', '#ffd88a', '#ff3a6a'],
  ['#1c1c5a', '#a8568e', '#3ae0ff'],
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

/** Film joué avant le niveau `n` : le récit avec la bande, puis le titre du niveau et le départ. */
export function clipAvant(n: number, nom: string, rangPrecedent: Rang | null, nomJoueur = 'MAT'): Clip {
  const c = teinte(n);
  const revanche = rangPrecedent !== null && !bon(rangPrecedent);
  return filmDuRecit(recitAvant(n, rangPrecedent), c, nomJoueur, [
    planTitre(n, nom, c),
    planElan(c, revanche),
  ]);
}

/** Film final, après le dernier niveau : la fête si le rang est bon, sinon la promesse de revenir. */
export function clipFinal(rang: Rang | null, nomJoueur = 'MAT'): Clip {
  return filmDuRecit(recitFinal(rang), bon(rang) ? OR : teinte(TEINTES.length), nomJoueur, []);
}

/** Tous les films possibles (pour vérifier la banque). */
export const CLIPS_POUR_TESTS = (): Clip[] => [
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [
    clipAvant(n, 'NIVEAU', null),
    clipAvant(n, 'NIVEAU', 'S'),
    clipAvant(n, 'NIVEAU', 'C'),
  ]),
  clipFinal('S'),
  clipFinal('C'),
];
