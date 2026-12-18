/* Fond en couches : ciel en bandes, astre, eau du port, immeubles ou montagnes au loin (défilement
   plus lent), flocons dans la neige. Tout est généré : pas d'image. */
import { type Palette } from './palette';
import { type Cadre } from './vue';

const hasard = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function ciel(c: Cadre, p: Palette): void {
  const h = c.hauteur / p.ciel.length;
  p.ciel.forEach((couleur, i) => {
    c.ctx.fillStyle = couleur;
    c.ctx.fillRect(0, Math.floor(i * h), c.largeur, Math.ceil(h) + 1);
  });
}

function astre(c: Cadre, p: Palette): void {
  const k = c.zoom * 4;
  const x = c.largeur * 0.78;
  const y = c.hauteur * (p.neige ? 0.18 : p.eau ? 0.16 : 0.42);
  c.ctx.fillStyle = p.eau ? '#fff3a8' : p.neige ? '#ffffff' : '#ffb35e';
  for (let dy = -4; dy <= 4; dy++) {
    const demi = Math.round(Math.sqrt(16.5 - dy * dy));
    c.ctx.fillRect(x - demi * k, y + dy * k, demi * 2 * k, k);
  }
}

/** Ligne d'horizon à l'écran pour une couche de profondeur donnée (le sol du monde est vers y = 0). */
const horizon = (c: Cadre, profondeur: number, y: number) =>
  c.hauteur / 2 + (y - c.cam.y) * c.zoom * profondeur;

function immeubles(c: Cadre, profondeur: number, couleur: string, fenetre: string | null, hMax: number) {
  const largeurCol = 70;
  const z = c.zoom * profondeur;
  const base = horizon(c, profondeur, 40);
  const debut = Math.floor((c.cam.x * profondeur - c.largeur / 2 / c.zoom) / largeurCol) - 1;
  const n = Math.ceil(c.largeur / (largeurCol * z)) + 3;
  for (let i = debut; i < debut + n; i++) {
    const h = (0.35 + hasard(i + profondeur * 100) * 0.65) * hMax;
    const x = c.largeur / 2 + (i * largeurCol - c.cam.x * profondeur) * z;
    c.ctx.fillStyle = couleur;
    c.ctx.fillRect(
      Math.floor(x),
      Math.floor(base - h * z),
      Math.ceil(largeurCol * z * 0.92),
      Math.ceil(h * z + c.hauteur),
    );
    if (!fenetre) continue;
    c.ctx.fillStyle = fenetre;
    for (let fy = 14; fy < h - 10; fy += 18) {
      for (let fx = 10; fx < largeurCol - 16; fx += 16) {
        if (hasard(i * 31 + fy * 7 + fx) < 0.45) continue;
        c.ctx.fillRect(
          Math.floor(x + fx * z),
          Math.floor(base - (h - fy) * z),
          Math.ceil(5 * z),
          Math.ceil(7 * z),
        );
      }
    }
  }
}

function montagnes(c: Cadre, profondeur: number, couleur: string, hMax: number): void {
  const pas = 260;
  const z = c.zoom * profondeur;
  const base = horizon(c, profondeur, 60);
  const debut = Math.floor((c.cam.x * profondeur - c.largeur / 2 / c.zoom) / pas) - 2;
  c.ctx.fillStyle = couleur;
  c.ctx.beginPath();
  c.ctx.moveTo(0, c.hauteur);
  for (let i = debut; i < debut + c.largeur / (pas * z) + 4; i++) {
    const x = c.largeur / 2 + (i * pas - c.cam.x * profondeur) * z;
    c.ctx.lineTo(x, base);
    c.ctx.lineTo(x + (pas / 2) * z, base - (0.4 + hasard(i) * 0.6) * hMax * z);
  }
  c.ctx.lineTo(c.largeur, base);
  c.ctx.lineTo(c.largeur, c.hauteur);
  c.ctx.fill();
}

function eau(c: Cadre, couleur: string): void {
  const y = horizon(c, 0.3, 30);
  c.ctx.fillStyle = couleur;
  c.ctx.fillRect(0, Math.floor(y), c.largeur, c.hauteur);
  c.ctx.fillStyle = '#5c95d4';
  const k = Math.max(2, Math.round(c.zoom));
  for (let i = 0; i < 40; i++) {
    const x = (hasard(i) * c.largeur * 1.5 - c.cam.x * c.zoom * 0.3 + c.temps * 8) % (c.largeur * 1.5);
    c.ctx.fillRect(
      Math.floor(x < 0 ? x + c.largeur * 1.5 : x),
      Math.floor(y + 6 * k + hasard(i + 9) * 30 * k),
      6 * k,
      k,
    );
  }
}

export function dessineFond(c: Cadre, p: Palette): void {
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  ciel(c, p);
  astre(c, p);
  if (p.neige) {
    montagnes(c, 0.15, '#e8f2fc', 380);
    montagnes(c, 0.3, p.loin, 240);
  } else {
    if (p.eau) eau(c, p.eau);
    immeubles(c, 0.25, p.loin, null, 260);
  }
  immeubles(c, 0.45, p.proche, p.fenetre, p.neige ? 120 : 200);
}

/** Flocons devant tout (ambiance neige). */
export function dessineNeige(c: Cadre): void {
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  c.ctx.fillStyle = '#ffffff';
  const k = Math.max(2, Math.round(c.zoom * 0.8));
  for (let i = 0; i < 90; i++) {
    const vitesse = 30 + hasard(i) * 50;
    const x = (hasard(i + 1) * c.largeur - c.cam.x * c.zoom * 0.8 + Math.sin(c.temps + i) * 20) % c.largeur;
    const y = (hasard(i + 2) * c.hauteur + c.temps * vitesse * c.zoom - c.cam.y * c.zoom * 0.8) % c.hauteur;
    c.ctx.fillRect(Math.floor(x < 0 ? x + c.largeur : x), Math.floor(y < 0 ? y + c.hauteur : y), k, k);
  }
}
