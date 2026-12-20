/* Niveau 1 : les chemins du bas. Sous les murs, les toits et le phare, le quai passe devant les façades :
   qui rate (ou refuse) la montée trouve quand même de quoi enchaîner, funbox, barres, tremplins, murets.
   Chaque passage suit le même rythme (un module tous les 700 environ), avec un saut nommé par zone. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { FUNBOX, MURET, moduleSur, poseModule } from './modules-illustres';

type Piece = 'funbox' | 'barre' | 'tremplin' | 'muret' | 'longue';

/** écart entre deux modules d'une zone */
const PAS = 720;

function piece(k: Constructeur, sol: Trace, x: number, p: Piece): void {
  const y = k.yA(sol, x);
  if (p === 'funbox') {
    moduleSur(k, sol, FUNBOX, x, 300);
    k.etoilesArc(x + 20, y - 90, 7, 260, 50);
  } else if (p === 'barre') {
    k.railSur(sol, x, 46, 340, 12);
    k.etoilesAuDessus(sol, x + 20, 86, 7, 44);
  } else if (p === 'longue') {
    k.railSur(sol, x, 56, 560, 30);
    k.etoilesAuDessus(sol, x + 20, 96, 11, 48);
  } else if (p === 'tremplin') {
    k.tremplin(sol, x, 70, 28);
    k.etoilesArc(x + 80, y - 140, 6, 420, 120);
  } else {
    poseModule(k, MURET, x, y, 300);
    k.etoilesAuDessus(sol, x + 20, 90, 7, 40);
  }
}

/** Une zone du bas : ses modules dans l'ordre, et le saut nommé par-dessus sa première funbox. */
export function zone(k: Constructeur, sol: Trace, x: number, pieces: readonly Piece[], nom: string): void {
  pieces.forEach((p, i) => piece(k, sol, x + i * PAS, p));
  const f = pieces.indexOf('funbox');
  if (f < 0) return;
  const xf = x + f * PAS;
  k.gaps.push({ nom, x0: xf + 30, x1: xf + 270, vers: sol.id, points: 500 });
}

export function cheminsDuBas(k: Constructeur, sol: Trace): void {
  // sous les toits du port
  zone(k, sol, 13650, ['funbox', 'barre', 'tremplin', 'muret', 'longue'], 'LA FUNBOX DES DOCKS');
  k.pnj('roller', sol, 16900, 17300);
  k.boost(sol, 17500);
  // sous la cale sèche et les murs du chantier
  zone(k, sol, 23300, ['barre', 'funbox', 'tremplin', 'longue'], 'LA FUNBOX DU CHANTIER');
  k.pnj('trottinette', sol, 26000, 26300);
  zone(k, sol, 27100, ['tremplin', 'barre'], '');
  // sous le chemin du phare
  zone(k, sol, 36500, ['funbox', 'longue', 'tremplin', 'barre', 'muret'], 'LA FUNBOX DE LA JETÉE');
  k.boost(sol, 36300);
}
