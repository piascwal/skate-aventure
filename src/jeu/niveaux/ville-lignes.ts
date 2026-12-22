/* Les lignes du centre-ville. La rue en bas, les passerelles au milieu, et une ligne de toits en toits qui
   relie l'avenue aux immeubles, puis les immeubles à la place du marché. */
import { type Constructeur } from './constructeur';
import { poseSurMassif } from './massifs';
import { descend, finitSur, ligne, monte, type Morceau, pisteDuNiveau } from './lignes';

const AVENUE: Morceau[] = [
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 50, nom: 'LE CARREFOUR' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { plat: 80 },
  { barre: 420 },
  { plat: 220 },
  { trou: 220, chute: 40, nom: 'LE GRAND MUR' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 60, nom: 'LE PARVIS PAR LES AIRS' },
  { plat: 400 },
  { boost: true },
  { plat: 1000 },
  { trou: 220, chute: 50, nom: 'D’UN TOIT À L’AUTRE' },
  { barre: 420 },
  { plat: 400 },
  { trou: 220, chute: 50, nom: 'LE DERNIER TOIT' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
];
const MARCHE: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 60, nom: 'LA RUELLE' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 60, nom: 'LE BOULEVARD' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 600 },
  { trou: 220, chute: 60, nom: 'LE MARCHÉ PAR LES AIRS' },
  { plat: 100 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 60, nom: 'LES HALLES' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { plat: 300 },
  { barre: 420 },
  { trou: 220, chute: 60, nom: 'LE DERNIER SAUT DU MARCHÉ' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 400 },
];

export function lignesDeLaVille(k: Constructeur): void {
  const avenue = ligne(k, 6400, -520, AVENUE);
  monte(k, pisteDuNiveau(k, 5800, 'plateforme'), 5800, avenue[0]!, 6550);
  descend(k, avenue[3]!, 12200, pisteDuNiveau(k, 13300, 'sol'), 13300);
  finitSur(k, avenue, pisteDuNiveau(k, 16700, 'plateforme'), 16700);

  const marche = ligne(k, 21700, -600, MARCHE);
  monte(k, pisteDuNiveau(k, 21150, 'plateforme'), 21150, marche[0]!, 21830);
  monte(k, pisteDuNiveau(k, 24500, 'sol'), 24500, marche[2]!, 25500);
  descend(k, marche[2]!, 26140, pisteDuNiveau(k, 27250, 'sol'), 27250);
  poseSurMassif(k, marche[1]!);
  poseSurMassif(k, marche[3]!);
  finitSur(k, marche, pisteDuNiveau(k, 32300, 'sol'), 32300);
}
