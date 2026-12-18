/* Déroulé d'un chapitre : la réplique en cours s'écrit lettre à lettre ; un appui finit la phrase,
   un second passe à la suivante. Logique pure (aucun dessin). */
import { type Chapitre, type Replique } from './scenario';

/** lettres écrites par seconde */
const VITESSE_TEXTE = 38;
/** le titre du chapitre reste affiché ce temps avant la première réplique */
export const DUREE_TITRE = 1.6;

export interface Cinematique {
  chapitre: Chapitre;
  index: number;
  /** temps depuis le début de la réplique en cours (ou du titre, si index < 0) */
  temps: number;
  /** temps total écoulé */
  horloge: number;
  fini: boolean;
}

export const creeCinematique = (chapitre: Chapitre): Cinematique => ({
  chapitre,
  index: chapitre.titre ? -1 : 0,
  temps: 0,
  horloge: 0,
  fini: chapitre.repliques.length === 0,
});

export const repliqueEnCours = (c: Cinematique): Replique | null => c.chapitre.repliques[c.index] ?? null;

export function lettresVisibles(c: Cinematique): number {
  const r = repliqueEnCours(c);
  if (!r) return 0;
  return Math.min(r.texte.length, Math.floor(c.temps * VITESSE_TEXTE));
}

export function avanceCinematique(c: Cinematique, dt: number): void {
  c.temps += dt;
  c.horloge += dt;
  if (c.index < 0 && c.temps >= DUREE_TITRE) passe(c);
}

function passe(c: Cinematique): void {
  c.index++;
  c.temps = 0;
  if (c.index >= c.chapitre.repliques.length) c.fini = true;
}

/** Appui du joueur : finit d'écrire la phrase, ou passe à la suivante. */
export function suivante(c: Cinematique): void {
  const r = repliqueEnCours(c);
  if (c.index < 0 || !r) return passe(c);
  if (lettresVisibles(c) < r.texte.length) c.temps = r.texte.length / VITESSE_TEXTE + 0.01;
  else passe(c);
}
