/* Le plateau du haut de rampe, à gauche, comme au vrai contest : le jury derrière sa table, et le speaker au look de
   skateur qui met l'ambiance au micro. Simple décor, au fond du plateau : on se pose et on repart devant eux.
   Leurs images viennent de la banque. */
import { type Ressources } from '../moteur/banque';
import { hasard } from './fond-outils';
import { dessineBulle } from './bulle';
import { type Cadre } from './vue';

/** places comptées depuis le bord de la rampe, vers la gauche */
const TABLE = { x: -246, largeur: 124 };
/** `echelle` : unités par pixel d'image ; `centre` et `pieds` : son point d'appui dans chaque case de la planche */
const SPEAKER = { x: -46, pas: 9, echelle: 0.64, centre: 50, pieds: 94 };

/** Trois juges derrière leur table en vinyle noir. `y` : le fond du plateau. */
function jury(c: Cadre, res: Ressources, bord: number, y: number): void {
  const img = res.props.get('contest-jury')?.images[0];
  if (!img) return;
  const h = Math.round((img.hauteur / img.largeur) * TABLE.largeur);
  c.ctx.drawImage(
    img.source,
    img.sx,
    img.sy,
    img.largeur,
    img.hauteur,
    Math.round(bord + TABLE.x),
    Math.round(y - h),
    TABLE.largeur,
    h,
  );
}

/** ce qu'il crie au public, à tour de rôle */
const CRIS = ['FAITES DU BRUIT !', 'ALLEZ MONTPELLIER !', 'ON VEUT DU SPECTACLE !', 'LES MAINS EN L’AIR !'];
/** un cri toutes les `periode` secondes, le premier après `debut` (s) */
const CRI = { debut: 2, periode: 11, duree: 2.4 };

/** après le cri, il tend le micro au public (s) */
const MICRO_TENDU = 2;
/** excitation du public à partir de laquelle il saute de joie */
const EMBALLE = 0.6;
/** temps passé sur chaque pose quand il parle (s) */
const PARLE = 2.6;

/** Ce que montre chaque image de `contest-speaker`, dans l'ordre de sa fiche. */
export const POSES = { parle: 0, presente: 1, crie: 2, tendMicro: 3, saute: 4, grimace: 5 } as const;

/** `depuis` : secondes depuis le dernier cri ; `saut` : sa hauteur au-dessus du plateau. */
export function poseSpeaker(temps: number, depuis: number, saut: number, chute: boolean): number {
  if (chute) return POSES.grimace;
  if (depuis < CRI.duree) return POSES.crie;
  if (saut > 1) return POSES.saute;
  if (depuis < CRI.duree + MICRO_TENDU) return POSES.tendMicro;
  return Math.floor(temps / PARLE) % 2 ? POSES.presente : POSES.parle;
}

/** Il arpente son bout de plateau, saute quand le public s'enflamme et grimace quand le skateur tombe. */
function speaker(c: Cadre, res: Ressources, bord: number, sol: number, humeur: Humeur): void {
  const images = res.pnjs.get('contest-speaker')?.images;
  if (!images) return;
  const instant = c.temps - CRI.debut;
  const depuis = instant < 0 ? CRI.periode : instant % CRI.periode;
  const crie = depuis < CRI.duree;
  const elan = humeur.chute ? 0 : crie ? 2 : humeur.ferveur > EMBALLE ? humeur.ferveur * 6 : 0;
  const saut = Math.max(0, Math.sin(c.temps * 7)) * elan;
  const x = Math.round(bord + SPEAKER.x + Math.sin(c.temps * 0.5) * SPEAKER.pas);
  const y = Math.round(sol - saut);
  const img = images[poseSpeaker(c.temps, depuis, saut, humeur.chute)];
  if (!img) return;
  const e = SPEAKER.echelle;
  c.ctx.drawImage(
    img.source,
    img.sx,
    img.sy,
    img.largeur,
    img.hauteur,
    x + (img.sx - SPEAKER.centre) * e,
    y + (img.sy - SPEAKER.pieds) * e,
    img.largeur * e,
    img.hauteur * e,
  );
  if (!crie || humeur.chute) return;
  const cri = CRIS[Math.floor(instant / CRI.periode + hasard(3)) % CRIS.length]!;
  dessineBulle(c.ctx, cri, x + 4, y - 52, -1, depuis);
}

/** Ce que ressent le plateau : l'excitation du public (0 à 1), et si le skateur est en train de tomber. */
export interface Humeur {
  ferveur: number;
  chute: boolean;
}

/** `bord` : le haut de la rampe ; `fond` : le bord arrière du plateau, à l'écran un peu plus haut que l'avant. */
export function plateauDuJury(c: Cadre, res: Ressources, bord: number, fond: number, humeur: Humeur): void {
  jury(c, res, bord, fond + 4);
  speaker(c, res, bord, fond + 6, humeur);
}
