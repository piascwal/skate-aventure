import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Entrees } from '../src/moteur/entrees';
import { bloqueZoom } from '../src/moteur/zoom';

/** Un bouton du menu : compte les clics refaits par le code. */
class Bouton {
  clics = 0;
  constructor(private readonly genre = 'button') {}
  closest(selecteur: string) {
    return selecteur.includes(this.genre) ? this : null;
  }
  click() {
    this.clics++;
  }
}

function toucher(type: string, temps: number, cible: object, o: { x?: number; annulable?: boolean } = {}) {
  const e = new Event(type, { cancelable: o.annulable ?? true });
  Object.defineProperties(e, {
    timeStamp: { value: temps },
    target: { value: cible },
    changedTouches: { value: [{ identifier: 1, clientX: o.x ?? 0, clientY: 0 }] },
  });
  return e;
}

/** `n` appuis à 80 ms d'écart ; rend, pour chacun, si Safari garde la main (et envoie donc lui-même le clic). */
function tape(page: EventTarget, cible: object, n: number, o = {}): boolean[] {
  return Array.from({ length: n }, (_, i) => {
    page.dispatchEvent(toucher('touchstart', i * 80, cible));
    return page.dispatchEvent(toucher('touchend', i * 80 + 40, cible, o));
  });
}

describe('zoom de Safari', () => {
  const g = globalThis as Record<string, unknown>;
  let page: EventTarget;
  let zone: EventTarget;
  beforeEach(() => {
    g.GestureEvent = class {};
    page = new EventTarget();
    zone = new EventTarget();
    bloqueZoom(page, [zone]);
  });
  afterEach(() => {
    delete g.GestureEvent;
  });

  it.each([2, 3, 4])('menus : %i appuis rapides font autant de clics, sans zoom', (n) => {
    const b = new Bouton();
    const natifs = tape(page, b, n);
    expect(natifs).toEqual([true, ...Array<boolean>(n - 1).fill(false)]);
    expect(natifs.filter(Boolean).length + b.clics).toBe(n);
  });

  it('un appui isolé reste à Safari', () => {
    const b = new Bouton();
    expect(page.dispatchEvent(toucher('touchend', 0, b))).toBe(true);
    expect(page.dispatchEvent(toucher('touchend', 600, b))).toBe(true);
    expect(b.clics).toBe(0);
  });

  it('ne clique pas si le doigt a glissé ou si le menu défile, et laisse les champs tranquilles', () => {
    const glisse = new Bouton();
    tape(page, glisse, 3, { x: 40 });
    const defile = new Bouton();
    tape(page, defile, 3, { annulable: false });
    expect([glisse.clics, defile.clics]).toEqual([0, 0]);
    expect(tape(page, new Bouton('input'), 3)).toEqual([true, true, true]);
  });

  it('refuse le pincement, et tout toucher sur les commandes', () => {
    expect(page.dispatchEvent(new Event('gesturestart', { cancelable: true }))).toBe(false);
    expect(zone.dispatchEvent(new Event('touchstart', { cancelable: true }))).toBe(false);
  });

  it('hors de Safari, ne touche à rien', () => {
    delete g.GestureEvent;
    const ailleurs = new EventTarget();
    bloqueZoom(ailleurs, []);
    expect(tape(ailleurs, new Bouton(), 3)).toEqual([true, true, true]);
  });
});

describe('appuis rapides sur un bouton du jeu', () => {
  it.each([2, 3, 4])('%i appuis comptés, joystick tenu par l’autre pouce', (n) => {
    const g = globalThis as Record<string, unknown>;
    g.window = new EventTarget();
    const entrees = new Entrees<'trick' | 'droite'>(() => undefined);
    delete g.window;
    const e = Object.assign(new EventTarget(), { classList: { add: () => {}, remove: () => {} } });
    entrees.bouton(e as unknown as HTMLElement, 'trick');
    entrees.presse('droite');
    let appuis = 0;
    const doigt = (type: string) =>
      e.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 2 }));
    for (let i = 0; i < n; i++) {
      doigt('pointerdown');
      doigt('pointerup');
      if (entrees.lisFronts().appuis.has('trick')) appuis++;
    }
    expect(appuis).toBe(n);
    expect(entrees.tenue('droite')).toBe(true);
  });
});
