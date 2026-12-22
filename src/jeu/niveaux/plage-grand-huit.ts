/* La plage, au milieu du parcours : le grand huit de la jetée. En haut, trois voûtes à la suite, reliées
   par des rampes en l'air, qui déposent sur le toit des cabines (la ligne rapide et le gros combo). En bas,
   le snake run et ses barres. Puis les bassins : trois bowls de plus en plus profonds, et la boucle
   volante qui passe au-dessus de tout. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { boucleVolante, creux, palier, tremplinDeVol, voute } from './voltige';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Sous le grand huit : bosses serrées, barres et passants, pour qui reste en bas. */
function sousLesVoutes(k: Constructeur, sol: Trace, x: number): void {
  for (let i = 0; i < 3; i++) {
    k.railSur(sol, x + 900 + i * 700, 46 + i * 6, 340, i % 2 ? 14 : 0);
    k.etoilesAuDessus(sol, x + 920 + i * 700, 86, 7, 44);
  }
  k.pnj('roller', sol, x + 3300, x + 3600);
  k.tremplin(sol, x + 3900, 80, 30);
  k.etoilesSaut(sol, x + 3980, 6, 320, 110);
}

/** Le grand huit : voûte, creux, voûte, creux, voûte, puis le toit des cabines et ses barres. */
export function grandHuit(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(4800).bosse(420, 70).droit(900);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  const x = p.x + 500;
  const v1 = voute(k, tremplinDeVol(k, sol, x, 190, 56), 0.34, 360, 34);
  const v2 = voute(k, creux(k, v1, 0.32, 300, 54), 0.32, 420, 34);
  const v3 = voute(k, creux(k, v2, 0.32, 300, 52), 0.32, 480, 14);
  const toit = palier(k, v3, 0.55, 1300);
  const d = toit.points[0]!;
  k.rail(d.x + 620, d.y - 46, 420, 0);
  k.etoilesLigne(d.x + 640, d.y - 90, 8, 44);
  sousLesVoutes(k, sol, x);
  k.balise(sol, p.x + 150);
  k.public(sol, x + 300, x + 1500);
  k.decor('food-glace', sol, x + 1900, { profondeur: 0.6 });
  return sol;
}

/** Les bassins : trois bowls de plus en plus profonds, puis la boucle volante. */
export function bassins(k: Constructeur, avant: Trace): Trace {
  let sol = avant;
  for (const [profondeur, fond] of [
    [170, 260],
    [210, 340],
    [260, 460],
  ] as const) {
    const { lip, creux: bassin } = k.demiLune(sol, 200, profondeur, fond);
    bassin.piscine = true;
    k.etoilesLigne(lip.x + 20, lip.y - 160, 4, 34);
    sol = k.ajoute(new Tortue(lip.x, lip.y).droit(420), 'sol');
  }
  const p = bout(sol);
  const suite = k.ajoute(new Tortue(p.x, p.y).droit(3200), 'sol');
  k.relie(sol, suite);
  k.balise(suite, p.x + 60);
  boucleVolante(k, tremplinDeVol(k, suite, p.x + 700, 150, 90), 0.34, 170);
  k.railSur(suite, p.x + 2100, 46, 420, 0);
  k.etoilesAuDessus(suite, p.x + 2120, 86, 9, 44);
  k.public(suite, p.x + 900, p.x + 1900);
  return suite;
}
