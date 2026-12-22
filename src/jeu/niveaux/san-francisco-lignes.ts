/* Les lignes de San Francisco. La piste descend les rues en bas ; au-dessus, la ligne des toits, faite de
   passerelles de plus en plus basses, qu'on peut quitter ou reprendre en route. */
import { type Constructeur } from './constructeur';
import { poseSurMassif } from './massifs';
import { descend, finitSur, ligne, monte, type Morceau, pisteDuNiveau } from './lignes';

const TOITS: Morceau[] = [
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { plat: 100 },
  { trou: 220, chute: 80, nom: 'LE CABLE CAR' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 1600 },
  { trou: 250, chute: 150, nom: 'LE CARREFOUR' },
  { plat: 900 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LES TOITS' },
  { plat: 300 },
  { bosse: 320, haut: 50 },
  { boost: true },
  { plat: 500 },
  { trou: 220, chute: 70, nom: 'LES TOITS D’EN FACE' },
  { boost: true },
  { barre: 420 },
  { plat: 700 },
  { trou: 220, chute: 100, nom: 'AU-DESSUS DE LA BAIE' },
  { plat: 400 },
  { boost: true },
  { plat: 1100 },
  { pente: 1200, chute: 560 },
  { boost: true },
  { barre: 420 },
  { trou: 210, chute: 120, nom: 'LA RUELLE' },
  { pente: 500, chute: 160 },
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { plat: 700 },
  { trou: 200, chute: 30, nom: 'AU-DESSUS DE LA CUVETTE' },
  { plat: 900 },
];

export function lignesDesToits(k: Constructeur): void {
  const toits = ligne(k, 3550, -1090, TOITS);
  monte(k, pisteDuNiveau(k, 3100, 'sol'), 3100, toits[0]!, 3700);
  descend(k, toits[1]!, 6700, pisteDuNiveau(k, 7600, 'plateforme'), 7520);
  descend(k, toits[4]!, 12830, pisteDuNiveau(k, 13950, 'sol'), 13950);
  monte(k, pisteDuNiveau(k, 15200, 'sol'), 15200, toits[5]!, 16150);
  poseSurMassif(k, toits[5]!);
  finitSur(k, toits, pisteDuNiveau(k, 21100, 'sol'), 21100);
}
