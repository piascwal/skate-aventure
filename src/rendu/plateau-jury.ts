/* Le plateau du haut de rampe, à gauche, comme au vrai contest : le jury derrière sa table, et le speaker au look de
   skateur qui met l'ambiance au micro. Simple décor, au fond du plateau : on se pose et on repart devant eux.
   Dessiné en code, en attendant les images. */
import { bloc, hasard } from './fond-outils';
import { dessineBulle } from './bulle';
import { ecrisTexte } from './police';
import { type Cadre } from './vue';

/** places comptées depuis le bord de la rampe, vers la gauche */
const TABLE = { x: -248, largeur: 100, hauteur: 21 };
const SPEAKER = { x: -46, pas: 9 };

const JUGES = [
  { habit: '#8a8c9c', peau: '#d8a488', cheveux: '#1c1418' },
  { habit: '#24566a', peau: '#8a5a4c', cheveux: '#10101a' },
  { habit: '#8a5a34', peau: '#e4b89c', cheveux: '#5a3c28' },
];

/** Trois juges assis, casque sur les oreilles, qui suivent le run et notent. `y` : le fond du plateau. */
function jury(c: Cadre, bord: number, y: number): void {
  const { ctx } = c;
  const x0 = bord + TABLE.x;
  const pas = TABLE.largeur / JUGES.length;
  JUGES.forEach((juge, i) => {
    const x = Math.round(x0 + (i + 0.5) * pas);
    const hoche = Math.sin(c.temps * 2 + i * 2.1) > 0.5 ? 1 : 0;
    const tete = y - 41 + hoche;
    bloc(ctx, '#0a0a14', x - 10, y - 28, 20, 14);
    bloc(ctx, juge.habit, x - 9, y - 29, 18, 14);
    bloc(ctx, juge.peau, x - 5, tete, 10, 12);
    bloc(ctx, juge.cheveux, x - 5, tete - 2, 10, 4);
    bloc(ctx, '#16121f', x + 1, tete + 5, 2, 2);
    // le casque : arceau et écouteur
    bloc(ctx, '#dcdce4', x - 6, tete - 3, 12, 1);
    bloc(ctx, '#dcdce4', x - 7, tete + 2, 3, 6);
  });
  bloc(ctx, '#0d0d16', x0, y - TABLE.hauteur, TABLE.largeur, TABLE.hauteur);
  bloc(ctx, '#dcdce4', x0, y - TABLE.hauteur, TABLE.largeur, 2);
  bloc(ctx, '#c42a3c', x0, y - 4, TABLE.largeur, 2);
  ecrisTexte(ctx, 'JURY', x0 + TABLE.largeur / 2, y - 16, 1.4, '#ffffff', 'centre', null);
  // une petite lampe devant chaque juge
  for (let i = 0; i < JUGES.length; i++) {
    const x = Math.round(x0 + (i + 0.5) * pas) + 10;
    bloc(ctx, '#8f98b0', x, y - TABLE.hauteur - 6, 1, 6);
    bloc(ctx, '#fff4c0', x - 3, y - TABLE.hauteur - 7, 4, 2);
  }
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
export function plateauDuJury(c: Cadre, bord: number, fond: number, ferveur: number): void {
  jury(c, bord, fond + 4);
  speaker(c, bord, fond + 6, ferveur);
}
