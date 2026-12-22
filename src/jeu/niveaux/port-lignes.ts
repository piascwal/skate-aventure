/* Les lignes du port. Le quai court tout en bas ; au-dessus, les passerelles, les murs et les toits du niveau
   sont reliés entre eux par des ponts de grue : on peut traverser le port sans jamais redescendre. */
import { type Constructeur } from './constructeur';
import { descend, finitSur, ligne, monte, type Morceau, pisteDuNiveau } from './lignes';

const DOCKS: Morceau[] = [
  { plat: 300 },
  { barre: 420 },
  { plat: 400 },
  { trou: 220, chute: 50, nom: 'D’UN DOCK À L’AUTRE' },
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 50, nom: 'LE TROU DES GRUES' },
  { plat: 500 },
  { boost: true },
  { plat: 100 },
  { barre: 420 },
];
const GRUES: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LA FLÈCHE DE LA GRUE' },
  { plat: 300 },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 70, nom: 'LE CONTREPOIDS' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 300 },
  { trou: 220, chute: 70, nom: 'AU-DESSUS DU CHANTIER' },
  { plat: 500 },
  { boost: true },
  { plat: 700 },
  { pente: 600, chute: 250 },
  { barre: 420 },
];
const ENTREPOTS: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 50, nom: 'D’UN ENTREPÔT À L’AUTRE' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { plat: 300 },
  { trou: 220, chute: 50, nom: 'LE DERNIER ENTREPÔT' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 400 },
];
const PHARE: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LE SAUT DU PHARE' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 70, nom: 'LE SAUT DE LA DIGUE' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 300 },
  { trou: 220, chute: 80, nom: 'VERS LA CRIÉE' },
  { plat: 400 },
  { boost: true },
  { barre: 420 },
];

function ouest(k: Constructeur): void {
  const docks = ligne(k, 4950, -430, DOCKS);
  const grue = pisteDuNiveau(k, 7000, 'plateforme');
  monte(k, pisteDuNiveau(k, 4450, 'plateforme'), 4450, docks[0]!, 5100);
  descend(k, docks[0]!, 6200, grue, 6960);
  monte(k, grue, 7600, docks[2]!, 8250);
  finitSur(k, docks, pisteDuNiveau(k, 10000, 'plateforme'), 10000);

  const grues = ligne(k, 15850, -760, GRUES);
  monte(k, pisteDuNiveau(k, 15300, 'plateforme'), 15300, grues[0]!, 15980);
  monte(k, pisteDuNiveau(k, 17900, 'sol'), 17900, grues[2]!, 19000);
  descend(k, grues[2]!, 20250, pisteDuNiveau(k, 21500, 'sol'), 21500);
  finitSur(k, grues, pisteDuNiveau(k, 23700, 'plateforme'), 23700);
}

function est(k: Constructeur): void {
  const entrepots = ligne(k, 28450, -480, ENTREPOTS);
  monte(k, pisteDuNiveau(k, 27950, 'plateforme'), 27950, entrepots[0]!, 28580);
  descend(k, entrepots[1]!, 30980, pisteDuNiveau(k, 31900, 'sol'), 31900);
  monte(k, pisteDuNiveau(k, 30800, 'sol'), 30800, entrepots[2]!, 31600);
  finitSur(k, entrepots, pisteDuNiveau(k, 34050, 'sol'), 34050);

  const phare = ligne(k, 39800, -680, PHARE);
  monte(k, pisteDuNiveau(k, 39300, 'plateforme'), 39300, phare[0]!, 39930);
  descend(k, phare[2]!, 43900, pisteDuNiveau(k, 45100, 'sol'), 45100);
  finitSur(k, phare, pisteDuNiveau(k, 46750, 'plateforme'), 46750);
}

export function lignesDuPort(k: Constructeur): void {
  ouest(k);
  est(k);
}
