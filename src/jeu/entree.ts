/* Ce que le joueur fait à chaque image, indépendamment du clavier, de la manette ou du tactile. */
export interface Bouton {
  tenu: boolean;
  appui: boolean;
  relache: boolean;
}

export interface EntreeJeu {
  /** joystick : -1 gauche, 1 droite */
  dirX: -1 | 0 | 1;
  /** joystick : -1 haut, 1 bas */
  dirY: -1 | 0 | 1;
  saut: Bouton;
  /** bouton des figures : taper = flip, tenir = grab */
  trick: Bouton;
  /** bouton Manual : un appui pose le manual (ou le quitte) ; juste avant la réception, il continue le combo */
  manual: Bouton;
}

export const boutonLibre = (): Bouton => ({ tenu: false, appui: false, relache: false });

export const entreeVide = (): EntreeJeu => ({
  dirX: 0,
  dirY: 0,
  saut: boutonLibre(),
  trick: boutonLibre(),
  manual: boutonLibre(),
});

/** Le joueur fait-il quoi que ce soit ? (réveille le skateur qui attend) */
export const actif = (e: EntreeJeu): boolean =>
  e.dirX !== 0 || e.dirY !== 0 || e.saut.tenu || e.trick.tenu || e.manual.tenu;

/**
 * Option « ollie au joystick » : tenir le joystick vers le bas prépare le saut, le relâcher (ou le
 * remonter) déclenche l'ollie, comme le bouton Saut.
 */
export function ollieAuJoystick(e: EntreeJeu, basAvant: boolean): EntreeJeu {
  const bas = e.dirY === 1;
  return {
    ...e,
    saut: {
      tenu: e.saut.tenu || bas,
      appui: e.saut.appui || (bas && !basAvant),
      relache: e.saut.relache || (!bas && basAvant),
    },
  };
}
