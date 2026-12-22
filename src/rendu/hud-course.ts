/* À plusieurs, pendant la partie : le classement en direct, à droite sous le bouton Pause. En tricks, les
   points de chacun ; en chrono, l'ordre sur la piste. */
import { echelleInterface } from './pixels';
import { ecrisTexte } from './police';
import { type Cadre, repereEcran } from './vue';

export interface Concurrent {
  nom: string;
  moi: boolean;
  /** affiché après le nom (points), vide en chrono */
  detail: string;
}

const ENCRE = '#1a1020';
const CREME = '#ffecb2';
const OR = '#ffd84a';
/** sous le bouton Pause (en pixels d'interface) */
const HAUT = 62;
const PAS = 10;

export function dessineCourse(c: Cadre, joueurs: readonly Concurrent[]): void {
  repereEcran(c);
  const k = echelleInterface(c.largeur, c.hauteur);
  joueurs.forEach((j, i) => {
    const texte = `${i + 1}. ${j.nom}${j.detail ? ` ${j.detail}` : ''}`;
    const y = (HAUT + i * PAS) * k;
    ecrisTexte(c.ctx, texte, c.largeur - 7 * k, y, k, j.moi ? OR : CREME, 'droite', ENCRE);
  });
}
