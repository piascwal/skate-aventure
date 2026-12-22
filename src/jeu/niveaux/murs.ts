/* Murs du quai : une façade de pierre dessinée derrière la piste (image de la banque), dont le couronnement
   en béton est un sol dur. On passe devant les murs en roulant sur le quai ; un ressort posé à leur pied
   lance sur leur dessus, et d'un mur au suivant, plus haut, en escalier. Rater un ressort : on reste
   en dessous, le quai continue devant les murs. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { type Bond, type Point, retombe } from './verticale';

/** l'image « <lieu>-mur » dans le monde : largeur, hauteur, maçonnerie seule (variante 1) et couronnement */
interface ImageMur {
  prop: string;
  largeur: number;
  hauteur: number;
  corps: number;
  couronnement: number;
}

const MURS: Record<string, ImageMur> = {
  port: { prop: 'port-mur', largeur: 1050, hauteur: 258, corps: 226, couronnement: 3 },
  ville: { prop: 'ville-mur', largeur: 1050, hauteur: 208, corps: 168, couronnement: 3 },
  // même densité que le port (0,586 unité par pixel), le dessus en bois vu de haut fait 20 pixels
  // béton du bord de mer : 468 × 84 pixels, tranche de 52 pixels à empiler, roulage sur le bord du haut
  plage: { prop: 'plage-mur', largeur: 274, hauteur: 49, corps: 30, couronnement: 2 },
  hangar: { prop: 'hangar-mur', largeur: 437, hauteur: 188, corps: 151, couronnement: 12 },
};

const murDu = (k: Constructeur): ImageMur => MURS[k.lieu] ?? MURS.port!;
/** Le lieu a-t-il son image de mur ? */
export const aSonMur = (k: Constructeur): boolean => MURS[k.lieu] !== undefined;
/** ressort au pied d'un mur : assez penché pour arriver sur le dessus avec de l'élan */
const LANCER: Bond = { angle: 25 };
/** au plus : la hauteur atteinte par LANCER, moins une marge pour se poser */
export const MONTEE_MAX = 240;
/** on se pose sur le dessus à cette distance de son bord */
const MARGE = 200;
const RESSORT_DU_BOUT = 70;
/** la façade descend sous le quai (le quai la cache) */
const SOUS_LE_QUAI = 40;
const ECHANTILLONS = 8;

/** Le point le plus bas du quai entre x0 et x1 (le pied de la façade doit être caché sous lui). */
function piedSous(k: Constructeur, sol: Trace, x0: number, x1: number): number {
  let y = -Infinity;
  for (let i = 0; i <= ECHANTILLONS; i++) y = Math.max(y, k.yA(sol, x0 + ((x1 - x0) * i) / ECHANTILLONS));
  return y + SOUS_LE_QUAI;
}

/** Une colonne de façade : maçonnerie empilée jusqu'au pied, puis le haut avec son couronnement. */
function colonne(k: Constructeur, x: number, y: number, yBas: number, coupe: number): void {
  const MUR = murDu(k);
  const largeur = MUR.largeur;
  const cx = x + (largeur * coupe) / 2;
  const fond = y;
  const commun = { prop: MUR.prop, echelle: 1, profondeur: 1, largeur, fond, coupe };
  const haut = y - MUR.couronnement + MUR.hauteur;
  for (let b = haut + MUR.corps; b - MUR.corps < yBas; b += MUR.corps) {
    k.decors.push({ ...commun, variante: 1, x: cx, y: b });
  }
  k.decors.push({ ...commun, variante: 0, x: cx, y: haut });
}

/** Façade de mur illustrée de x à x + largeur, dessus à la hauteur y, jusqu'à yBas. */
export function facadeDeMur(k: Constructeur, x: number, y: number, largeur: number, yBas: number): void {
  const l = murDu(k).largeur;
  for (let x0 = x; x0 < x + largeur - 1; x0 += l) {
    colonne(k, x0, y, yBas, Math.min(1, (x + largeur - x0) / l));
  }
}

/** Mur dont le dessus va de x à x + largeur à la hauteur y ; renvoie le tracé de son dessus. */
export function mur(k: Constructeur, sol: Trace, x: number, y: number, largeur: number): Trace {
  facadeDeMur(k, x, y, largeur, piedSous(k, sol, x, x + largeur));
  const dessus = k.plateforme(x, y, largeur);
  k.illustres.push(dessus.id);
  return dessus;
}

/** Ressort en `depart` vers un mur de `largeur` posé `montee` plus haut ; renvoie le dessus du mur. */
export function murParRessort(
  k: Constructeur,
  sol: Trace,
  depart: Point,
  montee: number,
  largeur: number,
): Trace {
  k.ressortEn(depart.x, depart.y, LANCER.angle);
  const pose = retombe(k, depart, LANCER, depart.y - Math.min(montee, MONTEE_MAX));
  const dessus = mur(k, sol, pose.x - MARGE, pose.y, largeur);
  k.boost(dessus, pose.x + 60);
  return dessus;
}

/** Murs en escalier depuis le quai en x : un ressort au bout de chacun lance sur le suivant. */
export function mursEnEscalier(
  k: Constructeur,
  sol: Trace,
  x: number,
  marches: readonly { montee: number; largeur: number }[],
): Trace {
  let depart: Point = { x, y: k.yA(sol, x) };
  let dessus = sol;
  for (const m of marches) {
    dessus = murParRessort(k, sol, depart, m.montee, m.largeur);
    const fin = dessus.points[dessus.points.length - 1]!;
    depart = { x: fin.x - RESSORT_DU_BOUT, y: fin.y };
    k.etoilesLigne(fin.x - 420, fin.y - 30, 5, 40);
  }
  return dessus;
}

/** Saut d'un tracé au mur suivant, `ecart` plus loin et `chute` plus bas : un gap nommé. */
export function murApres(
  k: Constructeur,
  sol: Trace,
  depuis: Trace,
  saut: { ecart: number; chute: number; largeur: number; nom: string; points: number },
): Trace {
  const fin = depuis.points[depuis.points.length - 1]!;
  const x = fin.x + saut.ecart;
  const dessus = mur(k, sol, x, fin.y + saut.chute, saut.largeur);
  k.etoilesArc(fin.x - 20, fin.y - 30, 5, saut.ecart + 40, 70);
  k.gaps.push({ nom: saut.nom, x0: fin.x, x1: x, vers: dessus.id, points: saut.points });
  return dessus;
}

/** Fin d'un dessus de mur : une rampe qui redescend jusqu'au quai en xFin. */
export function rampeVersLeQuai(k: Constructeur, sol: Trace, depuis: Trace, xFin: number): void {
  const fin = depuis.points[depuis.points.length - 1]!;
  const t = new Tortue(fin.x, fin.y);
  t.rejoint(xFin, k.yA(sol, xFin), Math.min(260, (xFin - fin.x) / 4));
  const rampe = k.ajoute(t, 'plateforme');
  rampe.depuisMur = true;
  k.relie(depuis, rampe);
  k.relie(rampe, sol, rampe.longueur, k.sA(sol, xFin));
  k.etoilesSur(rampe, rampe.longueur * 0.3, rampe.longueur * 0.9, 10);
}
