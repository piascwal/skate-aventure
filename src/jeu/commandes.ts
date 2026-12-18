/* Les commandes du jeu, décrites à un seul endroit : le clavier, les boutons tactiles et le menu
   Réglages > Commandes lisent tous cette liste. */
export type Action = 'gauche' | 'droite' | 'saut' | 'trick' | 'pause';

export interface Commande {
  action: Action;
  libelle: string;
  touches: readonly string[];
  /** nom des touches pour le menu Commandes */
  touchesAffichees: string;
  tactile: string;
}

export const COMMANDES: readonly Commande[] = [
  {
    action: 'gauche',
    libelle: 'Gauche / freiner',
    touches: ['ArrowLeft', 'KeyA', 'KeyQ'],
    touchesAffichees: '← ou Q',
    tactile: 'Flèche gauche',
  },
  {
    action: 'droite',
    libelle: 'Droite / pousser',
    touches: ['ArrowRight', 'KeyD'],
    touchesAffichees: '→ ou D',
    tactile: 'Flèche droite',
  },
  {
    action: 'saut',
    libelle: 'Se pencher, lâcher = ollie',
    touches: ['Space', 'ArrowUp', 'KeyW', 'KeyZ'],
    touchesAffichees: 'Espace ou ↑',
    tactile: 'Bouton saut',
  },
  {
    action: 'trick',
    libelle: 'Trick : court = flip, long = grab',
    touches: ['KeyX', 'KeyK', 'ShiftLeft', 'ShiftRight', 'ArrowDown', 'KeyS'],
    touchesAffichees: 'X, K ou ↓',
    tactile: 'Bouton trick',
  },
  {
    action: 'pause',
    libelle: 'Pause',
    touches: ['Escape', 'KeyP'],
    touchesAffichees: 'Échap ou P',
    tactile: 'Bouton pause',
  },
];

/** Astuces de jeu montrées sous les touches dans le menu Commandes. */
export const ASTUCES: readonly { titre: string; texte: string }[] = [
  { titre: 'Variantes', texte: 'Trick + direction ; avec saut tenu en l’air : autres flips et grabs' },
  {
    titre: 'Réception',
    texte: 'Finir le trick avant de toucher le sol ; lâcher le grab au dernier moment = parfait',
  },
  { titre: 'Manual', texte: 'Tenir trick à la réception (ou au sol), garder l’équilibre avec ← →' },
  { titre: 'Grind', texte: 'Se poser sur un rail ; la direction tenue choisit le grind' },
];

const PAR_TOUCHE = new Map<string, Action>(
  COMMANDES.flatMap((c) => c.touches.map((t) => [t, c.action] as const)),
);

export const actionDeTouche = (code: string): Action | undefined => PAR_TOUCHE.get(code);
