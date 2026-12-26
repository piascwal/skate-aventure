/* Les missions à l'écran. Dans le monde : lettres et points de stats (images de la banque), planche cachée et panneau du
   grab demandé, dessinés en code en gros pixels. Par-dessus : le mot S-K-A-T-E, sous le score, quand on vient de prendre une lettre, et l'annonce
   d'une mission réussie, en bas au milieu, loin du skateur et des boutons. */
import { type Annonce, LETTRES, type Objet, type Suivi } from '../jeu/missions/suivi';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { dessinePlancheSeule } from './planche-code';
import { DENSITE, UNITE_PAR_PIXEL, echelleInterface } from './pixels';
import { ecrisTexte, largeurTexte } from './police';
import { type Cadre, repereEcran, repereMonde, visibleX } from './vue';

const OR = '#ffd84a';
const ENCRE = '#1a1020';
const CREME = '#ffecb2';
const VERT = '#6cff8a';
const ROUGE = '#dc3a1e';
const VIOLET = '#3a2f55';
/** gros pixel des objets dessinés en code (unités) */
const PX = 2;
/** pixel des lettres et des points de stats : le même que celui des personnages (unités) */
const PX_IMAGE = UNITE_PAR_PIXEL * DENSITE;
/** tours par seconde de la planche */
const TOURS = 0.45;
/** place du mot S-K-A-T-E sous le score (pixels d'interface) ; plus bas quand le jury affiche sa note */
const Y_MOT = 104;
const Y_MOT_CONTEST = 122;
const CASE = 11;
const HAUTEUR_ANNONCE = 27;
const BAS_ANNONCE = 12;
/** écran debout : au-dessus des boutons tactiles */
const BAS_ANNONCE_DEBOUT = 135;
/** durée d'entrée et de sortie de l'annonce (s) */
const GLISSE = 0.2;

type Ctx = CanvasRenderingContext2D;

function cadre(ctx: Ctx, x: number, y: number, l: number, h: number, bord: string, fond: string): void {
  ctx.fillStyle = ENCRE;
  ctx.fillRect(x - l / 2 - 2 * PX, y - h / 2 - PX, l + 4 * PX, h + 2 * PX);
  ctx.fillRect(x - l / 2 - PX, y - h / 2 - 2 * PX, l + 2 * PX, h + 4 * PX);
  ctx.fillStyle = bord;
  ctx.fillRect(x - l / 2 - PX, y - h / 2 - PX, l + 2 * PX, h + 2 * PX);
  ctx.fillStyle = fond;
  ctx.fillRect(x - l / 2 + PX, y - h / 2 + PX, l - 2 * PX, h - 2 * PX);
}

/** Rayons qui clignotent autour d'un objet : on le voit de loin. */
function rayons(ctx: Ctx, x: number, y: number, r: number, temps: number, couleur: string): void {
  const long = Math.floor(temps * 4) % 2 ? 4 : 7;
  ctx.fillStyle = couleur;
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const)
    for (let k = 0; k < long; k += 2) ctx.fillRect(x + i * (r + k) - 1, y + j * (r + k) - 1, PX, PX);
}

/** Une image de la banque, centrée en (x, y). */
function image(ctx: Ctx, img: ImageRognee | undefined, x: number, y: number): void {
  if (!img) return;
  const [l, h] = [img.largeur * PX_IMAGE, img.hauteur * PX_IMAGE];
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, x - l / 2, y - h / 2, l, h);
}

function objet(c: Cadre, s: Suivi, o: Objet, { props }: Ressources): void {
  const y = Math.round(o.y + Math.sin(c.temps * 3 + o.x) * 3);
  const x = Math.round(o.x);
  if (o.genre === 'lettre') {
    rayons(c.ctx, x, y, 21, c.temps, CREME);
    return image(c.ctx, props.get('lettres-skate')?.images[o.numero], x, y);
  }
  if (o.genre === 'stat') {
    rayons(c.ctx, x, y, 19, c.temps, VERT);
    return image(c.ctx, props.get('point-stats')?.images[0], x, y);
  }
  rayons(c.ctx, x, y, 27, c.temps, s.fiche.planche.modele.dominante);
  dessinePlancheSeule(c.ctx, s.fiche.planche.modele, x, y, (c.temps * TOURS) % 1);
}

/** Avant le saut : le grab demandé et sa direction. */
function panneauGrab(c: Cadre, s: Suivi, p: Vec): void {
  const texte = `${s.fiche.grab.nom} ${s.fiche.grab.direction}`;
  const l = largeurTexte(texte, 1.5) + 12;
  const y = p.y - 84;
  c.ctx.fillStyle = ENCRE;
  c.ctx.fillRect(p.x - PX, y, 2 * PX, 84);
  cadre(c.ctx, p.x, y, l, 20, CREME, VIOLET);
  ecrisTexte(c.ctx, texte, p.x - l / 2 + 6, y - 5, 1.5, CREME);
}

export function dessineObjetsMissions(c: Cadre, s: Suivi, res: Ressources): void {
  repereMonde(c);
  const [x0, x1] = visibleX(c, 60);
  const { panneau } = s;
  if (panneau && !s.faites.has('grab') && panneau.x > x0 && panneau.x < x1) panneauGrab(c, s, panneau);
  for (const o of s.objets) if (!o.pris && o.x > x0 && o.x < x1) objet(c, s, o, res);
}

/** Le mot S-K-A-T-E : une case par lettre, aux couleurs des lettres à ramasser quand on l'a. */
function mot(c: Cadre, s: Suivi, y: number, k: number): void {
  LETTRES.forEach((l, i) => {
    const x = (6 + i * (CASE + 1)) * k;
    const prise = s.lettres.has(i);
    c.ctx.fillStyle = ENCRE;
    c.ctx.fillRect(x, y, CASE * k, CASE * k);
    c.ctx.fillStyle = prise ? ROUGE : '#4a3a5e';
    c.ctx.fillRect(x + k, y + k, (CASE - 2) * k, (CASE - 2) * k);
    ecrisTexte(c.ctx, l, x + 3 * k, y + 2 * k, k, prise ? CREME : '#8a7a9e', 'gauche', null);
  });
}

function annonce(c: Cadre, a: Annonce, k: number): void {
  const l = Math.max(largeurTexte(a.titre, k), largeurTexte(a.texte, k)) + 16 * k;
  // elle monte du bas de l'écran, puis y redescend
  const cache = 1 - Math.min(1, a.vie / GLISSE, (a.duree - a.vie) / GLISSE);
  const x = Math.round((c.largeur - l) / 2);
  const bas = c.hauteur > c.largeur ? BAS_ANNONCE_DEBOUT : BAS_ANNONCE;
  const y = Math.round(c.hauteur - (HAUTEUR_ANNONCE + bas) * k * (1 - cache));
  c.ctx.fillStyle = ENCRE;
  c.ctx.fillRect(x - k, y - k, l + 2 * k, (HAUTEUR_ANNONCE + 2) * k);
  c.ctx.fillStyle = VIOLET;
  c.ctx.fillRect(x, y, l, HAUTEUR_ANNONCE * k);
  c.ctx.fillStyle = OR;
  c.ctx.fillRect(x, y, l, 2 * k);
  ecrisTexte(c.ctx, a.titre, c.largeur / 2, y + 6 * k, k, OR, 'centre', ENCRE);
  ecrisTexte(c.ctx, a.texte, c.largeur / 2, y + 16 * k, k, CREME, 'centre', ENCRE);
}

export function dessineMissions(c: Cadre, s: Suivi, contest: boolean): void {
  repereEcran(c);
  const k = echelleInterface(c.largeur, c.hauteur);
  if (s.motVisible > 0) mot(c, s, (contest ? Y_MOT_CONTEST : Y_MOT) * k, k);
  const a = s.annonces[0];
  if (a) annonce(c, a, k);
}
