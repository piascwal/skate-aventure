/* Le duo à l'écran. Au relais, celui qui arrive file de sa place à celle du joueur et rejoint l'autre pour le move à
   deux (`jeu/duo-moves.ts`). Ils volent ensuite côte à côte jusqu'à la réception, puis l'autre reprend sa place
   derrière. Seul le dessin bouge : la physique et la caméra restent sur le joueur. */
import { type Pose, poseFigure } from '../jeu/animation';
import { type Duo } from '../jeu/duo';
import { type Move, TEMPS_MOVE } from '../jeu/duo-moves';
import { plancheDuMove } from '../jeu/duo-planches';
import { borne, rapprocheAngle } from '../jeu/geometrie/vecteur';
import { type Partie } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { type Corps } from '../jeu/physique/corps';
import { type Suiveur } from '../jeu/suiveur';
import { dureeFlip } from '../jeu/tricks/figures';
import { ecrisTexte, largeurTexte } from './police';
import { type Placement } from './sprite';
import { type Cadre } from './vue';

/** retour derrière le joueur après la réception (s) */
const RETOUR = 0.4;
/** il n'arrive jamais de plus loin que ça (u) */
const ELAN_MAX = 260;
/** écart entre les deux riders côte à côte, une fois le move fini */
const COTE = { x: -46, y: -10 };
/** ils prennent leur place à deux (par seconde) */
const PLACEMENT = 26;
/** l'astuce s'affiche au début de la partie, tant qu'aucun relais n'a été passé (s) */
const DUREE_ASTUCE = 14;

const doux = (t: number): number => t * t * (3 - 2 * t);

interface Point {
  x: number;
  y: number;
}

/** Où se met l'autre pendant le move, par rapport au joueur tourné vers la droite. */
const placeDuMove = (m: Move, autre: string): Point => ({
  x: m.place === 'face' ? m.ecart : -m.ecart,
  y: -(m.monte?.[autre] ?? 0),
});

const approche = (p: Point, but: Point, k: number): Point => ({
  x: p.x + (but.x - p.x) * k,
  y: p.y + (but.y - p.y) * k,
});

export class VueDuo {
  /** décalage du rider que l'on joue, pendant qu'il arrive et pendant le move */
  decalage: Point = { x: 0, y: 0 };
  /** 1 : à côté du joueur, 0 : à sa place, derrière */
  private avec = 0;
  private elan: Point = { x: 0, y: 0 };
  /** hauteur du joueur pendant le move, et place de l'autre par rapport à lui */
  private monte: Point = { x: 0, y: 0 };
  private rel: Point = { x: 0, y: 0 };
  /** temps depuis le relais (s de jeu) */
  depuis = 99;
  /** temps réel depuis le contact (s) */
  contact = 99;
  private vu = 0;
  private ici: Placement = { x: 0, y: 0, angle: 0, sens: 1 };

  constructor(private readonly duo: Duo) {}

  private commence(c: Corps): void {
    this.vu = this.duo.numero;
    const d = { x: this.ici.x - c.x, y: this.ici.y - c.y };
    const k = Math.min(1, ELAN_MAX / Math.max(1, Math.hypot(d.x, d.y)));
    this.elan = { x: d.x * k, y: d.y * k };
    this.depuis = 0;
    this.rel = { x: 0, y: 0 };
    this.ici.angle = c.angle;
  }

  maj(p: Partie, s: Suiveur, dt: number): void {
    const c = p.skateur.corps;
    const { duo } = this;
    if (duo.numero !== this.vu) this.commence(c);
    this.depuis += dt;
    this.avec = duo.ensemble ? 1 : Math.max(0, this.avec - dt / RETOUR);
    const move = duo.move?.move;
    const pas = Math.min(1, PLACEMENT * dt);
    // accrochés l'un à l'autre, puis il s'écarte
    if (duo.tandem) this.rel = { x: 0, y: 0 };
    this.rel = approche(this.rel, move ? placeDuMove(move, duo.autre.id) : COTE, pas);
    this.monte = approche(this.monte, { x: 0, y: -(move?.monte?.[duo.actif.id] ?? 0) }, pas);
    const reste = 1 - doux(borne(this.depuis / TEMPS_MOVE.contact, 0, 1));
    this.decalage = { x: this.elan.x * reste, y: this.elan.y * reste + this.monte.y };
    const k = doux(this.avec);
    const cote = { x: c.x + c.sens * this.rel.x, y: c.y + this.rel.y };
    const seFont = move !== undefined && move.place !== 'cote';
    const sensDuo = seFont ? (-c.sens as 1 | -1) : c.sens;
    this.ici = {
      x: s.x + (cote.x - s.x) * k,
      y: s.y + (cote.y - s.y) * k,
      angle: k > 0 ? rapprocheAngle(this.ici.angle, k > 0.5 ? c.angle * 0.5 : s.angle, 14 * dt) : s.angle,
      sens: k > 0.5 ? sensDuo : s.sens,
    };
  }

  get place(): Placement {
    return this.ici;
  }

  /** À côté du joueur (ou en train de reprendre sa place) : on le voit aussi dans le replay. */
  get visible(): boolean {
    return this.avec > 0 && !this.duo.tandem;
  }

  private poseMove(perso: Perso): Pose | null {
    const { move: m, contact, autre, numero } = this.duo;
    const geste = m?.move.gestes[perso.id];
    if (!m || !geste) return null;
    const { anim, image } = geste;
    const pose: Pose = { anim, images: [image], cle: `move-${numero}`, boucle: false, horsPlanche: false };
    if (!geste.planche) return pose;
    const depuis = contact ? this.contact : 0;
    return { ...pose, planche: plancheDuMove(m.jeu, m.move, depuis, perso.id === autre.id) };
  }

  /** Le rider que l'on joue, pendant le move, ou les deux dans la même image ; null : il fait ses figures. */
  poseActif(): Pose | null {
    const { tandem, numero } = this.duo;
    if (tandem)
      return {
        anim: tandem.def.anim,
        cle: `tandem-${numero}`,
        boucle: true,
        horsPlanche: false,
      };
    return this.poseMove(this.duo.actif);
  }

  /** L'autre, en l'air avec le joueur : le move, sa figure, ou un ollie ; null : il fait ses propres gestes. */
  pose(p: Partie): Pose | null {
    if (!this.duo.ensemble) return null;
    const move = this.poseMove(this.duo.autre);
    if (move) return move;
    const { figure, numero } = this.duo;
    if (figure) return poseFigure(figure, `duo-${figure.def.id}-${numero}`, dureeFlip(p.skateur.tricks));
    return { anim: 'p8_sk_ollie', cle: 'duo-saut', images: [3], boucle: false, horsPlanche: false };
  }
}

/** Au début, une ligne en bas de l'écran dit comment passer le relais. */
export function dessineAstuceDuo(c: Cadre, p: Partie): void {
  const d = p.duo;
  if (!d || d.numero > 0 || p.temps > DUREE_ASTUCE) return;
  const texte = `SAUT PENDANT LA MONTÉE : ${d.autre.nom} PREND LE RELAIS`;
  const k = Math.max(1, Math.floor((c.largeur * 0.5) / largeurTexte(texte, 1)));
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  ecrisTexte(c.ctx, texte, c.largeur / 2, c.hauteur * 0.9, k, '#ffd84a', 'centre');
}
