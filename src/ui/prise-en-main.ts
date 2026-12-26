/* La planche qu'on tient : elle vient du mur en faisant un tour, puis on la tourne du doigt. Lâchée, elle garde son élan, puis
   tourne doucement toute seule. */
import { type Article } from '../jeu/boutique';
import { type EnMain } from '../rendu/boutique';
import { type Rect } from '../rendu/boutique-plan';

const TOUR = Math.PI * 2;
/** durée pour venir du mur, ou y retourner (s) */
const DUREE = 0.38;
/** un glissé d'un bord à l'autre de l'écran fait cette rotation (radians) */
const PORTEE = TOUR * 1.4;
const BASCULE_MAX = 0.95;
/** tours par seconde, seule ; et quand on la découvre */
const LENTE = 0.09;
const LANCEE = 2.2;
const FREIN = 2.2;

export class PriseEnMain {
  readonly main: EnMain;
  private vitesse = 0;
  private avancee = 0;
  private retour = false;
  private doigt: { id: number; x: number; y: number; t: number } | null = null;
  private readonly fin = new AbortController();

  constructor(
    article: Article,
    place: Rect,
    private readonly zone: HTMLElement,
  ) {
    this.main = { article, place, progres: 0, tour: 0, bascule: 0, ombre: !article.aToi || article.nouvelle };
    const { signal } = this.fin;
    zone.addEventListener('pointerdown', (e) => this.prend(e), { signal });
    zone.addEventListener('pointermove', (e) => this.glisse(e), { signal });
    for (const type of ['pointerup', 'pointercancel'] as const)
      zone.addEventListener(type, (e) => this.lache(e), { signal });
  }

  private prend(e: PointerEvent): void {
    if (this.doigt || this.retour) return;
    this.zone.setPointerCapture(e.pointerId);
    this.doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    this.vitesse = 0;
  }

  private glisse(e: PointerEvent): void {
    const d = this.doigt;
    if (d?.id !== e.pointerId) return;
    const k = PORTEE / Math.min(this.zone.clientWidth, this.zone.clientHeight * 1.6);
    const tourne = (e.clientX - d.x) * k;
    this.main.tour += tourne;
    this.main.bascule = borne(this.main.bascule + (e.clientY - d.y) * k * 0.7);
    this.vitesse = tourne / Math.max(0.008, (e.timeStamp - d.t) / 1000);
    this.doigt = { ...d, x: e.clientX, y: e.clientY, t: e.timeStamp };
  }

  private lache(e: PointerEvent): void {
    if (this.doigt?.id !== e.pointerId) return;
    // le doigt s'est arrêté avant de lâcher : pas d'élan
    if (e.timeStamp - this.doigt.t > 80) this.vitesse = 0;
    this.doigt = null;
  }

  /** L'écran a changé de taille : sa place au mur aussi. */
  deplace(place: Rect): void {
    this.main.place = place;
  }

  /** Un grand coup de rotation, quand on la découvre. */
  lance(): void {
    this.vitesse = LANCEE * TOUR;
  }

  /** Elle repart au mur, le dessous vers nous. */
  raccroche(): void {
    this.retour = true;
    this.doigt = null;
    this.main.tour -= Math.round(this.main.tour / TOUR) * TOUR;
    this.fin.abort();
  }

  /** Renvoie faux quand elle est de retour au mur. */
  maj(dt: number): boolean {
    const m = this.main;
    this.avancee = Math.max(0, Math.min(1, this.avancee + (this.retour ? -dt : dt) / DUREE));
    m.progres = 1 - (1 - this.avancee) ** 3;
    if (this.retour) {
      m.tour *= Math.exp(-14 * dt);
      m.bascule *= Math.exp(-14 * dt);
      return this.avancee > 0;
    }
    if (this.doigt) return true;
    const seule = LENTE * TOUR;
    this.vitesse = seule + (this.vitesse - seule) * Math.exp(-FREIN * dt);
    m.tour += this.vitesse * dt;
    m.bascule *= Math.exp(-0.8 * dt);
    return true;
  }
}

const borne = (b: number): number => Math.max(-BASCULE_MAX, Math.min(BASCULE_MAX, b));
