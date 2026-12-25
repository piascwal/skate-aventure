/* Les plages de Californie (niveau 4) : la promenade du bord de mer, en plein midi. Un snake run pour
   prendre de la vitesse, puis deux lignes : en bas les piscines vides (murs verticaux, air et combos), en haut
   la jetée en planches (barres-garde-corps, trous à sauter, la plus rapide). Ensuite le pipe (deux loopings
   enchaînés qu'on ne passe qu'avec assez de vitesse), le grand huit (plage-grand-huit.ts), les vagues de béton et la tour du sauveteur (ressort,
   barre en hauteur), puis l'arrivée devant la foule de la plage. */
import { escalesDeLaPlage } from './escales';
import { LONGUEUR_BOUQUET, bouquetDeLaPlage } from './bouquets';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { bassins, grandHuit } from './plage-grand-huit';
import { banc, surfs, tourDuSauveteur, tremplinPlage } from './plage-beton';
import { lignesDeLaPlage } from './plage-lignes';
import { type Niveau } from './types';

/** hauteur de la jetée au-dessus de la promenade */
const JETEE = 230;

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** La promenade : départ, descente et snake run (bosses enchaînées qui donnent de la vitesse). */
function promenade(k: Constructeur): Trace {
  const t = new Tortue(-260, -200).droit(500).pente(500, -200, 160).droit(300);
  for (let i = 0; i < 4; i++) t.bosse(360, 70 - i * 8, 110);
  t.droit(500);
  const sol = k.ajoute(t, 'sol');
  k.etoilesSol(sol, 300, 5);
  const s = k.sA(sol, 1350);
  k.etoilesSur(sol, s, s + 1300, 20);
  banc(k, sol, bout(sol).x - 420, 300);
  k.etoilesAuDessus(sol, bout(sol).x - 400, 80, 7, 40);
  k.public(sol, 200, 1100);
  k.decor('food-glace', sol, 700, { profondeur: 0.6 });
  k.decor('enceinte-rose', sol, 1000, { profondeur: 0.7 });
  surfs(k, sol, 420);
  return sol;
}

/** Les piscines vides : deux bowls à murs verticaux (on sort en tenant la flèche vers l'avant). */
function piscines(k: Constructeur, avant: Trace): Trace {
  const p1 = k.demiLune(avant, 260, 170, 420);
  p1.creux.piscine = true;
  k.etoilesLigne(p1.lip.x + 20, p1.lip.y - 150, 4, 34);
  const entre = k.ajoute(new Tortue(p1.lip.x, p1.lip.y).droit(500), 'sol');
  k.etoilesSol(entre, p1.lip.x + 100, 6);
  k.pnj('roller', entre, p1.lip.x + 80, p1.lip.x + 420);
  const p2 = k.demiLune(entre, 200, 220, 520);
  p2.creux.piscine = true;
  k.etoilesLigne(p2.lip.x + 20, p2.lip.y - 180, 5, 34);
  const apres = new Tortue(p2.lip.x, p2.lip.y).droit(700).bosse(300, 50).droit(600);
  const sol = k.ajoute(apres, 'sol');
  k.balise(sol, p2.lip.x + 200);
  k.railSur(sol, p2.lip.x + 300, 44, 340, 20);
  k.etoilesAuDessus(sol, p2.lip.x + 320, 84, 7, 40);
  k.public(sol, p2.lip.x + 900, p2.lip.x + 1500);
  return sol;
}

/** La jetée, au-dessus des piscines : planches, barres-garde-corps, deux trous, puis on redescend. */
function jetee(k: Constructeur, promenadeSol: Trace, suite: Trace): void {
  const x0 = bout(promenadeSol).x - 300;
  const y0 = k.yA(promenadeSol, x0);
  const montee = new Tortue(x0, y0).pente(380, JETEE, 120).droit(900);
  const haut = k.ajoute(montee, 'plateforme');
  k.embranche(promenadeSol, haut, x0);
  const f1 = montee.position;
  k.gardeCorps(f1.x - 700, f1.y, 420);
  k.etoilesLigne(f1.x - 680, f1.y - 90, 8, 44);
  const x2 = f1.x + 220;
  const t2 = new Tortue(x2, f1.y).droit(800);
  const haut2 = k.ajoute(t2, 'plateforme');
  k.gaps.push({ nom: 'LE TROU DE LA JETÉE', x0: f1.x, x1: x2, vers: haut2.id, points: 600 });
  k.etoilesArc(f1.x - 10, f1.y - 30, 6, 240, 90);
  k.rail(x2 + 200, f1.y - 46, 460, 30);
  const f2 = t2.position;
  const x3 = f2.x + 260;
  const xFin = bout(suite).x - 250;
  const t3 = new Tortue(x3, f2.y).droit(Math.max(200, xFin - x3 - 700)).rejoint(xFin, k.yA(suite, xFin), 140);
  const haut3 = k.ajoute(t3, 'plateforme');
  k.relie(haut3, suite, haut3.longueur, k.sA(suite, xFin));
  k.gaps.push({ nom: 'LE GRAND TROU DE LA JETÉE', x0: f2.x, x1: x3, vers: haut3.id, points: 900 });
  k.etoilesArc(f2.x - 10, f2.y - 30, 7, 280, 110);
  k.pnj('skateur', haut3, x3 + 60, x3 + 440);
}

/** Le pipe : deux loopings de béton à la suite. Trop lent, on retombe : il faut l'élan du boost. */
function pipe(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(300).boucle(130).droit(400).boucle(160).droit(700);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.boost(avant, p.x - 200);
  k.etoilesSur(sol, 300, 300 + 2 * Math.PI * 130, 14);
  k.etoilesSol(sol, bout(sol).x - 600, 6);
  k.balise(sol, bout(sol).x - 500);
  return sol;
}

/** Les vagues de béton, la tour du sauveteur (ressort puis barre en hauteur) et l'arrivée. */
function vaguesEtArrivee(k: Constructeur, avant: Trace): void {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(200);
  for (let i = 0; i < 3; i++) t.bosse(520, 110, 160).droit(160);
  t.droit(500)
    .pente(600, -160, 180)
    .droit(400)
    .bosse(400, 70)
    .droit(2200 + LONGUEUR_BOUQUET);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  const xv = p.x + 200;
  k.etoilesArc(xv + 220, k.yA(sol, xv) - 200, 6, 420, 90);
  k.gaps.push({ nom: 'LE SURF SUR BÉTON', x0: xv + 260, x1: xv + 1300, vers: sol.id, points: 500 });
  const xt = xv + 2500;
  k.ressort(sol, xt);
  const tour = k.plateformeSur(sol, xt - 120, 340, 380);
  k.etoilesLigne(xt, k.yA(sol, xt) - 140, 5, 0, 40);
  k.rail(xt + 300, tour.points[0]!.y - 40, 520, 160);
  k.etoilesLigne(xt + 320, tour.points[0]!.y - 80, 9, 56, -18);
  tremplinPlage(k, sol, xt + 860);
  // la tour du sauveteur, après le tremplin : on se pose en slide sur sa main courante
  tourDuSauveteur(k, sol, xt + 1180);
  k.etoilesSaut(sol, xt + 990, 7, 420, 140);
  const fin = bout(sol).x;
  k.public(sol, fin - 1900, fin - 200);
  k.decor('stand-bmx', sol, fin - 1300, { profondeur: 0.6 });
  bouquetDeLaPlage(k, sol, fin - 1000 - LONGUEUR_BOUQUET);
  k.arrivee(sol, fin - 700);
}

export function niveauPlage(): Niveau {
  const k = new Constructeur();
  k.lieu = 'plage';
  const depart = promenade(k);
  const apresPiscines = piscines(k, depart);
  jetee(k, depart, apresPiscines);
  vaguesEtArrivee(k, bassins(k, grandHuit(k, pipe(k, apresPiscines))));
  lignesDeLaPlage(k);
  escalesDeLaPlage(k);
  return k.niveau({
    numero: 4,
    nom: 'VENICE BEACH',
    ambiance: 'plage',
    lieu: 'plage',
    depart,
    deck: true,
    tempsReference: 94,
    paliers: [45000, 150000, 400000],
  });
}
