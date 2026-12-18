/* Les commandes du jeu, décrites à un seul endroit : le clavier, la manette, le joystick et les boutons
   tactiles, et le menu Réglages > Commandes lisent tous cette liste.
   Disposition « manette de console » : un joystick (ou les flèches) choisit la figure, quatre boutons
   en croix la déclenchent : bas = saut, gauche = flip, droite = grab, haut = slide. */
export type Action = 'gauche' | 'droite' | 'haut' | 'bas' | 'saut' | 'flip' | 'grab' | 'slide' | 'pause';

export type ActionBouton = 'saut' | 'flip' | 'grab' | 'slide';

export interface Commande {
  action: Action;
  libelle: string;
  touches: readonly string[];
  /** nom des touches pour le menu Commandes */
  touchesAffichees: string;
  /** boutons de la manette (disposition standard de l'API Gamepad) */
  manette: readonly number[];
  tactile: string;
}

export const COMMANDES: readonly Commande[] = [
  {
    action: 'gauche',
    libelle: 'Gauche / freiner',
    touches: ['ArrowLeft', 'KeyA', 'KeyQ'],
    touchesAffichees: '← ou Q',
    manette: [14],
    tactile: 'Joystick',
  },
  {
    action: 'droite',
    libelle: 'Droite / pousser',
    touches: ['ArrowRight', 'KeyD'],
    touchesAffichees: '→ ou D',
    manette: [15],
    tactile: 'Joystick',
  },
  {
    action: 'haut',
    libelle: 'Haut (choix de la figure)',
    touches: ['ArrowUp', 'KeyW', 'KeyZ'],
    touchesAffichees: '↑ ou Z',
    manette: [12],
    tactile: 'Joystick',
  },
  {
    action: 'bas',
    libelle: 'Bas : s’accroupir (pomper)',
    touches: ['ArrowDown', 'KeyS'],
    touchesAffichees: '↓ ou S',
    manette: [13],
    tactile: 'Joystick',
  },
  {
    action: 'saut',
    libelle: 'Tenir = se préparer, lâcher = ollie',
    touches: ['Space', 'KeyK'],
    touchesAffichees: 'Espace ou K',
    manette: [0],
    tactile: 'Bouton du bas',
  },
  {
    action: 'flip',
    libelle: 'Flip',
    touches: ['KeyX', 'KeyJ'],
    touchesAffichees: 'X ou J',
    manette: [2],
    tactile: 'Bouton de gauche',
  },
  {
    action: 'grab',
    libelle: 'Grab (tenir)',
    touches: ['KeyC', 'KeyL'],
    touchesAffichees: 'C ou L',
    manette: [1],
    tactile: 'Bouton de droite',
  },
  {
    action: 'slide',
    libelle: 'Slide sur rail, manual au sol',
    touches: ['KeyV', 'KeyI', 'ShiftLeft', 'ShiftRight'],
    touchesAffichees: 'V ou I',
    manette: [3],
    tactile: 'Bouton du haut',
  },
  {
    action: 'pause',
    libelle: 'Pause',
    touches: ['Escape', 'KeyP'],
    touchesAffichees: 'Échap ou P',
    manette: [9],
    tactile: 'Bouton pause',
  },
];

/** Libellé court de chaque bouton tactile, dans la croix de droite. */
export const BOUTONS: Readonly<Record<ActionBouton, string>> = {
  saut: 'SAUT',
  flip: 'FLIP',
  grab: 'GRAB',
  slide: 'SLIDE',
};

/** Astuces de jeu montrées sous les touches dans le menu Commandes. */
export const ASTUCES: readonly { titre: string; texte: string }[] = [
  { titre: 'Figures', texte: 'Flip ou Grab + une direction (5 figures chacun)' },
  {
    titre: 'Réception',
    texte: 'Finir la figure avant de toucher le sol ; lâcher le grab au dernier moment = parfait',
  },
  { titre: 'Slide', texte: 'Appuyer sur Slide en l’air au-dessus d’un rail ; la direction choisit le slide' },
  { titre: 'Manual', texte: 'Tenir Slide à la réception (ou au sol), garder l’équilibre avec ← →' },
];

const PAR_TOUCHE = new Map<string, Action>(
  COMMANDES.flatMap((c) => c.touches.map((t) => [t, c.action] as const)),
);

export const actionDeTouche = (code: string): Action | undefined => PAR_TOUCHE.get(code);

/** Boutons de manette → actions. */
export const BOUTONS_MANETTE: readonly (readonly [number, Action])[] = COMMANDES.flatMap((c) =>
  c.manette.map((b) => [b, c.action] as const),
);
