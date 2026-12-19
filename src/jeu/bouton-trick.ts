/* Un seul bouton Trick (jeu mobile : peu de boutons). Taper = flip (au lâcher), tenir = grab (dès que
   l'appui dure), et au sol tenir = manual. Ce module traduit ce bouton en intentions de figures. */
import { type Bouton } from './entree';
import { TRICKS as R } from './reglages';

export interface EtatBoutonTrick {
  /** durée de l'appui en cours, ou null si le bouton est lâché */
  tenu: number | null;
  /** l'appui en cours a déjà servi (handplant) : il ne fera ni flip ni grab */
  consomme: boolean;
}

export interface IntentionTrick {
  /** appui court relâché : un flip */
  tape: boolean;
  /** l'appui vient de devenir long : début du grab (ou du manual au sol) */
  long: boolean;
  /** appui long toujours tenu */
  tenuLong: boolean;
  /** le bouton vient d'être enfoncé */
  appui: boolean;
}

export const boutonTrickLibre = (): EtatBoutonTrick => ({ tenu: null, consomme: false });

export function decodeTrick(b: EtatBoutonTrick, bouton: Bouton, dt: number): IntentionTrick {
  const appui = bouton.appui && !b.consomme;
  if (bouton.appui) {
    b.tenu = 0;
    b.consomme = false;
  }
  if (b.tenu === null || b.consomme) {
    if (!bouton.tenu) b.tenu = null;
    return { tape: false, long: false, tenuLong: false, appui };
  }
  const avant = b.tenu;
  if (bouton.tenu) b.tenu += dt;
  const long = avant < R.appuiLong && b.tenu >= R.appuiLong;
  const tenuLong = bouton.tenu && b.tenu >= R.appuiLong;
  const tape = !bouton.tenu && avant < R.appuiLong;
  if (!bouton.tenu) b.tenu = null;
  return { tape, long, tenuLong, appui };
}

/** L'appui en cours ne compte plus (il a servi à autre chose). */
export function consommeTrick(b: EtatBoutonTrick): void {
  b.consomme = true;
}
