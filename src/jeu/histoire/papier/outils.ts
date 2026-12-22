/* Petites phrases pour écrire un film « livre animé » : un acteur qui joue sur place, qui roule, un mot qui
   claque, une légende. */
import { type Mot } from '../clip';
import { decoupe } from '../recits';
import { type ClePapier, type PistePapier, type QuiPapier } from './types';

const ENCRE = '#1a1a24';
const COULEURS: Record<QuiPapier | 'recit', string> = {
  mat: '#ff9a6a',
  'mar-1': '#7ad0ff',
  recit: '#fff2d6',
};
const NOMS: Record<QuiPapier, string> = { mat: 'MAT', 'mar-1': 'MAR-1' };
const TAILLE = 1.6;
/** hauteur des deux lignes, depuis le bas de l'image */
const Y_LEGENDE = { seule: -15, premiere: -21.5 };
const INTERLIGNE = 13;
/** la deuxième ligne attend que la première soit écrite */
const LETTRES_PAR_SECONDE = 28;
const LARGEUR_GROS = 280;

/** Légende en bas de l'image, écrite lettre à lettre. */
export function dit(qui: QuiPapier | 'recit', texte: string, debut: number, fin: number): Mot[] {
  const lignes = decoupe(qui === 'recit' ? texte : `${NOMS[qui]} : ${texte}`);
  let t = debut;
  return lignes.map((l, i) => {
    const mot: Mot = {
      texte: l,
      debut: t,
      fin,
      x: 0,
      y: (lignes.length > 1 ? Y_LEGENDE.premiere : Y_LEGENDE.seule) + i * INTERLIGNE,
      enBas: true,
      taille: TAILLE,
      entree: 'machine',
      couleur: COULEURS[qui],
      ombre: ENCRE,
    };
    t += l.length / LETTRES_PAR_SECONDE;
    return mot;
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

export interface Saut {
  /** instant du saut */
  t: number;
  duree: number;
  hauteur: number;
  anim: string;
}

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
  const avance = (anim: string, vers: number, arc = 0) => {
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
