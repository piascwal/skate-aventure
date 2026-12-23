/* Les commandes du jeu, décrites à un seul endroit : le clavier, la manette, le joystick et les boutons
   tactiles, et le menu Réglages > Commandes lisent tous cette liste.
   Jeu mobile : trois boutons. Le joystick (ou les flèches) choisit la figure ; Saut fait l'ollie ; Trick
   fait la figure (taper = flip, tenir = grab) ; Manual pose la planche sur deux roues pour relier les
   sauts. Tomber sur une barre fait toujours un slide. */
export type Action = 'gauche' | 'droite' | 'haut' | 'bas' | 'saut' | 'trick' | 'manual' | 'pause';

export type ActionBouton = 'saut' | 'trick' | 'manual';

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
    libelle: 'Haut : monter sur la ligne du dessus, handplant en haut d’une rampe',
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
    action: 'trick',
    libelle: 'Taper = flip, tenir = grab',
    touches: ['KeyX', 'KeyJ'],
    touchesAffichees: 'X ou J',
    manette: [2, 3],
    tactile: 'Bouton TRICK',
  },
  {
    action: 'manual',
    libelle: 'Manual (au sol, ou pendant un saut pour retomber en manual)',
    touches: ['KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'],
    touchesAffichees: 'C ou L',
    manette: [1],
    tactile: 'Bouton MANUAL',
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
  trick: 'TRICK',
  manual: 'MANUAL',
};

/** Astuces de jeu montrées sous les touches dans le menu Commandes. */
export const ASTUCES: readonly { titre: string; texte: string }[] = [
  {
    titre: 'Figures',
    texte: 'Trick : taper = flip, tenir = grab ; au hasard, ou au choix avec haut, bas ou arrière',
  },
  {
    titre: 'Réception',
    texte: 'Finir la figure avant de toucher le sol ; lâcher le grab au dernier moment = parfait',
  },
  { titre: 'Slide', texte: 'Tomber sur une barre = slide ; sauter et retomber dessus = autre slide' },
  {
    titre: 'Combo',
    texte: 'Manual, Saut, une figure, Manual avant de retomber… le combo continue',
  },
  {
    titre: 'Manual',
    texte: 'Équilibre avec ← → ; un saut le termine. Manual au dernier moment : parfait',
  },
  {
    titre: 'Duo',
    texte: 'Saut en l’air, pendant la montée : l’autre rider prend le relais ; puis Trick, une figure à deux',
  },
  { titre: 'Handplant', texte: 'Haut en sortant tout droit d’une rampe, ou contre un mur' },
  { titre: 'Wall ride', texte: 'Foncer dans le mur du bout, puis Saut : on repart, le combo continue' },
  { titre: 'Élan', texte: 'Tenir bas (Saut pour charger plus), lâcher le bas : on part en trombe' },
  { titre: 'Chemin', texte: 'Bas à un embranchement : on reste en bas (sous la barre ou la rampe)' },
];

const PAR_TOUCHE = new Map<string, Action>(
  COMMANDES.flatMap((c) => c.touches.map((t) => [t, c.action] as const)),
);

export const actionDeTouche = (code: string): Action | undefined => PAR_TOUCHE.get(code);

/** Boutons de manette → actions. */
export const BOUTONS_MANETTE: readonly (readonly [number, Action])[] = COMMANDES.flatMap((c) =>
  c.manette.map((b) => [b, c.action] as const),
);
