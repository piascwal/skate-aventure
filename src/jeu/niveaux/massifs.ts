/* Les massifs : un grand mur, une falaise ou un bloc de béton posé derrière la piste, du sol jusqu'à une ligne
   haute ou une Sky Line. Au lieu de flotter sur des mâts, la piste court sur son dessus, monte et descend avec
   lui, ou s'accroche à sa façade. On passe devant en restant en bas. Le dessin est dans rendu/massifs.ts. */
import { type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { type Constructeur } from './constructeur';
import { type Piste } from './voltige';

/** ce qui dépasse autour d'une Sky Line accrochée à la façade */
const COTE = 130;
const DESSUS = 60;
/** les épaules du bloc : il se rétrécit vers le haut */
const EPAULE = 70;

/** La ligne haute court sur le dessus du massif, qui suit ses montées et ses descentes. */
export function poseSurMassif(k: Constructeur, piste: Trace): void {
  piste.massif = true;
  k.massifs.push({ dessus: piste.points });
}

/** Les Sky Lines sont fixées sur la façade d'un bloc qui les dépasse de partout. */
export function adosse(k: Constructeur, ...pistes: readonly Piste[]): void {
  const pts: Vec[] = pistes.flatMap((p) => p.trace.points);
  for (const p of pistes) p.trace.massif = true;
  const x0 = Math.min(...pts.map((p) => p.x)) - COTE;
  const x1 = Math.max(...pts.map((p) => p.x)) + COTE;
  const y = Math.min(...pts.map((p) => p.y)) - DESSUS;
  k.massifs.push({
    dessus: [
      { x: x0, y: y + 2 * EPAULE },
      { x: x0 + EPAULE, y: y + EPAULE },
      { x: x0 + 2 * EPAULE, y },
      { x: x1 - 2 * EPAULE, y },
      { x: x1 - EPAULE, y: y + EPAULE * 0.8 },
      { x: x1, y: y + 2.4 * EPAULE },
    ],
  });
}
