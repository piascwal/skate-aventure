/* Dessin d'un chapitre de l'histoire : le décor du prochain niveau (avec son public), la bande à MAT
   sur scène qui joue ses animations 8 bits, une bulle qui s'écrit lettre à lettre, des bandes noires
   de cinéma et le titre du chapitre. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Cinematique, DUREE_TITRE, lettresVisibles, repliqueEnCours } from '../jeu/histoire/cinematique';
import { type Perso } from '../jeu/histoire/scenario';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Anim } from '../moteur/banque';
import { etalonnage } from './effets';
import { dessineFond, dessineNeige } from './fond';
import { pixelTexte } from './hud';
import { PALETTES } from './palette';
import { ecrisTexte, largeurTexte } from './police';
import { dessinePublic } from './public';
import { type Visuels } from './scene';
import { dessineImageAnim } from './sprite';
import { dessineTerrain } from './terrain';
import { type Cadre, repereEcran, repereMonde } from './vue';

const ECART_PERSOS = 64;
const COULEURS: Record<Perso, string> = { mat: '#ff5a4a', clem: '#ffd84a', roro: '#4ab0ff' };
const NOMS: Record<Perso, string> = { mat: 'MAT', clem: 'CLEM', roro: 'RORO' };
const LETTRES_PAR_LIGNE = 26;

export interface Plateau {
  sol: Trace;
  ambiance: Ambiance;
}

function animDe(v: Visuels, perso: Perso, nom: string): Anim | undefined {
  const anims = perso === 'mat' ? v.res.anims : v.res.amis.get(perso);
  return anims?.get(nom) ?? anims?.get('p8_repos');
}

function imageDe(a: Anim, t: number): number {
  const n = Math.floor(t * a.fps);
  return a.loop ? n % a.frames : Math.min(a.frames - 1, n);
}

function persos(c: Cadre, cin: Cinematique, v: Visuels): Map<Perso, { x: number; y: number }> {
  const scene = cin.chapitre.scene;
  const r = repliqueEnCours(cin);
  const places = new Map<Perso, { x: number; y: number }>();
  scene.forEach((perso, i) => {
    const x = c.cam.x + (i - (scene.length - 1) / 2) * ECART_PERSOS;
    const parle = r?.qui === perso;
    const nom = parle ? r.anim : (r?.autres?.[perso] ?? 'p8_repos');
    const a = animDe(v, perso, nom);
    places.set(perso, { x, y: 0 });
    if (!a) return;
    const t = parle ? cin.temps : cin.horloge;
    const regard: 1 | -1 =
      i === 0 ? 1 : i === scene.length - 1 ? -1 : scene.indexOf(r?.qui ?? perso) < i ? -1 : 1;
    const sautille = parle && nom === 'p8_repos' ? Math.abs(Math.sin(cin.temps * 9)) * 2 : 0;
    dessineImageAnim(c.ctx, a, imageDe(a, t), { x, y: -sautille, angle: 0, sens: regard });
  });
  return places;
}

function decoupe(texte: string): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(' ')) {
    if (ligne && (ligne + ' ' + mot).length > LETTRES_PAR_LIGNE) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = ligne ? `${ligne} ${mot}` : mot;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

function bulle(c: Cadre, cin: Cinematique, places: Map<Perso, { x: number; y: number }>): void {
  const r = repliqueEnCours(cin);
  if (!r) return;
  const place = places.get(r.qui);
  if (!place) return;
  repereEcran(c);
  const k = pixelTexte(c);
  const texte = r.texte.slice(0, lettresVisibles(cin));
  const lignes = decoupe(r.texte).map((_, i, toutes) => {
    const avant = toutes.slice(0, i).join(' ').length + (i ? 1 : 0);
    return texte.slice(avant, avant + toutes[i]!.length);
  });
  const l = Math.max(...decoupe(r.texte).map((x) => largeurTexte(x, k))) + k * 8;
  const h = decoupe(r.texte).length * k * 10 + k * 6;
  const tete = {
    x: c.largeur / 2 + (place.x - c.cam.x) * c.zoom,
    y: c.hauteur / 2 + (-62 - c.cam.y) * c.zoom,
  };
  const x = Math.max(k * 4, Math.min(c.largeur - l - k * 4, tete.x - l / 2));
  const y = Math.max(c.hauteur * 0.13, tete.y - h - k * 8);
  const ctx = c.ctx;
  ctx.fillStyle = '#000';
  ctx.fillRect(x - k, y - k, l + 2 * k, h + 2 * k);
  ctx.fillRect(tete.x - k * 3, y + h, k * 6, k * 3);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, l, h);
  ctx.fillRect(tete.x - k * 2, y + h - k, k * 4, k * 3);
  ctx.fillRect(tete.x - k, y + h + k, k * 2, k * 2);
  lignes.forEach((ligne, i) =>
    ecrisTexte(ctx, ligne, x + k * 4, y + k * 4 + i * k * 10, k, '#1a1a24', 'gauche', null),
  );
  const nom = NOMS[r.qui];
  ctx.fillStyle = COULEURS[r.qui];
  ctx.fillRect(x, y - k * 11, largeurTexte(nom, k) + k * 6, k * 10);
  ecrisTexte(ctx, nom, x + k * 3, y - k * 9, k, '#fff');
  if (lettresVisibles(cin) >= r.texte.length && Math.floor(cin.horloge * 3) % 2 === 0) {
    ctx.fillStyle = '#1a1a24';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + l - k * (6 - i), y + h - k * (5 - i), k, k * (5 - 2 * i));
  }
}

function bandesEtTitre(c: Cadre, cin: Cinematique): void {
  repereEcran(c);
  const entree = Math.min(1, cin.horloge * 3);
  const bande = c.hauteur * 0.09 * entree;
  c.ctx.fillStyle = '#000';
  c.ctx.fillRect(0, 0, c.largeur, bande);
  c.ctx.fillRect(0, c.hauteur - bande, c.largeur, bande);
  if (cin.index >= 0) return;
  const k = pixelTexte(c) * 2;
  const a = Math.min(1, cin.temps * 3, (DUREE_TITRE - cin.temps) * 4);
  c.ctx.globalAlpha = Math.max(0, a);
  c.ctx.fillStyle = '#000000a0';
  c.ctx.fillRect(0, c.hauteur * 0.4, c.largeur, k * 14);
  ecrisTexte(
    c.ctx,
    cin.chapitre.titre,
    c.largeur / 2,
    c.hauteur * 0.4 + k * 3.5,
    k,
    '#ffd84a',
    'centre',
    '#ff4a4a',
  );
  c.ctx.globalAlpha = 1;
}

/** Public derrière la bande, sur toute la scène. */
const GRADINS = { x0: 0, pas: 15, ys: Array.from({ length: 200 }, () => -14) };

/** Une image de cinématique. */
export function dessineCinematique(
  base: Omit<Cadre, 'cam' | 'vue' | 'zoom'>,
  cin: Cinematique,
  v: Visuels,
  plateau: Plateau,
): void {
  const zoom = Math.min(base.largeur, base.hauteur) / 190;
  const vue = { largeur: base.largeur / zoom, hauteur: base.hauteur / zoom };
  const cam = { x: 400 + cin.horloge * 6, y: -52, regard: 0, secousse: 0 };
  const c: Cadre = { ...base, zoom, vue, cam };
  const palette = PALETTES[plateau.ambiance];
  const r = repliqueEnCours(cin);
  dessineFond(c, palette, plateau.ambiance);
  if (cin.chapitre.foule) dessinePublic(c, [GRADINS], v.res, palette, r?.public ? 1 : 0.1);
  repereMonde(c);
  dessineTerrain(c, [plateau.sol], palette);
  const places = persos(c, cin, v);
  if (palette.neige) dessineNeige(c);
  etalonnage(c, palette);
  bulle(c, cin, places);
  bandesEtTitre(c, cin);
}
