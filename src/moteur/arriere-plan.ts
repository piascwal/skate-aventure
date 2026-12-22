/* Prévient quand le jeu passe à l'arrière-plan (onglet caché, fenêtre quittée, téléphone verrouillé). */
import { type Audio } from './audio';

export function surveilleArrierePlan(coupe: () => void): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') coupe();
  });
  window.addEventListener('blur', coupe);
  window.addEventListener('pagehide', coupe);
}

/** Réveille le son aux gestes du joueur et au retour dans le jeu. Un appui au doigt n'autorise le son qu'en se relevant
    (Android), d'où plusieurs évènements ; et une perte de focus passagère, comme le passage en plein écran, ne doit pas
    laisser un film muet. */
export function surveilleSon(audio: Audio, enPause: () => boolean): void {
  for (const e of ['pointerdown', 'pointerup', 'click', 'keydown'])
    window.addEventListener(e, () => audio.reveille());
  const reprend = () => {
    if (document.visibilityState === 'visible' && !enPause()) audio.reprend();
  };
  window.addEventListener('focus', reprend);
  document.addEventListener('visibilitychange', reprend);
}
