/* Empêche Safari (iPad, iPhone) de zoomer quand on tape vite ou qu'on pince, sans perdre un seul appui.
   Safari ignore `user-scalable=no`, et `touch-action` n'y suffit pas sur les éléments en position absolue
   (bugs.webkit.org/show_bug.cgi?id=218015) : il faut aussi refuser le geste dans les évènements tactiles.
   Les Pointer Events partent quand même, doigt par doigt : les commandes du jeu ne voient aucune différence. */

/** deux doigts relevés à moins de cet écart (ms) peuvent être pris pour un double appui */
const ECART = 500;
/** au-delà (px), le doigt a glissé : ce n'était pas un clic */
const GLISSE = 10;
const CLIQUABLE = 'button, a, label, summary, [role="button"]';
/** Safari doit garder la main sur les champs (saisie, curseurs, cases) */
const CHAMP = 'input, select, textarea';

type Point = Pick<Touch, 'identifier' | 'clientX' | 'clientY'>;

const refuse = (e: Event) => {
  if (e.cancelable) e.preventDefault();
};

/** Annuler un toucher annule aussi son clic : à partir du 2e appui rapproché, on le refait nous-mêmes. */
function bloqueDoubleAppui(page: EventTarget): void {
  const debuts = new Map<number, Point>();
  let dernier = -Infinity;
  const oublie = (e: Event) => {
    for (const t of Array.from((e as TouchEvent).changedTouches)) debuts.delete(t.identifier);
  };
  page.addEventListener(
    'touchstart',
    (e) => {
      for (const t of Array.from((e as TouchEvent).changedTouches)) debuts.set(t.identifier, t);
    },
    { passive: true },
  );
  page.addEventListener('touchcancel', oublie);
  page.addEventListener(
    'touchend',
    (e) => {
      const rapproche = e.timeStamp - dernier < ECART;
      dernier = e.timeStamp;
      const [doigt] = Array.from((e as TouchEvent).changedTouches);
      const debut = doigt && debuts.get(doigt.identifier);
      oublie(e);
      const cible = e.target as Element | null;
      // déjà refusé (zone de jeu), ou défilement en cours (plus annulable)
      if (!rapproche || e.defaultPrevented || !e.cancelable || cible?.closest(CHAMP)) return;
      e.preventDefault();
      if (!doigt || !debut) return;
      const glisse = Math.hypot(doigt.clientX - debut.clientX, doigt.clientY - debut.clientY);
      if (glisse <= GLISSE) cible?.closest<HTMLElement>(CLIQUABLE)?.click();
    },
    { passive: false },
  );
}

/** `zones` : les commandes tactiles, qui n'écoutent que les Pointer Events (jamais `click`). */
export function bloqueZoom(page: EventTarget, zones: readonly EventTarget[]): void {
  // GestureEvent n'existe que dans Safari : ailleurs, le CSS suffit
  if (!('GestureEvent' in globalThis)) return;
  for (const g of ['gesturestart', 'gesturechange']) page.addEventListener(g, refuse, { passive: false });
  for (const z of zones)
    for (const t of ['touchstart', 'touchend']) z.addEventListener(t, refuse, { passive: false });
  bloqueDoubleAppui(page);
}
