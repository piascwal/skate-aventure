/* Petites phrases pour écrire un film « livre animé » : un acteur qui joue sur place, qui roule, un mot qui
   claque, une légende. */
import { type Mot } from '../clip';
import { decoupe } from '../recits';
import { LEGENDES, type QuiLegende } from './legendes';
import { type ClePapier, type PistePapier, type QuiPapier, type Saut } from './types';

const ENCRE = '#1a1a24';
const RECIT = '#fff2d6';
type QuiParle = QuiPapier | QuiLegende;
const VOIX: Record<QuiParle, { nom: string; couleur: string }> = {
  mat: { nom: 'MAT', couleur: '#ff9a6a' },
  'mar-1': { nom: 'MAR-1', couleur: '#7ad0ff' },
  ...LEGENDES,
};
const TAILLE = 1.6;
/** hauteur des deux lignes, depuis le bas de l'image */
const Y_LEGENDE = { seule: -17, premiere: -23.5 };
const INTERLIGNE = 13;
/** la bande du bas tient deux lignes : au-delà, la réplique continue sur un deuxième carton */
const LIGNES_PAR_CARTON = 2;
const LETTRES_PAR_SECONDE = 45;
/** même un carton très court reste un moment à l'écran : comme s'il avait ces lettres en plus */
const LETTRES_DE_BASE = 25;
const LARGEUR_GROS = 280;

/** Un carton : une ou deux lignes, écrites lettre à lettre l'une après l'autre. */
function carton(lignes: readonly string[], couleur: string, debut: number, fin: number): Mot[] {
  let t = debut;
  return lignes.map((texte, i) => {
    const mot: Mot = {
      texte,
      debut: t,
      fin,
      x: 0,
      y: (lignes.length > 1 ? Y_LEGENDE.premiere : Y_LEGENDE.seule) + i * INTERLIGNE,
      enBas: true,
      taille: TAILLE,
      entree: 'machine',
      cadence: LETTRES_PAR_SECONDE,
      couleur,
      ombre: ENCRE,
    };
    t += texte.length / LETTRES_PAR_SECONDE;
    return mot;
  });
}

/** Légende en bas de l'image. Trop longue, elle se partage le temps en plusieurs cartons, selon leur longueur. */
export function dit(qui: QuiParle | 'recit', texte: string, debut: number, fin: number): Mot[] {
  const lignes = decoupe(qui === 'recit' ? texte : `${VOIX[qui].nom} : ${texte}`);
  const cartons: string[][] = [];
  for (let i = 0; i < lignes.length; i += LIGNES_PAR_CARTON)
    cartons.push(lignes.slice(i, i + LIGNES_PAR_CARTON));
  const poids = cartons.map((c) => c.join('').length + LETTRES_DE_BASE);
  const total = poids.reduce((a, b) => a + b, 0);
  let t = debut;
  return cartons.flatMap((c, i) => {
    const de = t;
    t += ((fin - debut) * poids[i]!) / total;
    return carton(c, qui === 'recit' ? RECIT : VOIX[qui].couleur, de, t);
  });
}

/** Gros mot qui claque en haut de l'image ; les mots longs rétrécissent pour tenir. */
export const claque = (texte: string, debut: number, fin: number, place: Partial<Mot> = {}): Mot => ({
  texte,
  debut,
  fin,
  x: 0,
  y: -70,
  taille: Math.min(4, LARGEUR_GROS / (texte.length * 6)),
  entree: 'claque',
  couleur: '#ffd84a',
  ombre: ENCRE,
  ...place,
});

const PRESENTATION = 1.9;

/** Une légende entre en scène : son nom, et ce qu'on dit d'elle. */
export function presente(qui: QuiLegende, t: number): Mot[] {
  const { nom, titre, couleur } = LEGENDES[qui];
  return [
    claque(nom, t + 0.1, t + PRESENTATION, { couleur }),
    claque(titre, t + 0.35, t + PRESENTATION, { y: -46, taille: 1.5, couleur: '#fff2d6' }),
  ];
}

/** Un acteur joue une animation sur place. */
export const joue = (
  qui: QuiPapier,
  anim: string,
  [debut, fin]: readonly [number, number],
  place: Omit<ClePapier, 't'>,
  extra: Partial<PistePapier> = {},
): PistePapier => ({ qui, anim, debut, fin, cles: [{ t: debut, ...place }], ...extra });

/** Un acteur joue une animation en se déplaçant d'une clé à l'autre. */
export const bouge = (
  qui: QuiPapier,
  anim: string,
  [debut, fin]: readonly [number, number],
  cles: readonly ClePapier[],
  extra: Partial<PistePapier> = {},
): PistePapier => ({ qui, anim, debut, fin, cles, ...extra });

/** Un acteur roule vers la droite à vitesse constante, et saute aux instants donnés. */
export function roule(
  qui: QuiPapier,
  [debut, fin]: readonly [number, number],
  { x, z, vitesse }: { x: number; z: number; vitesse: number },
  sauts: readonly Saut[],
): PistePapier[] {
  const xA = (t: number) => x + (t - debut) * vitesse;
  const pistes: PistePapier[] = [];
  let t = debut;
  const avance = (anim: string, jusque: number, arc = 0) => {
    const vers = Math.min(jusque, fin);
    if (vers <= t) return;
    pistes.push(
      bouge(
        qui,
        anim,
        [t, vers],
        [
          { t, x: xA(t), z },
          { t: vers, x: xA(vers), z, arc },
        ],
      ),
    );
    t = vers;
  };
  for (const s of sauts) {
    avance('p8_sk_pousse', s.t);
    avance(s.anim, s.t + s.duree, s.hauteur);
    avance('p8_sk_reception', s.t + s.duree + 0.2);
  }
  avance('p8_sk_roule', fin);
  return pistes;
}
