/* Les commentaires sous leur vidéo : deux ou trois qu'on lit, en haut, et la foule des inconnus qui défile dessous. */
import { type Foule } from '../jeu/histoire/papier/foule';
import { type Commentaire, type Ecran } from '../jeu/histoire/papier/types';
import { decoupe } from '../jeu/histoire/recits';
import { type Ressources } from '../moteur/banque';
import { type Calque } from './clip';
import { ecrisTexte, largeurTexte } from './police';
import {
  BLANC,
  boite,
  type Boite,
  ENTREE,
  FOND,
  GRIS,
  LIGNE,
  nombre,
  NUIT,
  OR,
  ROUGE,
  surgit,
} from './page-video';

/** les commentaires à lire s'écrivent un peu plus gros que le reste */
const LISIBLE = 1.25;
const INTERLIGNE = 11;
const PHOTO = 18;
/** hauteur d'un commentaire de la foule */
const RANG = 24;
const DOUX = '#cfc6dc';

const TEINTES = ['#4a9ad8', '#d86a8a', '#5ab07a', '#c88a3a', '#8a6ad8', '#3aa8a0'];
/** les photos de profil viennent du public de la banque */
const TETES = [
  'public-rider-skate-casquette',
  'public-rideuse',
  'public-surfeuse',
  'public-rider-skate-dreads',
  'public-ado',
  'public-skateuse',
  'public-rider-skate-bonnet',
  'public-touriste',
  'public-livreuse',
  'public-tatoue',
  'public-employe',
  'public-filmeuse',
  'public-enfant',
  'public-papi',
  'public-dj',
  'public-rider-skate-bleu',
  'public-rider-roller-chemise',
  'public-rider-roller-patineuse',
  'public-sauveteur',
];

/** Nombre tiré du nom : la même personne garde sa photo et sa couleur. */
const graine = (nom: string): number => [...nom].reduce((n, l) => (n * 31 + l.charCodeAt(0)) % 9973, 7);

function mamie(c: Calque, x: number, y: number): void {
  boite(c, '#7a5a9a', [x, y, PHOTO, PHOTO]);
  for (const [couleur, a, b, l, h] of [
    ['#e8e4f0', 6, 1, 6, 4],
    ['#e8e4f0', 4, 4, 10, 9],
    ['#f0c8a8', 5, 7, 8, 7],
    ['#1a1a24', 5, 9, 3, 2],
    ['#1a1a24', 10, 9, 3, 2],
    ['#c2402f', 7, 12, 4, 1],
    ['#d86a8a', 3, 14, 12, 4],
  ] as const)
    boite(c, couleur, [x + a, y + b, l, h]);
}

/** Photo de profil : une tête du public, ou (une personne sur trois) l'initiale sur un fond de couleur. */
function photo(c: Calque, res: Ressources, de: string, x: number, y: number): void {
  if (de === 'MAMIE') return mamie(c, x, y);
  const officiel = de === 'LE FISE';
  const g = graine(de);
  const img = officiel || g % 3 === 0 ? undefined : res.pnjs.get(TETES[(g >> 2) % TETES.length]!)?.images[0];
  boite(c, officiel ? OR : TEINTES[g % TEINTES.length]!, [x, y, PHOTO, PHOTO]);
  if (img) {
    const cote = Math.min(img.largeur, img.hauteur * 0.42);
    const gauche = img.sx + (img.largeur - cote) / 2;
    c.ctx.drawImage(img.source, gauche, img.sy, cote, cote, x, y, PHOTO, PHOTO);
    return;
  }
  const lettre = officiel ? 'F' : de[0]!;
  ecrisTexte(c.ctx, lettre, x + PHOTO / 2, y + 3, 2 * c.k, officiel ? NUIT : BLANC, 'centre', null);
}

const COEUR = ['.#.#.', '#####', '#####', '.###.', '..#..'];

function coeur(c: Calque, x: number, y: number): void {
  COEUR.forEach((l, j) => [...l].forEach((p, i) => p === '#' && boite(c, ROUGE, [x + i, y + j, 1, 1])));
}

interface Mise {
  taille: number;
  lignes: string[];
  haut: number;
}

/** Le texte à lire, coupé à la largeur de la colonne, et la hauteur qu'il demande. */
function mise(c: Calque, texte: string, l: number): Mise {
  const taille = Math.max(c.k, Math.round(LISIBLE * c.z) / c.z);
  const lignes = decoupe(texte, Math.floor((l - PHOTO - 6) / (6 * taille)));
  return { taille, lignes, haut: Math.max(PHOTO, 11 + lignes.length * INTERLIGNE) + 9 };
}

/** Un commentaire à lire, arrivé depuis `d` secondes : photo, nom, texte, et ses cœurs. */
function aLire(c: Calque, res: Ressources, m: Commentaire, d: number, [x, y, l]: Boite): void {
  const { ctx, k } = c;
  const { taille, lignes, haut } = mise(c, m.texte, l);
  const gauche = x + PHOTO + 6;
  const dy = (1 - surgit(Math.min(1, d / ENTREE))) * 40;
  boite(c, FOND, [x - 3, y - 3 + dy, l + 6, haut]);
  // il s'allume en arrivant, comme une notification
  if (d < 0.5) boite(c, `rgba(255,216,74,${0.35 * (1 - d / 0.5)})`, [x - 3, y - 3 + dy, l + 6, haut - 3]);
  photo(c, res, m.de, x, y + dy);
  ecrisTexte(ctx, m.de, gauche, y + dy, k, OR, 'gauche', null);
  const apres = gauche + largeurTexte(m.de, k) + 8;
  coeur(c, apres, y + dy + 1);
  ecrisTexte(ctx, String(3 + ((m.texte.length * 7) % 90)), apres + 8, y + dy, k, GRIS, 'gauche', null);
  lignes.forEach((texte, i) =>
    ecrisTexte(ctx, texte, gauche, y + dy + 11 + i * INTERLIGNE, taille, BLANC, 'gauche', null),
  );
  boite(c, LIGNE, [x, y + haut - 5 + dy, l, k]);
}

/** Les inconnus : ils montent et passent sous ceux qu'on lit, coupés par le bas de la page. */
function inconnus(c: Calque, res: Ressources, f: Foule, d: number, [x, y, l, h]: Boite): void {
  if (h <= 0) return;
  const { ctx, k } = c;
  const passes = f.debit * d;
  const arrives = f.debit ? Infinity : Math.floor(d / 0.45);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 3, y - 3, l + 6, h + 3);
  ctx.clip();
  for (let i = Math.floor(passes); i < passes + h / RANG + 1; i++) {
    if (i >= arrives || (!f.debit && i >= f.gens.length)) break;
    const [de, texte] = f.gens[i % f.gens.length]!;
    const cy = Math.round((y + (i - passes) * RANG) * c.z) / c.z;
    photo(c, res, de, x, cy);
    ecrisTexte(ctx, de, x + PHOTO + 6, cy, k, GRIS, 'gauche', null);
    ecrisTexte(ctx, texte, x + PHOTO + 6, cy + 10, k, DOUX, 'gauche', null);
  }
  ctx.restore();
}

/** Combien de commentaires à cet instant : ils montent avec les vues, jamais moins que ceux qu'on voit. */
export function compte(e: Ecran, t: number): number {
  const lus = e.commentaires.filter((m) => t > m.t).length;
  const u = Math.min(1, Math.max(0, (t - e.debut) / (e.jusque - e.debut)));
  const reste = e.commentaires.length - lus;
  return Math.max(1, Math.round(e.foule.total * u * u) - (e.foule.debit ? 0 : reste));
}

/** Toute la colonne : le nombre, ceux qu'on lit, puis la foule. */
export function commentaires(c: Calque, res: Ressources, e: Ecran, t: number, [x, y, l, h]: Boite): void {
  ecrisTexte(c.ctx, `COMMENTAIRES (${nombre(compte(e, t))})`, x, y, c.k, GRIS, 'gauche', null);
  const arrives = e.commentaires.filter((m) => t > m.t);
  let cy = y + 14;
  const hauts = arrives.map((m) => {
    const ici = cy;
    cy += mise(c, m.texte, l).haut * Math.min(1, (t - m.t) / ENTREE);
    return ici;
  });
  inconnus(c, res, e.foule, t - e.debut, [x, cy, l, y + h - cy]);
  arrives.forEach((m, i) => aLire(c, res, m, t - m.t, [x, hauts[i]!, l, h]));
}
