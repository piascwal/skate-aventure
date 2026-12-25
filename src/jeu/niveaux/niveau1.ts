/* Niveau 1 : le quai du port au coucher du soleil, sur deux étages façon jeu de vitesse.
   En bas, le quai : descente, looping, passants à renverser en boule, rails. En haut, la passerelle
   des docks : on y saute (rampe ou ressort), plus rapide et plus riche, mais un trou peut faire
   retomber sur le quai. Puis la tour de ressorts et les toits, le chantier naval (niveau1-hauteurs.ts),
   la demi-lune et l'arrivée devant le public. Joystick vers le bas aux embranchements : on reste en bas. */
import { escalesDuPort } from './escales';
import { LONGUEUR_BOUQUET, bouquetDuPort } from './bouquets';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { Constructeur } from './constructeur';
import { barreMontante, chantier, tourDesGrues } from './niveau1-hauteurs';
import { jetee } from './niveau1-jetee';
import { cheminsDuBas } from './niveau1-bas';
import { criee } from './niveau1-criee';
import { FUNBOX, MURET, RAMBARDE, moduleSur, poseModule } from './modules-illustres';
import { lignesDuPort } from './port-lignes';
import { type Niveau } from './types';

/** hauteur de la passerelle au-dessus du quai */
const ETAGE = 230;
/** pied de la tour de ressorts, puis début du chantier naval */
const X_TOUR = 9600;
const X_CHANTIER = 19900;
const X_JETEE = 30300;
/** fin de la redescente de la passerelle, sur le quai plat avant le deuxième looping */
const X_REDESCENTE = 5150;

/** escalier du chantier (image de la banque) : largeur, puis largeur et hauteur de ses marches */
const ESCALIER = { largeur: 180, marches: 148, hauteur: 72.6, debut: 0.16 };

const BOOST_AVANT_BOUCLE = 260;

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Le quai, d'un bout à l'autre du niveau ; rend aussi le haut de l'escalier du chantier. */
function quai(k: Constructeur): { sol: Trace; escalier: Vec } {
  const t = new Tortue(-260, -200).droit(450).pente(420, -200, 120).droit(320).boucle(115).droit(500);
  t.pente(300, -70, 90).droit(160).pente(300, 70, 90).droit(1500).bosse(380, 60).droit(1300);
  // les docks du fond : deuxième looping, cuvette, barres en série, passerelle des grues
  t.boucle(120).droit(300).pente(280, -90, 90).droit(250).pente(280, 90, 90).droit(1300).bosse(320, 55);
  t.droit(1100);
  // sous la tour des grues et les toits : le quai continue (on retombe ici si l'on rate un ressort)
  t.droit(600).bosse(500, 60).droit(900).pente(400, -60, 90).droit(1400).bosse(400, 50).droit(4200);
  // le chantier naval
  t.boucle(125).droit(600).droit(150);
  const escalier = { ...t.position };
  t.rejoint(escalier.x + ESCALIER.marches, escalier.y + ESCALIER.hauteur, 20);
  t.rejoint(escalier.x + ESCALIER.marches + 200, escalier.y + 120, 80);
  t.droit(400).pente(500, 120, 100).droit(10000);
  // la jetée : après un long quai plat, un booster lance le looping (sans élan, on en retombe)
  const avantLaJetee = t.position.x;
  t.boucle(130).droit(11000);
  // la criée : une bosse, une descente, puis le grand quai de la criée
  t.droit(1500)
    .bosse(400, 60)
    .droit(2600)
    .pente(400, -80, 90)
    .droit(9000 + LONGUEUR_BOUQUET);
  const sol = k.ajoute(t, 'sol');
  k.boost(sol, avantLaJetee - BOOST_AVANT_BOUCLE);
  return { sol, escalier };
}

/** Les modules dessinés par les images de la banque : funbox, quarter (transfert), murets, escalier. */
function modulesIllustres(k: Constructeur, sol: Trace, escalier: Vec): void {
  const e = ESCALIER;
  poseModule(k, RAMBARDE, escalier.x - e.debut * e.largeur, escalier.y + e.hauteur, e.largeur);
  k.etoilesLigne(escalier.x + 20, escalier.y - 70, 5, 30, -14);
  const vers = sol.id;
  k.gaps.push({
    nom: 'L’ESCALIER DU CHANTIER',
    x0: escalier.x,
    x1: escalier.x + e.marches,
    vers,
    points: 600,
  });
  k.gaps.push({ nom: 'PAR-DESSUS LA FUNBOX', x0: 20880, x1: 21120, vers, points: 500 });
  moduleSur(k, sol, FUNBOX, 20850, 300);
  k.etoilesArc(20870, k.yA(sol, 20870) - 90, 7, 260, 50);
  poseModule(k, MURET, 28800, k.yA(sol, 28800), 300);
  k.etoilesAuDessus(sol, 28820, 90, 7, 40);
  // pas de lanceur ici : il ferait passer par-dessus la Sky Line de la jetée
  poseModule(k, MURET, 33560, k.yA(sol, 33560), 300);
  k.etoilesAuDessus(sol, 33580, 90, 7, 40);
}

/** Départ : on apprend à pousser, la descente donne de la vitesse, le looping la récompense. */
function depart(k: Constructeur, sol: Trace): void {
  k.etoilesSol(sol, 300, 5);
  k.etoilesSol(sol, 900, 6);
  const s = k.sA(sol, 1200);
  k.etoilesSur(sol, s + 40, s + 720, 12);
  k.public(sol, -230, 170);
  k.balise(sol, 1500);
}

/** Le quai du bas, sous la passerelle : passants, cuvette, rail sur muret, ressort vers le haut. */
function basDuQuai(k: Constructeur, sol: Trace): void {
  k.pnj('trottinette', sol, 1700, 1900);
  k.etoilesSol(sol, 2050, 4);
  k.etoilesAuDessus(sol, 2130, 30, 5, 30);
  k.pnj('roller', sol, 2450, 2700);
  k.railSur(sol, 2850, 46, 380, 20);
  k.etoilesAuDessus(sol, 2870, 86, 9, 40);
  k.boost(sol, 3380);
  k.pigeon(sol, 3500);
  k.pigeon(sol, 3530);
  k.ressort(sol, 3640, 18);
  k.public(sol, 3300, 3620);
}

/** La passerelle des docks : rampe d'accès, rails, un trou, puis redescente sur le quai. */
function passerelle(k: Constructeur, sol: Trace): void {
  const x0 = 1560;
  const y0 = k.yA(sol, x0);
  const montee = new Tortue(x0, y0).pente(380, ETAGE, 120).droit(520).bosse(300, 50).droit(380);
  const haut = k.ajoute(montee, 'plateforme');
  k.embranche(sol, haut, x0);
  const fin1 = montee.position;
  k.etoilesLigne(x0 + 120, y0 - 70, 4, 34, 40);
  k.etoilesAuDessus(haut, fin1.x - 900, 40, 8, 40);
  k.rail(fin1.x - 420, fin1.y - 44, 300, 0);
  k.etoilesLigne(fin1.x - 400, fin1.y - 90, 7, 40);
  // le trou : on saute (ou on tombe sur le quai)
  const x2 = fin1.x + 180;
  // redescente raccordée au quai (avant le looping) : jamais de bout de passerelle sous le sol
  const suite = new Tortue(x2, fin1.y)
    .droit(700)
    .bosse(260, 40)
    .droit(300)
    .rejoint(X_REDESCENTE, k.yA(sol, X_REDESCENTE), 120);
  const haut2 = k.ajoute(suite, 'plateforme');
  k.relie(haut2, sol, haut2.longueur, k.sA(sol, X_REDESCENTE));
  k.etoilesArc(fin1.x - 20, fin1.y - 30, 6, 220, 90);
  k.gaps.push({ nom: 'LE TROU DE LA PASSERELLE', x0: fin1.x, x1: x2, vers: haut2.id, points: 700 });
  k.rail(x2 + 180, fin1.y - 50, 360, 30);
  k.etoilesAuDessus(haut2, x2 + 760, 40, 6, 40);
  k.pnj('skateur', haut2, x2 + 80, x2 + 620);
}

/** Les docks du fond : on enchaîne slides et sauts, en bas sur les barres ou en haut sous les grues. */
function docksDuFond(k: Constructeur, sol: Trace): void {
  k.balise(sol, 4700);
  k.boost(sol, 5150);
  k.etoilesSol(sol, 5000, 6);
  k.etoilesSol(sol, 5900, 5);
  k.pnj('roller', sol, 6500, 6700);
  poseModule(k, MURET, 6750, k.yA(sol, 6750), 300);
  k.etoilesAuDessus(sol, 6770, 86, 7, 40);
  k.railSur(sol, 7420, 56, 320, 14);
  k.etoilesArc(7060, k.yA(sol, 7060) - 110, 6, 340, 90);
  k.pigeon(sol, 7600);
  k.pigeon(sol, 7630);
  k.public(sol, 7000, 7700);
  const x0 = 6560;
  const y0 = k.yA(sol, x0);
  const grues = new Tortue(x0, y0)
    .pente(340, ETAGE * 0.8, 110)
    .droit(500)
    .bosse(260, 40)
    .droit(260);
  const xBas = grues.position.x + 420;
  grues.rejoint(xBas, k.yA(sol, xBas), 110);
  const haut = k.ajoute(grues, 'plateforme');
  k.relie(haut, sol, haut.longueur, k.sA(sol, xBas));
  k.embranche(sol, haut, x0);
  k.rail(x0 + 420, y0 - ETAGE * 0.8 - 46, 380, 0);
  k.etoilesAuDessus(haut, x0 + 900, 40, 6, 40);
  k.pnj('skateur', haut, x0 + 360, x0 + 900);
  barreMontante(k, sol, 5600, 380, 110);
  k.boost(sol, 7900);
  k.etoilesSol(sol, 8100, 6);
}

/** longueur roulable après la bosse finale (l'arche est 500 plus loin que son début) */
const FIN_DE_COURSE = 4000;

function arrivee(k: Constructeur, sol: Trace): void {
  const fin = sol.points[sol.points.length - 1]!;
  const { lip } = k.demiLune(sol, 200, 150, 280);
  k.etoilesLigne(lip.x + 40, lip.y - 150, 4, 34);
  // après l'arche, une longue ligne droite qui finit en remontée : on ne peut plus tomber
  const final = new Tortue(lip.x, lip.y)
    .droit(600)
    .bosse(400, 70)
    .droit(FIN_DE_COURSE)
    .courbeVers(260, -90)
    .droit(500);
  const f = k.ajoute(final, 'sol');
  k.balise(sol, fin.x - 400);
  k.public(sol, fin.x - 800, fin.x - 20);
  k.tremplin(f, lip.x + 900, 70, 28);
  k.etoilesSaut(f, lip.x + 970, 5, 220, 70);
  k.public(f, lip.x + 1100, lip.x + 1680);
  k.arrivee(f, lip.x + 1500);
}

export function niveau1(): Niveau {
  const k = new Constructeur();
  const { sol, escalier } = quai(k);
  depart(k, sol);
  basDuQuai(k, sol);
  passerelle(k, sol);
  docksDuFond(k, sol);
  tourDesGrues(k, sol, X_TOUR, X_TOUR + 7600);
  chantier(k, sol, X_CHANTIER, X_CHANTIER + 6200);
  jetee(k, sol, X_JETEE);
  criee(k, sol);
  bouquetDuPort(k, sol, bout(sol).x - LONGUEUR_BOUQUET - 500);
  arrivee(k, sol);
  modulesIllustres(k, sol, escalier);
  cheminsDuBas(k, sol);
  lignesDuPort(k);
  escalesDuPort(k);
  return k.niveau({
    numero: 1,
    nom: 'MARSEILLE',
    ambiance: 'couchant',
    lieu: 'port',
    depart: sol,
    deck: true,
    tempsReference: 436,
    paliers: [80000, 220000, 600000],
  });
}
