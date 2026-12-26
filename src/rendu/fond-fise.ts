/* Couches du fond du FISE, en fin d'après-midi dorée : la ville au loin, les platanes du bord de la rivière,
   la structure de la méga-rampe et l'écran géant, les mâts à drapeaux, puis les gradins pleins à craquer au
   premier plan. Tout est dessiné en code, en gros pixels. */
import { type CouchesIllustrees, bloc, colonnes, hasard, horizon } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre } from './vue';

const DRAPEAUX = ['#ff3a6a', '#3ae0ff', '#ffe14a', '#ffffff'];
const PUBLIC = ['#ff5a6a', '#3ab0ff', '#ffe14a', '#ffffff', '#8aff5a', '#ff8a2a', '#c88aff'];

export function villeLointaine(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.1, 40);
  colonnes(c, 0.1, 70, (i, x, z) => {
    const h = 60 + hasard(i + 4) * 140;
    bloc(c.ctx, p.loin, x, base - h * z, 66 * z, c.hauteur);
    for (let f = 10; f < h - 8; f += 14)
      if (hasard(i * 13 + f) < 0.3)
        bloc(c.ctx, nuance(p.fenetre, -0.2), x + 10 * z, base - (h - f) * z, 6 * z, 6 * z);
  });
}

export function platanes(c: Cadre): void {
  const base = horizon(c, 0.22, 40);
  colonnes(c, 0.22, 120, (i, x, z) => {
    bloc(c.ctx, '#d8ccb0', x + 56 * z, base - 90 * z, 10 * z, 90 * z);
    bloc(c.ctx, '#3a5a3a', x + 10 * z, base - 170 * z, 100 * z, 80 * z);
    bloc(c.ctx, '#4e7a44', x + 20 * z, base - 180 * z, 80 * z, 50 * z);
    bloc(c.ctx, '#6a9a50', x + 34 * z + hasard(i) * 20 * z, base - 176 * z, 30 * z, 14 * z);
  });
}

/** Structure de la méga-rampe au loin, écran géant et mâts à drapeaux. */
export function structures(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.35, 40);
  colonnes(c, 0.35, 1400, (i, x, z) => {
    for (let n = 0; n < 8; n++)
      bloc(c.ctx, p.proche, x + n * 40 * z, base - 320 * z + n * 36 * z, 6 * z, 320 * z);
    bloc(c.ctx, p.proche, x, base - 324 * z, 300 * z, 8 * z);
    bloc(c.ctx, nuance(p.module, -0.3), x + 20 * z, base - 316 * z, 280 * z, 36 * z);
    const ex = x + 700 * z;
    bloc(c.ctx, '#120e1c', ex - 4 * z, base - 284 * z, 248 * z, 148 * z);
    bloc(c.ctx, i % 2 ? '#3a6ab8' : '#6a3a78', ex, base - 280 * z, 240 * z, 140 * z);
    const k = Math.sin(c.temps * 2 + i) > 0 ? '#ffe14a' : '#ffffff';
    bloc(c.ctx, k, ex + 90 * z, base - 230 * z, 60 * z, 40 * z);
    bloc(c.ctx, p.proche, ex + 110 * z, base - 136 * z, 20 * z, 136 * z);
  });
  colonnes(c, 0.35, 260, (i, x, z) => {
    bloc(c.ctx, '#e8e8f0', x, base - 260 * z, 4 * z, 260 * z);
    const couleur = DRAPEAUX[((i % DRAPEAUX.length) + DRAPEAUX.length) % DRAPEAUX.length]!;
    const vent = Math.sin(c.temps * 4 + i) * 4 * z;
    bloc(c.ctx, couleur, x + 4 * z, base - 258 * z + vent * 0.2, 40 * z + vent, 24 * z);
  });
}

/** Gradins pleins : rangées de spectateurs en points de couleur, qui sautent un peu. */
export function gradins(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.6, 40);
  colonnes(c, 0.6, 200, (i, x, z) => {
    for (let r = 0; r < 4; r++) {
      const y = base - (90 - r * 22) * z;
      bloc(c.ctx, nuance(p.mur, r % 2 ? -0.1 : 0), x, y, 200 * z + 1, 22 * z);
      bloc(c.ctx, nuance(p.mur, -0.4), x, y + 20 * z, 200 * z + 1, 2 * z);
      for (let n = 0; n < 12; n++) {
        const g = i * 97 + r * 13 + n;
        if (hasard(g) < 0.12) continue;
        const saut = Math.max(0, Math.sin(c.temps * 6 + g)) * 3 * z;
        const cx = x + (8 + n * 16) * z;
        bloc(c.ctx, PUBLIC[Math.floor(hasard(g + 1) * PUBLIC.length)]!, cx, y - 8 * z - saut, 9 * z, 10 * z);
        bloc(c.ctx, '#f0c8a0', cx + 2 * z, y - 14 * z - saut, 5 * z, 6 * z);
      }
    }
  });
}

/** La berge de ce côté-ci de l'eau, à partir de `haut` : herbe sèche et terre battue, en touffes régulières. */
export function berge(c: Cadre, haut: number): void {
  bloc(c.ctx, '#cdb27a', 0, haut, c.largeur, Math.max(0, c.hauteur - haut));
  bloc(c.ctx, '#8f9a4c', 0, haut, c.largeur, 7 * c.zoom);
  bloc(c.ctx, '#5a4a6a', 0, haut, c.largeur, Math.max(1, c.zoom));
  colonnes(c, 0.6, 26, (i, x, z) => {
    const y = haut + (12 + hasard(i) * 150) * z;
    bloc(c.ctx, hasard(i + 3) < 0.5 ? '#a9a058' : '#b89a66', x, y, (8 + hasard(i + 1) * 14) * z, 2 * z);
    bloc(c.ctx, '#8f9a4c', x + 9 * z, haut + 7 * c.zoom, (6 + hasard(i + 2) * 12) * z, 3 * z);
  });
}

/** `banque` : les berges du Lez, puis les gradins et les tentes, à la place des couches en code. */
export function fise(c: Cadre, p: Palette, banque?: CouchesIllustrees): void {
  const illustre = banque?.lointain() ?? false;
  if (!illustre) {
    villeLointaine(c, p);
    platanes(c);
  }
  if (banque?.milieu((haut) => berge(c, haut))) return;
  structures(c, p);
  if (illustre) berge(c, horizon(c, 0.6, 40) - 4 * c.zoom * 0.6);
  gradins(c, p);
}
