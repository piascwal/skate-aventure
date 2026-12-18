/* Ce que le joueur fait à chaque image, indépendamment du clavier ou du tactile. */
export interface EntreeJeu {
  dir: -1 | 0 | 1;
  sautTenu: boolean;
  sautAppui: boolean;
  sautRelache: boolean;
  trickTenu: boolean;
  trickAppui: boolean;
  trickRelache: boolean;
}

export const entreeVide = (): EntreeJeu => ({
  dir: 0,
  sautTenu: false,
  sautAppui: false,
  sautRelache: false,
  trickTenu: false,
  trickAppui: false,
  trickRelache: false,
});

/** Le joueur fait-il quoi que ce soit ? (réveille le skateur qui attend) */
export const actif = (e: EntreeJeu): boolean => e.dir !== 0 || e.sautTenu || e.trickTenu;
