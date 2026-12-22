/* Le skatepark de nuit, au milieu du parcours : la tour. Deux boucles volantes coup sur coup, dont la seconde
   dépose sur une mezzanine à barres ; dessous, une ligne technique (barres décalées, bowls, funbox). Puis la
   grande voûte, une seule mais géante, au-dessus du double bowl. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { adosse } from './massifs';
import { boucleVolante, palier, tremplinDeVol, voute } from './voltige';

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Deux boucles volantes ; la seconde mène à la mezzanine, au-dessus de la ligne de barres. */
export function tour(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const t = new Tortue(p.x, p.y).droit(5200).bosse(360, 80).droit(700);
  const sol = k.ajoute(t, 'sol');
  k.relie(avant, sol);
  k.balise(sol, p.x + 100);
  boucleVolante(k, tremplinDeVol(k, sol, p.x + 600, 150, 90), 0.32, 150);
  const b2 = boucleVolante(k, tremplinDeVol(k, sol, p.x + 2000, 170, 90), 0.36, 200);
  const mezzanine = palier(k, b2, 0.5, 1600);
  const d = mezzanine.points[0]!;
  k.rail(d.x + 560, d.y - 46, 380, 0);
  k.rail(d.x + 1080, d.y - 54, 380, 0);
  k.etoilesLigne(d.x + 580, d.y - 90, 20, 44);
  for (let i = 0; i < 3; i++) {
    k.railSur(sol, p.x + 2700 + i * 640, 44 + i * 6, 340, i % 2 ? 0 : 16);
    k.etoilesAuDessus(sol, p.x + 2720 + i * 640, 86, 7, 44);
  }
  k.pnj('skateur', sol, p.x + 4650, p.x + 4900);
  k.public(sol, p.x + 700, p.x + 1900);
  k.public(sol, p.x + 2700, p.x + 4400);
  k.decor('enceinte-34', sol, p.x + 2550, { profondeur: 0.7 });
  return sol;
}

/** La grande voûte géante, puis un double bowl. */
export function grandeVoute(k: Constructeur, avant: Trace): Trace {
  const p = bout(avant);
  const sol = k.ajoute(new Tortue(p.x, p.y).droit(3400), 'sol');
  k.relie(avant, sol);
  adosse(k, voute(k, tremplinDeVol(k, sol, p.x + 500, 220, 62), 0.34, 560, 10));
  k.tremplin(sol, p.x + 1250, 80, 28);
  k.etoilesSaut(sol, p.x + 1330, 6, 300, 100);
  k.public(sol, p.x + 700, p.x + 1700);
  k.balise(sol, p.x + 2700);
  const a = k.demiLune(sol, 200, 190, 320);
  k.etoilesLigne(a.lip.x + 20, a.lip.y - 160, 4, 34);
  return k.ajoute(new Tortue(a.lip.x, a.lip.y).droit(700), 'sol');
}
