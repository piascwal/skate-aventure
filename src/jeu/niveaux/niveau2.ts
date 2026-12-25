/* Niveau 3 : le centre-ville en plein jour. Descente et looping au départ, l'avenue et ses passerelles
   (deux étages), le parvis et ses trois volées de marches, les immeubles qu'on gravit de ressort en
   ressort (la rue continue dessous), la place du marché et son double looping, puis la demi-lune et
   l'arrivée. Mobilier de rue illustré (niveau2-rue.ts), murs d'immeubles (murs.ts). */
import { escalesDeLaVille } from './escales';
import { LONGUEUR_BOUQUET } from './bouquets';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { Constructeur } from './constructeur';
import { adosse } from './massifs';
import { poseModule } from './modules-illustres';
import { ESCALIER_VILLE, MAIN_COURANTE } from './modules-ville';
import { immeubles, place } from './niveau2-quartiers';
import { rue } from './niveau2-rue';
import { lignesDeLaVille } from './ville-lignes';
import { type Niveau } from './types';
import { tremplinDeVol, voute } from './voltige';

/** hauteur des passerelles de l'avenue au-dessus de la rue */
const ETAGE = 220;
/** tremplin de la voûte, assez loin du quarter de l'avenue pour ne pas passer par-dessus */
const X_VOUTE = 9500;
/** escalier du parvis : largeur de l'image, puis hauteur de chute des marches */
const ESCALIER = { largeur: 220, chute: 65 };

interface Plan {
  sol: Trace;
  avenue: number;
  marches: Vec[];
  immeubles: number;
  place: number;
}

/** Une volée de marches : le sol descend avec elles. */
function marches(t: Tortue): Vec {
  const p = { ...t.position };
  const e = ESCALIER_VILLE;
  t.rejoint(p.x + (e.bas - e.haut) * ESCALIER.largeur, p.y + ESCALIER.chute, 20);
  return p;
}

/** La rue, d'un bout à l'autre du niveau, avec les repères de chaque quartier. */
function plan(k: Constructeur): Plan {
  const t = new Tortue(-260, -220).droit(450).pente(460, -220, 140).droit(300).boucle(120).droit(700);
  const avenue = t.position.x;
  t.droit(3200).bosse(380, 60).droit(4600).bosse(300, 50).droit(800);
  const m: Vec[] = [];
  [500, 900, 900].forEach((d) => m.push(marches(t.droit(d))));
  t.droit(900).pente(700, 230, 160).droit(500);
  const imm = t.position.x;
  t.droit(9200).bosse(400, 60).droit(700);
  t.boucle(125).droit(220).boucle(125).droit(500).pente(400, -80, 100);
  const pl = t.position.x;
  t.droit(8200 + LONGUEUR_BOUQUET);
  return { sol: k.ajoute(t, 'sol'), avenue, marches: m, immeubles: imm, place: pl };
}

function depart(k: Constructeur, sol: Trace): void {
  k.public(sol, -230, 170);
  k.etoilesSol(sol, 300, 5);
  const s = k.sA(sol, 1100);
  k.etoilesSur(sol, s, s + 700, 12);
  k.balise(sol, 1300);
}

/** L'avenue : la rue et son mobilier en bas, les passerelles en haut (joystick bas : on reste en bas). */
function avenue(k: Constructeur, sol: Trace, x: number): void {
  rue(k, sol, x + 900, ['banc', 'kicker', 'barre']);
  rue(k, sol, x + 3700, ['bac', 'barriere', 'main', 'quarter'], 'LE TRANSFERT DE L’AVENUE');
  k.pnj('trottinette', sol, x + 1300, x + 1600);
  k.pnj('roller', sol, x + 3900, x + 4200);
  k.boost(sol, x + 600);
  const y0 = k.yA(sol, x + 400);
  const t = new Tortue(x + 400, y0).pente(380, ETAGE, 120).droit(900).bosse(300, 50).droit(600);
  const haut = k.ajoute(t, 'plateforme');
  k.embranche(sol, haut, x + 400);
  const f = t.position;
  k.rail(f.x - 1450, f.y - 46, 380, 0);
  k.etoilesLigne(f.x - 1430, f.y - 92, 8, 44);
  k.pnj('skateur', haut, f.x - 800, f.x - 300);
  const x2 = f.x + 200;
  const suite = new Tortue(x2, f.y).droit(900).bosse(260, 40).droit(500);
  const xBas = suite.position.x + 500;
  suite.rejoint(xBas, k.yA(sol, xBas), 120);
  const haut2 = k.ajoute(suite, 'plateforme');
  k.relie(haut2, sol, haut2.longueur, k.sA(sol, xBas));
  k.etoilesArc(f.x - 20, f.y - 30, 6, 240, 90);
  k.gaps.push({ nom: 'LE TROU DE LA PASSERELLE', x0: f.x, x1: x2, vers: haut2.id, points: 700 });
  k.rail(x2 + 200, f.y - 50, 420, 10);
  k.etoilesAuDessus(haut2, x2 + 1150, 40, 6, 40);
  k.public(sol, x + 5600, x + 6300);
  // entre l'avenue et le parvis : la voûte, la tête en bas au-dessus de la rue
  adosse(k, voute(k, tremplinDeVol(k, sol, X_VOUTE, 190, 56), 0.34, 380, 16));
}

/** Le parvis : trois volées de marches, main courante à slider ou marches à sauter. */
function parvis(k: Constructeur, sol: Trace, haut: readonly Vec[]): void {
  const e = ESCALIER_VILLE;
  const l = ESCALIER.largeur;
  haut.forEach((p, i) => {
    poseModule(k, MAIN_COURANTE, p.x - e.haut * l, p.y + ESCALIER.chute, l);
    k.etoilesLigne(p.x - 60, p.y - 90, 6, 34, -12);
    k.gaps.push({
      nom: ['LES MARCHES DU PARVIS', 'LA DEUXIÈME VOLÉE', 'LE GRAND ESCALIER'][i] ?? '',
      x0: p.x,
      x1: p.x + (e.bas - e.haut) * l + 20,
      vers: sol.id,
      points: 600 + i * 150,
    });
  });
  const p0 = haut[0]!;
  k.balise(sol, p0.x - 300);
  k.public(sol, p0.x + 300, p0.x + 800);
  k.pigeon(sol, p0.x + 500);
  k.pigeon(sol, p0.x + 530);
  rue(k, sol, haut[2]!.x + 400, ['bac']);
}

export function niveau2(): Niveau {
  const k = new Constructeur();
  k.lieu = 'ville';
  const p = plan(k);
  depart(k, p.sol);
  avenue(k, p.sol, p.avenue);
  parvis(k, p.sol, p.marches);
  immeubles(k, p.sol, p.immeubles);
  place(k, p.sol, p.place);
  lignesDeLaVille(k);
  escalesDeLaVille(k);
  return k.niveau({
    numero: 3,
    nom: 'BARCELONE',
    ambiance: 'jour',
    lieu: 'ville',
    depart: p.sol,
    deck: true,
    tempsReference: 228,
    paliers: [60000, 140000, 450000],
  });
}
