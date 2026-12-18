/* Certaines planches de la banque dessinent le personnage plus petit que les autres (même case, mais
   corps réduit) : on corrige l'échelle à l'affichage pour que le skateur garde toujours la même taille.
   Mesuré sur la largeur de la tête (72 px en roulant, 62 px dans l'ollie et la réception). */
const ECHELLES: Readonly<Record<string, number>> = {
  p8_sk_ollie: 72 / 62,
  p8_sk_reception: 72 / 62,
};

export const echelleGabarit = (anim: string): number => ECHELLES[anim] ?? 1;
