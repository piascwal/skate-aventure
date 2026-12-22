/* Logo de l'application, composé avec les images de la banque (aucune image dans ce dépôt) : le père (MAT) et
   le fils (MAR-1) sautent devant le soleil du port. Écrit dans public/icone/ les tailles demandées par
   manifest.webmanifest, plus celle de l'iPhone et l'icône d'onglet. À lancer après `npm run sprites`. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const RACINE = new URL('..', import.meta.url).pathname;
const SPRITES = join(RACINE, 'public', 'sprites');
const SORTIE = join(RACINE, 'public', 'icone');
const TAILLE = 512;
/** côté du décor avant agrandissement : un pixel du port devient un carré de 2 × 2 */
const DECOR = TAILLE / 2;
const CASE = 256;
const CONTOUR = { epaisseur: 6, couleur: [255, 236, 178] };
/** les deux skateurs tiennent dans le cercle qu'Android peut découper (80 % de l'icône) */
const PERSOS = [
  { planche: 'mat/p8_skate_speciaux', ligne: 2, image: 0, echelle: 1.8, centre: 215, bas: 430 },
  { planche: 'mar-1/p8_skate_grabs', ligne: 2, image: 0, echelle: 1.4, centre: 325, bas: 460 },
];

const prop = (nom, left, top, height) =>
  sharp(join(SPRITES, 'props', nom, 'image.png'))
    .extract({ left, top, width: DECOR, height })
    .toBuffer();

/** Le soleil du port, posé sur l'horizon de la mer. */
async function decor() {
  const haut = 222;
  const mer = 126;
  const petit = await sharp({
    create: { width: DECOR, height: DECOR, channels: 4, background: '#1a1020' },
  })
    .composite([
      { input: await prop('port-ciel', 256, 210, haut), left: 0, top: 0 },
      { input: await prop('port-lointain', 250, CASE - mer, mer), left: 0, top: DECOR - mer },
    ])
    .png()
    .toBuffer();
  return sharp(petit).resize(TAILLE, TAILLE, { kernel: 'nearest' }).png().toBuffer();
}

/** Remplit de crème tout pixel transparent à moins de `epaisseur` du personnage, comme un autocollant. */
function ajouteContour({ data, info }) {
  const { epaisseur: e, couleur } = CONTOUR;
  const sortie = Buffer.from(data);
  const plein = (x, y) =>
    x >= 0 && y >= 0 && x < info.width && y < info.height && data[(y * info.width + x) * 4 + 3] > 100;
  const voisins = [];
  for (let dy = -e; dy <= e; dy++)
    for (let dx = -e; dx <= e; dx++) if (dx * dx + dy * dy <= e * e + 2) voisins.push([dx, dy]);
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (plein(x, y) || !voisins.some(([dx, dy]) => plein(x + dx, y + dy))) continue;
      sortie.set([...couleur, 255], i);
    }
  return sharp(sortie, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

async function personnage({ planche, ligne, image, echelle, centre, bas }) {
  const vignette = await sharp(join(SPRITES, 'animations', `${planche}.webp`))
    .extract({ left: image * CASE, top: ligne * CASE, width: CASE, height: CASE })
    .png()
    .toBuffer();
  const rogne = await sharp(vignette).trim({ threshold: 0 }).png().toBuffer({ resolveWithObject: true });
  const marge = CONTOUR.epaisseur;
  const brut = await sharp(rogne.data)
    .resize(Math.round(rogne.info.width * echelle), Math.round(rogne.info.height * echelle))
    .extend({ top: marge, bottom: marge, left: marge, right: marge, background: '#0000' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    input: await ajouteContour(brut),
    left: Math.round(centre - brut.info.width / 2),
    top: bas - brut.info.height,
  };
}

const plein = await sharp(await decor())
  .composite(await Promise.all(PERSOS.map(personnage)))
  .png()
  .toBuffer();
const coins = Buffer.from(
  `<svg width="${TAILLE}" height="${TAILLE}"><rect width="100%" height="100%" rx="96"/></svg>`,
);
const arrondi = await sharp(plein)
  .composite([{ input: coins, blend: 'dest-in' }])
  .png()
  .toBuffer();

mkdirSync(SORTIE, { recursive: true });
const ecrit = (source, taille, nom) =>
  sharp(source)
    .resize(taille, taille)
    .png({ palette: true })
    .toFile(join(SORTIE, `${nom}.png`));
await Promise.all([
  ecrit(arrondi, 512, 'icone-512'),
  ecrit(arrondi, 192, 'icone-192'),
  ecrit(arrondi, 48, 'onglet'),
  ecrit(plein, 512, 'masque-512'),
  ecrit(plein, 192, 'masque-192'),
  ecrit(plein, 180, 'iphone'),
]);
console.log("logo de l'application écrit dans public/icone");
