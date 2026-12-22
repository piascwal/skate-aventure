/* La bande son des films : un morceau punk rock à cuivres, original, écrit mesure par mesure. Chaque plan d'un film
   demande un genre (calme, ska, refrain…) et dure un nombre entier de mesures : la musique change donc pile avec
   l'image. Calcul pur : la partition est une liste de notes, jouée par src/moteur/orchestre. */

export type GenreMusique = 'calme' | 'ska' | 'doute' | 'montee' | 'refrain' | 'envol' | 'final';

export type Instrument =
  | 'claire'
  | 'saturee'
  | 'etouffee'
  | 'contretemps'
  | 'basse'
  | 'trompette'
  | 'trombone'
  | 'grosse-caisse'
  | 'caisse-claire'
  | 'charley'
  | 'charley-ouvert'
  | 'cymbale'
  | 'tom'
  | 'baguette';

export interface NoteMusique {
  /** début et durée, en secondes */
  t: number;
  duree: number;
  instrument: Instrument;
  /** numéro MIDI (69 : la à 440 Hz) ; 0 pour la batterie, sauf les toms */
  note: number;
  /** 0 à 1 */
  force: number;
}

export interface Section {
  genre: GenreMusique;
  mesures: number;
}

export const TEMPO = 180;
export const TEMPS = 60 / TEMPO;
export const MESURE = 4 * TEMPS;
const CROCHE = TEMPS / 2;

/** Durée de n mesures : à utiliser pour la durée des plans. */
export const mesures = (n: number): number => n * MESURE;

/** Accords, en demi-tons au-dessus de ré, avec leur tierce (3 : mineur, 4 : majeur). */
interface Accord {
  base: number;
  tierce: 3 | 4;
}
const RE: Accord = { base: 0, tierce: 4 };
const MI: Accord = { base: 2, tierce: 3 };
const FA: Accord = { base: 4, tierce: 3 };
const SOL: Accord = { base: 5, tierce: 4 };
const LA: Accord = { base: 7, tierce: 4 };
const SI: Accord = { base: 9, tierce: 3 };

const GRILLES: Record<GenreMusique, readonly Accord[]> = {
  calme: [SI, SOL, RE, LA],
  ska: [RE, SI, MI, LA],
  doute: [SI, FA, SOL, LA],
  montee: [SOL, LA],
  refrain: [RE, LA, SI, SOL, RE, FA, SOL, LA],
  envol: [SOL, LA, SI, LA],
  final: [SOL, LA, RE, RE],
};

/** Mélodies : une case par croche, en demi-tons au-dessus du ré aigu ; `.` silence, `-` note tenue. */
const MELODIES: Partial<Record<GenreMusique, readonly string[]>> = {
  ska: ['. . . . . . . .', '. . . . . . . .', '. . . . 5 . 4 2', '-1 . 2 . 7 - . .'],
  refrain: [
    '4 . 4 7 - 4 2 0',
    '2 - . -1 - 2 - .',
    '0 . 0 4 - 0 -1 -3',
    '-3 - 0 - 5 - 4 2',
    '7 . 7 4 - 7 9 7',
    '7 - 4 - -1 - 2 4',
    '5 - 4 - 2 - 0 -3',
    '-1 - 2 - 7 - - -',
  ],
  envol: ['5 - - - 9 - - -', '7 - - - 11 - - -', '12 - - 11 - - 9 -', '7 - 9 - 11 - - -'],
  final: ['5 . 5 9 - 7 5 4', '2 . 2 7 - 9 11 -', '12 - - - - - - -', '- - - - - - . .'],
};

const RE_GRAVE = 38;
const RE_BASSE = 26;
const RE_MEDIUM = 62;
const RE_AIGU = 74;

type Pose = (instrument: Instrument, croche: number, note?: number, force?: number, croches?: number) => void;

interface Contexte {
  pose: Pose;
  a: Accord;
  /** numéro de la mesure dans la section, et mesures restantes après elle */
  i: number;
  reste: number;
}

const CROCHES = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/** Accord de puissance (fondamentale, quinte, octave), tenu sur `croches`. */
function puissance({ pose, a }: Contexte, c: number, croches: number, force = 0.9): void {
  // sous le ré grave la corde n'existe plus ; au-delà du la, on redescend d'une octave
  const base = RE_GRAVE + a.base;
  for (const n of [0, 7, 12]) pose('saturee', c, base + n, force, croches);
}

function calme(x: Contexte): void {
  const { pose, a, i } = x;
  const arpege = [0, 7, 12, 12 + a.tierce, 19, 12 + a.tierce, 12, 7];
  for (const c of CROCHES) pose('claire', c, RE_GRAVE + 12 + a.base + arpege[c]!, c ? 0.55 : 0.75, 5);
  if (i > 0) pose('basse', 0, RE_BASSE + a.base, 0.6, 8);
  if (i > 1) for (const c of [2, 6]) pose('baguette', c, 0, 0.35);
}

/** Couplet ska : guitare à contretemps, basse qui marche, caisse claire au troisième temps. */
function ska(x: Contexte): void {
  const { pose, a, i, reste } = x;
  for (const c of [1, 3, 5, 7])
    for (const n of [0, a.tierce, 7]) pose('contretemps', c, RE_MEDIUM + a.base + n, c === 7 ? 0.7 : 0.9);
  const marche = [0, a.tierce, 7, a.tierce === 3 ? 10 : 9];
  marche.forEach((n, k) => pose('basse', k * 2, RE_BASSE + a.base + n, 0.85, 1.8));
  if (i === 0) pose('cymbale', 0, 0, 0.5);
  for (const c of [0, 5]) pose('grosse-caisse', c, 0, 0.8);
  pose('caisse-claire', 4, 0, 0.85);
  for (const c of CROCHES) pose('charley', c, 0, c % 2 ? 0.6 : 0.3);
  if (reste === 0) roulement(pose, 6);
}

/** Doute : la batterie se tait presque, la basse et une guitare étouffée retiennent leur souffle. */
function doute({ pose, a, i }: Contexte): void {
  for (const c of CROCHES) pose('basse', c, RE_BASSE + a.base, 0.5 + 0.03 * c, 0.8);
  for (const c of [0, 3, 6]) pose('etouffee', c, RE_GRAVE + a.base, 0.5);
  if (i > 0) for (const c of [1, 3, 5, 7]) pose('charley', c, 0, 0.35);
  pose('baguette', 4, 0, 0.45);
}

/** Montée : tout le monde martèle de plus en plus fort, puis le silence, juste avant le refrain. */
function montee({ pose, a, i, reste }: Contexte): void {
  const total = i + reste + 1;
  for (const c of CROCHES) {
    if (reste === 0 && c >= 7) return;
    const f = 0.45 + (0.5 * (i + c / 8)) / total;
    for (const n of [0, 7]) pose('etouffee', c, RE_GRAVE + a.base + n, f);
    pose('basse', c, RE_BASSE + a.base, f, 0.8);
    if (reste > 0) pose(c % 2 ? 'caisse-claire' : 'grosse-caisse', c, 0, f * 0.6);
    else for (const d of [0, 0.5]) pose('caisse-claire', c + d, 0, f * (d ? 0.6 : 0.85));
  }
}

/** Refrain : guitares ouvertes, basse en croches, batterie punk (grosse caisse au temps, claire au contretemps). */
function refrain(x: Contexte): void {
  const { pose, a, i, reste } = x;
  puissance(x, 0, 3);
  puissance(x, 3, 3, 0.85);
  puissance(x, 6, 2, 0.8);
  for (const c of CROCHES) pose('basse', c, RE_BASSE + a.base, c % 2 ? 0.75 : 0.9, 0.9);
  if (i % 4 === 0) pose('cymbale', 0, 0, 0.9);
  const fin = reste === 0 ? 4 : 8;
  for (const c of CROCHES) {
    if (c >= fin) break;
    pose(c % 2 ? 'caisse-claire' : 'grosse-caisse', c, 0, c % 2 ? 0.85 : 0.95);
    if (c % 2 === 0) pose('charley-ouvert', c, 0, 0.5);
  }
  if (reste === 0) roulement(pose, 4);
}

/** Envol : la batterie passe à la moitié de sa vitesse, les accords planent, les cuivres montent. */
function envol(x: Contexte): void {
  const { pose, a, reste } = x;
  puissance(x, 0, 8, 1);
  for (const c of [0, 2, 4, 6]) pose('basse', c, RE_BASSE + a.base + (c === 6 ? 7 : 0), 0.9, 1.9);
  pose('cymbale', 0, 0, 0.9);
  for (const c of [0, 3]) pose('grosse-caisse', c, 0, 1);
  pose('caisse-claire', 4, 0, 1);
  for (const c of [2, 6]) pose('charley-ouvert', c, 0, 0.6);
  if (reste === 0) roulement(pose, 5);
}

/** Final : une dernière charge, puis un accord qu'on laisse sonner. */
function final(x: Contexte): void {
  if (x.reste > 1) return refrain({ ...x, reste: 9 });
  if (x.reste === 0) return;
  const { pose, a } = x;
  puissance(x, 0, 16, 1);
  pose('basse', 0, RE_BASSE + a.base, 1, 15);
  for (const n of [0, a.tierce, 7]) pose('claire', 0.2 * n, RE_MEDIUM + a.base + n, 0.6, 14);
  pose('cymbale', 0, 0, 1);
  pose('grosse-caisse', 0, 0, 1);
  pose('caisse-claire', 0, 0, 1);
}

/** Descente de toms jusqu'à la fin de la mesure. */
function roulement(pose: Pose, depuis: number): void {
  const pas = (8 - depuis) * 2;
  for (let k = 0; k < pas; k++) {
    const u = k / pas;
    if (u < 0.35) pose('caisse-claire', depuis + k / 2, 0, 0.7 + 0.2 * u);
    else pose('tom', depuis + k / 2, u < 0.7 ? 50 : 43, 0.9);
  }
}

const JOUE: Record<GenreMusique, (x: Contexte) => void> = {
  calme,
  ska,
  doute,
  montee,
  refrain,
  envol,
  final,
};

/** Mélodie d'une section : trompette, et trombone une octave plus bas. Les tenues passent les barres de mesure. */
function cuivres(s: Section, pose: Pose): void {
  const lignes = MELODIES[s.genre];
  if (!lignes) return;
  const cases = Array.from({ length: s.mesures }, (_, i) => lignes[i % lignes.length]!.split(' ')).flat();
  cases.forEach((x, c) => {
    if (x === '.' || x === '-') return;
    let longueur = 1;
    while (cases[c + longueur] === '-') longueur++;
    const note = RE_AIGU + Number(x);
    const force = c % 8 === 0 ? 0.95 : 0.8;
    pose('trompette', c, note, force, longueur * 0.92);
    pose('trombone', c, note - 12, force * 0.8, longueur * 0.92);
  });
}

/** Toutes les notes d'un morceau, section après section. `ton` : décalage en demi-tons. */
export function partition(sections: readonly Section[], ton = 0): NoteMusique[] {
  const notes: NoteMusique[] = [];
  let mesure = 0;
  for (const s of sections) {
    const poseA =
      (debut: number): Pose =>
      (instrument, croche, note = 0, force = 0.8, croches = 0.6) =>
        void notes.push({
          t: debut + croche * CROCHE,
          duree: croches * CROCHE,
          instrument,
          note: note && instrument !== 'tom' ? note + ton : note,
          force: Math.min(1, force),
        });
    const grille = GRILLES[s.genre];
    for (let i = 0; i < s.mesures; i++) {
      const reste = s.mesures - 1 - i;
      // le final garde ses deux derniers accords, même s'il est plus court que sa grille
      const place = s.genre === 'final' ? Math.max(0, grille.length - 1 - reste) : i % grille.length;
      JOUE[s.genre]({ pose: poseA((mesure + i) * MESURE), a: grille[place]!, i, reste });
    }
    cuivres(s, poseA(mesure * MESURE));
    mesure += s.mesures;
  }
  return notes.sort((a, b) => a.t - b.t);
}
