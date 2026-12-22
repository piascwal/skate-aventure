/* Prévient quand le jeu passe à l'arrière-plan (onglet caché, fenêtre quittée, téléphone verrouillé). */
export function surveilleArrierePlan(coupe: () => void): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') coupe();
  });
  window.addEventListener('blur', coupe);
  window.addEventListener('pagehide', coupe);
}
