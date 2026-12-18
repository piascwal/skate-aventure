/* Joystick tactile flottant : il apparaît sous le pouce là où l'on pose le doigt dans sa zone, et
   donne une direction (quatre actions) selon l'écart au point de départ. */
import { type Cible, Directions, type Quatre } from './directions';

export class Joystick<A> {
  private readonly directions: Directions<A>;
  private doigt: number | null = null;
  private depart = { x: 0, y: 0 };

  constructor(
    private readonly zone: HTMLElement,
    private readonly base: HTMLElement,
    private readonly bouton: HTMLElement,
    cible: Cible<A>,
    actions: Quatre<A>,
  ) {
    this.directions = new Directions(cible, actions);
    zone.addEventListener('pointerdown', (e) => this.pose(e));
    zone.addEventListener('pointermove', (e) => this.bouge(e));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      zone.addEventListener(t, (e) => this.leve(e));
  }

  private get rayon(): number {
    return this.base.offsetWidth / 2 || 50;
  }

  private pose(e: PointerEvent): void {
    if (this.doigt !== null) return;
    e.preventDefault();
    this.zone.setPointerCapture?.(e.pointerId);
    this.doigt = e.pointerId;
    const r = this.zone.getBoundingClientRect();
    this.depart = { x: e.clientX, y: e.clientY };
    this.base.style.left = `${e.clientX - r.left}px`;
    this.base.style.top = `${e.clientY - r.top}px`;
    this.base.classList.add('actif');
    this.place(0, 0);
  }

  private bouge(e: PointerEvent): void {
    if (e.pointerId !== this.doigt) return;
    const dx = (e.clientX - this.depart.x) / this.rayon;
    const dy = (e.clientY - this.depart.y) / this.rayon;
    const n = Math.max(1, Math.hypot(dx, dy));
    this.place(dx / n, dy / n);
  }

  private leve(e: PointerEvent): void {
    if (e.pointerId !== this.doigt) return;
    this.doigt = null;
    this.base.classList.remove('actif');
    this.place(0, 0);
  }

  private place(dx: number, dy: number): void {
    this.bouton.style.transform = `translate(${dx * 60}%, ${dy * 60}%)`;
    this.directions.regle(dx, dy);
  }

  relache(): void {
    this.doigt = null;
    this.base.classList.remove('actif');
    this.place(0, 0);
  }
}
