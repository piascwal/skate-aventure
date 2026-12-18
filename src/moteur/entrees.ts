/* Entrées clavier et tactiles, réduites à des actions nommées (définies par le jeu) : tenue, appui
   et relâché depuis la dernière lecture. Multi-touch par Pointer Events. */
export class Entrees<A extends string> {
  private readonly tenues = new Map<A, number>();
  private readonly appuis = new Set<A>();
  private readonly relaches = new Set<A>();
  /** appelé à chaque appui (par exemple pour lancer le son au premier geste) */
  surAppui: (a: A) => void = () => {};

  constructor(private readonly actionDeTouche: (code: string) => A | undefined) {
    window.addEventListener('keydown', (e) => {
      const a = this.actionDeTouche(e.code);
      if (!a) return;
      e.preventDefault();
      if (!e.repeat) this.presse(a);
    });
    window.addEventListener('keyup', (e) => {
      const a = this.actionDeTouche(e.code);
      if (a) this.lache(a);
    });
    window.addEventListener('blur', () => this.toutLacher());
  }

  presse(a: A): void {
    this.tenues.set(a, (this.tenues.get(a) ?? 0) + 1);
    this.appuis.add(a);
    this.surAppui(a);
  }

  lache(a: A): void {
    const n = (this.tenues.get(a) ?? 0) - 1;
    if (n > 0) this.tenues.set(a, n);
    else if (this.tenues.delete(a)) this.relaches.add(a);
  }

  toutLacher(): void {
    for (const a of this.tenues.keys()) this.relaches.add(a);
    this.tenues.clear();
  }

  /** Relie un bouton tactile à une action (appui, relâché, doigt qui glisse hors du bouton). */
  bouton(el: HTMLElement, a: A): void {
    const actifs = new Set<number>();
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      actifs.add(e.pointerId);
      el.classList.add('appuye');
      this.presse(a);
    });
    const fin = (e: PointerEvent) => {
      if (!actifs.delete(e.pointerId)) return;
      if (!actifs.size) el.classList.remove('appuye');
      this.lache(a);
    };
    el.addEventListener('pointerup', fin);
    el.addEventListener('pointercancel', fin);
    el.addEventListener('lostpointercapture', fin);
  }

  tenue = (a: A): boolean => this.tenues.has(a);

  /** Lit et efface les appuis et relâchés depuis la dernière lecture. */
  lisFronts(): { appuis: ReadonlySet<A>; relaches: ReadonlySet<A> } {
    const r = { appuis: new Set(this.appuis), relaches: new Set(this.relaches) };
    this.appuis.clear();
    this.relaches.clear();
    return r;
  }
}
