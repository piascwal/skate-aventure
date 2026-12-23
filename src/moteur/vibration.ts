/* Vibration du téléphone et de la manette. Un iPhone ne le permet pas depuis un site : l'effet à l'écran suffit. */
let active = true;

export function regleVibration(oui: boolean): void {
  active = oui;
}

/** Faux sur iPhone : le réglage n'y est pas proposé. */
export const vibrationPossible = (): boolean => 'vibrate' in navigator;

/** `motif` : durées en ms, vibre puis pause, puis vibre… */
export function vibre(motif: readonly number[]): void {
  if (!active) return;
  try {
    navigator.vibrate?.([...motif]);
    const duration = motif.reduce((a, b) => a + b, 0);
    for (const m of navigator.getGamepads?.() ?? [])
      void m?.vibrationActuator
        ?.playEffect('dual-rumble', { duration, strongMagnitude: 0.8, weakMagnitude: 0.6 })
        .catch(() => {});
  } catch {
    /* pas de vibration sur cet appareil */
  }
}
