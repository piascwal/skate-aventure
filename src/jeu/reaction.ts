/* Celui qui filme n'est pas une caméra sur roulettes : il s'emballe quand l'autre pose un beau combo, il sursaute ou il
   a peur quand il tombe, puis il se moque un peu (c'est dans la boîte !). Règles pures, sans dessin. */
import { type Partie } from './partie';
import { TRICKS } from './reglages';

export type GenreReaction = 'content' | 'respect' | 'fou' | 'surpris' | 'peur' | 'moque';

export const REACTION = {
  /** combo encaissé d'au moins autant de points : content ; au-delà de `TRICKS.grosCombo` : il devient fou */
  beauCombo: 350,
  duree: { content: 1.5, respect: 1.4, fou: 2, surpris: 0.8, peur: 0.9, moque: 1.7 },
  /** un beau combo sans être énorme : parfois juste un pouce levé (chance) */
  chanceRespect: 0.4,
  /** après la frayeur, il se moque (chance) */
  chanceMoque: 0.75,
} as const;

/** Ce qu'il dit : court, entre bons potes. */
export const REPLIQUES: Readonly<Record<GenreReaction, readonly string[]>> = {
  content: ['YEAH !', 'PROPRE !', 'DANS LA BOÎTE !', 'JOLI !'],
  respect: ['RESPECT !', 'LA CLASSE !', 'PAS MAL !'],
  fou: ['ÉNORME !', 'MAIS NON ?!', 'LÉGENDAIRE !'],
  surpris: ['OH !', 'OUPS !', 'AÏE !'],
  peur: ['OUH LÀ !', 'ÇA VA ?!', 'ATTENTION !'],
  moque: ['HA HA HA !', 'C’EST FILMÉ !', 'JE LA GARDE !'],
};

export interface Reaction {
  genre: GenreReaction;
  texte: string;
  temps: number;
}

export interface EtatReaction {
  courante: Reaction | null;
  /** score et chute du joueur à l'image d'avant */
  score: number;
  tombe: boolean;
  tire: () => number;
}

export const creeReaction = (tire: () => number = Math.random): EtatReaction => ({
  courante: null,
  score: 0,
  tombe: false,
  tire,
});

function reagit(e: EtatReaction, genre: GenreReaction): void {
  const textes = REPLIQUES[genre];
  const texte = textes[Math.min(textes.length - 1, Math.floor(e.tire() * textes.length))]!;
  e.courante = { genre, texte, temps: 0 };
}

const FRAYEURS: readonly GenreReaction[] = ['surpris', 'peur'];

/** À appeler après la partie, tant que ses sons sont là (`perte` : tombé dans un trou). */
export function majReaction(e: EtatReaction, p: Partie, dt: number): void {
  const gagne = p.score - e.score;
  const tombe = p.skateur.chute > 0 || p.sons.includes('perte');
  const debut = tombe && !e.tombe;
  e.score = p.score;
  e.tombe = tombe;
  if (debut) return reagit(e, e.tire() < 0.5 ? 'surpris' : 'peur');
  if (gagne >= TRICKS.grosCombo) return reagit(e, 'fou');
  if (gagne >= REACTION.beauCombo)
    return reagit(e, e.tire() < 1 - REACTION.chanceRespect ? 'content' : 'respect');
  const r = e.courante;
  if (!r) return;
  r.temps += dt;
  if (r.temps < REACTION.duree[r.genre]) return;
  e.courante = null;
  if (FRAYEURS.includes(r.genre) && e.tire() < REACTION.chanceMoque) reagit(e, 'moque');
}
