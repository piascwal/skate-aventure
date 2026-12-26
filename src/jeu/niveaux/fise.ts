/* Le FISE de Montpellier, la grande finale (toujours le dernier niveau). On part du haut de la méga-rampe :
   plongée, tremplin géant au-dessus de la table (le méga-gap), réception, puis le quarter géant : la flèche vers
   l'avant au-dessus fait sortir sur le deck du parcours street, sinon on y retombe pour un autre air. Le street
   course : escaliers et rampes, funbox, hubba, bowl, spine, et l'arrivée sous l'arche, devant les gradins. */
import { escalesDuFise } from './escales';
import { LONGUEUR_BOUQUET, bouquetDuFise } from './bouquets';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { moduleGeant } from './fise-ciel';
import { lignesDuFise } from './fise-lignes';
import { type Niveau } from './types';

/** hauteur du haut de la méga-rampe, puis du deck du street, au-dessus du bas de la méga-rampe */
const TOUR = -700;
const DECK = -460;
const RAYON_QUARTER = 170;
/** hauteur de la piste d'élan et de la table du méga-gap */
const TABLE = -200;

/** façade « fise-mur » sous le deck : taille dans le monde, distance sous le deck, nombre de rangs */
const SOUTIEN = { largeur: 376, hauteur: 180, sous: 118, rangs: 3, colonnes: 2 };
/** épaisseur de la tranche de bois du quarter, devant la façade */
const TRANCHE = 22;

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Sous le deck du street, vu d'en bas : l'échafaudage bâché qui le porte, à la suite du quarter géant. */
function soutien(k: Constructeur, x: number): void {
  const { largeur, hauteur, sous, rangs, colonnes } = SOUTIEN;
  for (let n = 0; n < rangs * colonnes; n++)
    k.decors.push({
      prop: 'fise-mur',
      variante: 1,
      echelle: 1,
      profondeur: 1,
      largeur,
      x: x + TRANCHE + ((n % colonnes) + 0.5) * largeur,
      y: DECK + sous + (Math.floor(n / colonnes) + 1) * hauteur,
    });
}

/** La méga-rampe : tour de départ, plongée, tremplin géant, table, réception, puis le quarter géant. */
function megaRampe(k: Constructeur): { tour: Trace; quarter: Trace } {
  const t = new Tortue(-600, TOUR).droit(500).rejoint(900, TABLE, 260).droit(500);
  const xTremplin = t.position.x;
  t.droit(160)
    .droit(520)
    .rejoint(xTremplin + 1300, 0, 160)
    .droit(700);
  const sol = k.ajoute(t, 'sol');
  k.tremplin(sol, xTremplin - 140, 140, 34);
  k.gaps.push({ nom: 'LE MÉGA GAP', x0: xTremplin, x1: xTremplin + 700, vers: sol.id, points: 1500 });
  k.etoilesArc(xTremplin, TABLE - 140, 9, 720, 260);
  k.etoilesSol(sol, -400, 6);
  k.boost(sol, bout(sol).x - 500);
  const p = bout(sol);
  const q = new Tortue(p.x, p.y).courbeVers(RAYON_QUARTER, -90).droit(-DECK - RAYON_QUARTER);
  const quarter = k.ajoute(q, 'module');
  k.relie(sol, quarter);
  k.etoilesLigne(bout(quarter).x - 10, DECK - 120, 4, 0, 50);
  k.public(sol, xTremplin + 1400, bout(sol).x - 100);
  k.decor('enceinte-34', sol, 200, { profondeur: 0.7 });
  k.decor('fise-portique', sol, -330, { largeur: 149 });
  for (const x of [-140, 330, 780]) k.decor('fise-drapeau', sol, x, { largeur: 31 });
  soutien(k, bout(quarter).x);
  return { tour: sol, quarter };
}

/** l'escalier illustré, au fond de la piste : rang de l'image dans « fise-kit-street », hauteur, et recul vers le haut */
const ESCALIER = { 300: { variante: 10, hauteur: 170 }, 380: { variante: 11, hauteur: 207 } } as const;
const RECUL_ESCALIER = 58;

/** Une volée de marches qui descend de `chute`, avec sa rampe à slider et le gap par-dessus. */
function marches(
  k: Constructeur,
  t: Tortue,
  longueur: keyof typeof ESCALIER,
  chute: number,
  nom: string,
  points: number,
): void {
  const haut = { ...t.position };
  t.rejoint(haut.x + longueur, haut.y + chute, 30);
  const { variante, hauteur } = ESCALIER[longueur];
  k.decors.push({
    prop: 'fise-kit-street',
    variante,
    echelle: 1,
    profondeur: 1,
    largeur: longueur,
    fond: longueur,
    x: haut.x + longueur / 2,
    y: haut.y - RECUL_ESCALIER + hauteur,
  });
  k.rail(haut.x + 20, haut.y - 46, longueur - 40, chute);
  k.etoilesLigne(haut.x + 30, haut.y - 90, 6, (longueur - 60) / 5, -chute / 5);
  k.gaps.push({ nom, x0: haut.x, x1: haut.x + longueur + 20, vers: -1, points });
}

/** Le street course sur le deck : marches, funbox, hubba, bowl, spine, et l'arrivée sous l'arche. */
function street(k: Constructeur, quarter: Trace): void {
  const p = bout(quarter);
  const t = new Tortue(p.x, p.y).droit(600);
  marches(k, t, 300, 110, 'LES MARCHES DU FISE', 700);
  const xFunbox = t.droit(500).position.x;
  t.rejoint(xFunbox + 160, t.position.y - 90, 60)
    .droit(380)
    .rejoint(xFunbox + 700, t.position.y, 60);
  t.droit(500);
  const xHubba = t.position.x;
  t.droit(700);
  marches(k, t, 380, 150, 'LE GRAND ESCALIER DU FISE', 900);
  t.droit(600);
  const deck = k.ajoute(t, 'sol');
  deck.liens.push({ s: 0, sens: -1, vers: quarter.id, sVers: quarter.longueur });
  for (const g of k.gaps) if (g.vers === -1) g.vers = deck.id;
  k.railSur(deck, xFunbox + 200, 40, 300).habillage = 'muret';
  k.etoilesAuDessus(deck, xFunbox + 220, 120, 7, 40);
  k.railSur(deck, xHubba + 100, 50, 480, 60);
  k.etoilesAuDessus(deck, xHubba + 120, 90, 9, 50);
  k.balise(deck, p.x + 300);
  // pas de public devant les deux escaliers : on voit leurs marches
  k.public(deck, p.x + 100, p.x + 590);
  k.public(deck, p.x + 915, xHubba + 690);
  k.public(deck, xHubba + 1095, bout(deck).x - 100);
  k.jury(deck, xHubba - 200);
  k.decor('stand-skate', deck, xFunbox - 250, { profondeur: 0.6 });
  final(k, moduleGeant(k, deck));
}

/** Le bowl, le spine et l'arrivée sous l'arche. */
function final(k: Constructeur, avant: Trace): void {
  const { lip } = k.demiLune(avant, 220, 200, 360);
  k.etoilesLigne(lip.x + 20, lip.y - 170, 5, 34);
  const t = new Tortue(lip.x, lip.y)
    .droit(900)
    .bosse(400, 120, 130)
    .droit(600 + LONGUEUR_BOUQUET);
  const xKicker = t.position.x;
  t.droit(2400);
  const sol = k.ajoute(t, 'sol');
  k.gaps.push({ nom: 'LE TRANSFERT DU SPINE', x0: lip.x + 920, x1: lip.x + 1280, vers: sol.id, points: 600 });
  k.etoilesArc(lip.x + 900, lip.y - 160, 6, 400, 80);
  bouquetDuFise(k, sol, xKicker - LONGUEUR_BOUQUET - 200);
  k.tremplin(sol, xKicker, 100, 30);
  k.etoilesSaut(sol, xKicker + 100, 8, 460, 160);
  k.public(sol, lip.x + 100, bout(sol).x - 200);
  k.decor('buvette', sol, xKicker + 1300, { profondeur: 0.6 });
  k.arrivee(sol, xKicker + 1000);
}

/** Toujours le dernier niveau : son numéro suit le nombre de niveaux. */
export function niveauFise(numero: number): Niveau {
  const k = new Constructeur();
  k.lieu = 'fise';
  const { tour, quarter } = megaRampe(k);
  street(k, quarter);
  lignesDuFise(k);
  escalesDuFise(k);
  const n = k.niveau({
    numero,
    nom: 'FISE DE MONTPELLIER',
    ambiance: 'fise',
    lieu: 'fise',
    depart: tour,
    deck: true,
    tempsReference: 89,
    paliers: [45000, 130000, 320000],
  });
  // la méga-rampe et son deck de départ : en bois, sur un échafaudage
  const xDeck = quarter.points[0]!.x;
  for (const t of n.traces)
    if (t === quarter || (t.genre === 'sol' && t.points[0]!.x < xDeck)) t.ossature = 0;
  return n;
}
