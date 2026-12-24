/* Le plateau du haut de rampe, à gauche, comme au vrai contest : le jury derrière sa table, et le speaker au look de
   skateur qui met l'ambiance au micro. Simple décor, au fond du plateau : on se pose et on repart devant eux.
   La table du jury vient de la banque ; le speaker est dessiné en code, en attendant son image. */
import { type Ressources } from '../moteur/banque';
import { bloc, hasard } from './fond-outils';
import { dessineBulle } from './bulle';
import { type Cadre } from './vue';

/** places comptées depuis le bord de la rampe, vers la gauche */
const TABLE = { x: -246, largeur: 124 };
const SPEAKER = { x: -46, pas: 9 };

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

/** Casquette à l'envers, sweat à capuche, baggy et grosses chaussures : micro à la bouche, un bras qui lève la foule. */
function speaker(c: Cadre, bord: number, sol: number, ferveur: number): void {
  const { ctx } = c;
  const instant = c.temps - CRI.debut;
  const depuis = instant < 0 ? CRI.duree : instant % CRI.periode;
  const crie = depuis < CRI.duree;
  // il arpente son bout de plateau, et saute quand le public s'enflamme
  const x = Math.round(bord + SPEAKER.x + Math.sin(c.temps * 0.5) * SPEAKER.pas);
  const saut = Math.max(0, Math.sin(c.temps * 7)) * (ferveur * 6 + (crie ? 2 : 0));
  const y = Math.round(sol - saut);
  const pose = (couleur: string, dx: number, dy: number, l: number, h: number) =>
    bloc(ctx, couleur, x + dx, y - dy, l, h);
  pose('#f0f0f8', -8, 3, 7, 3);
  pose('#f0f0f8', 2, 3, 7, 3);
  pose('#2c3a5c', -7, 18, 6, 15);
  pose('#38486e', 1, 18, 6, 15);
  pose('#d8a020', -8, 33, 16, 16);
  pose('#ffc83a', -8, 33, 13, 5);
  pose('#d8a020', -9, 35, 18, 3);
  pose('#b87c64', -5, 45, 10, 10);
  pose('#3a2620', -5, 38, 7, 3);
  pose('#16121f', 1, 42, 2, 2);
  pose('#c42a3c', -6, 48, 12, 5);
  pose('#c42a3c', -9, 44, 4, 2);
  // le micro devant la bouche
  pose('#d8a020', 5, 31, 6, 4);
  pose('#b87c64', 9, 35, 4, 4);
  pose('#16121f', 7, 38, 3, 4);
  pose('#dcdce4', 6, 40, 4, 3);
  const leve = crie || ferveur > 0.6 ? Math.round(Math.sin(c.temps * 9) * 2) : null;
  if (leve === null) pose('#b8861a', -11, 32, 4, 13);
  else {
    pose('#ffc83a', -12, 46 + leve, 4, 16);
    pose('#b87c64', -12, 50 + leve, 4, 4);
  }
  if (!crie) return;
  const cri = CRIS[Math.floor(instant / CRI.periode + hasard(3)) % CRIS.length]!;
  dessineBulle(ctx, cri, x + 4, y - 50, -1, depuis);
}

/** `bord` : le haut de la rampe ; `fond` : le bord arrière du plateau, à l'écran un peu plus haut que l'avant. */
export function plateauDuJury(c: Cadre, res: Ressources, bord: number, fond: number, ferveur: number): void {
  jury(c, res, bord, fond + 4);
  speaker(c, bord, fond + 6, ferveur);
}
