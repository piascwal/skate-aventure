/* Les lignes de la station. La piste descend la montagne en bas ; au-dessus, une ligne de crête, faite de
   passerelles de plus en plus basses, qu'on peut quitter ou reprendre en route. */
import { type Constructeur } from './constructeur';
import { poseSurMassif } from './massifs';
import { descend, finitSur, ligne, monte, type Morceau, pisteDuNiveau } from './lignes';

const CRETE: Morceau[] = [
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { plat: 100 },
  { trou: 220, chute: 80, nom: 'LE VIDE DES REMONTÉES' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 1600 },
  { trou: 250, chute: 150, nom: 'LE COL' },
  { plat: 900 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LA CRÊTE' },
  { plat: 300 },
  { bosse: 320, haut: 50 },
  { boost: true },
  { plat: 500 },
  { trou: 220, chute: 70, nom: 'LA DEUXIÈME CRÊTE' },
  { boost: true },
  { barre: 420 },
  { plat: 700 },
  { trou: 220, chute: 100, nom: 'LE BORD DU VIDE' },
  { plat: 400 },
  { boost: true },
  { plat: 1100 },
  { pente: 1200, chute: 560 },
  { boost: true },
  { barre: 420 },
  { trou: 210, chute: 120, nom: 'LE COULOIR' },
  { pente: 500, chute: 160 },
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { plat: 700 },
  { trou: 200, chute: 30, nom: 'AU-DESSUS DE LA CUVETTE' },
  { plat: 900 },
];

export function lignesDeLaStation(k: Constructeur): void {
  const crete = ligne(k, 3550, -1090, CRETE);
  monte(k, pisteDuNiveau(k, 3100, 'sol'), 3100, crete[0]!, 3700);
  descend(k, crete[1]!, 6700, pisteDuNiveau(k, 7600, 'plateforme'), 7520);
  descend(k, crete[4]!, 12830, pisteDuNiveau(k, 13950, 'sol'), 13950);
  monte(k, pisteDuNiveau(k, 15200, 'sol'), 15200, crete[5]!, 16150);
  poseSurMassif(k, crete[5]!);
  finitSur(k, crete, pisteDuNiveau(k, 21100, 'sol'), 21100);
}
