/* Les escales : des Sky Lines courtes semées tout au long des niveaux, au sol et sur les lignes hautes, là où la
   place le permet. Celles du chemin principal (« toujours ») se prennent sans rien choisir ; les autres, sauf
   joystick vers le bas. */
import { type Trace } from '../geometrie/trace';
import { type Acces, type Constructeur } from './constructeur';
import { marche } from './enchainements';
import { pisteEnX, sautEnBoucle } from './lignes';
import { creux, tremplinDeVol, voute } from './voltige';

type Forme = 'arche' | 'vague' | 'boucle' | 'marches';
type Etage = 'sol' | 'passerelle' | 'haute';
type Escale = [Forme, Etage, number, Acces?];

const FORMES: Record<Forme, (k: Constructeur, de: Trace, x: number, choix?: Acces) => void> = {
  arche: (k, de, x, choix) => voute(k, tremplinDeVol(k, de, x, 190, 56, choix), 0.34, 360, 5),
  /** voûte, creux, voûte */
  vague: (k, de, x, choix) => {
    const v = voute(k, tremplinDeVol(k, de, x, 190, 56, choix), 0.34, 360, 34);
    voute(k, creux(k, v, 0.32, 300, 54), 0.32, 420, 14);
  },
  boucle: sautEnBoucle,
  /** deux marches, avec un vide avant chacune et après la dernière */
  marches: (k, de, x, choix) => marche(k, marche(k, tremplinDeVol(k, de, x, 200, 46, choix), 1), 1.2),
};

const largeur = (t: Trace) => t.points[t.points.length - 1]!.x - t.points[0]!.x;

/** La piste de cet étage en x : la plus longue (pas une rampe qui y passe). */
function pisteDe(k: Constructeur, etage: Etage, x: number): Trace {
  const genre = etage === 'sol' ? 'sol' : 'plateforme';
  const pistes = k.traces.filter((t) => t.genre === genre && (t.haute === true) === (etage === 'haute'));
  return pisteEnX(
    pistes.sort((a, b) => largeur(b) - largeur(a)),
    x,
  );
}

function pose(k: Constructeur, escales: readonly Escale[]): void {
  for (const [forme, etage, x, choix] of escales) FORMES[forme](k, pisteDe(k, etage, x), x, choix);
}

export const escalesDuPort = (k: Constructeur): void =>
  pose(k, [
    ['vague', 'sol', 10820],
    ['arche', 'passerelle', 11200, 'toujours'],
    ['marches', 'haute', 21600],
    ['arche', 'sol', 30250],
    ['boucle', 'sol', 40670, 'toujours'],
    ['arche', 'haute', 43000],
    ['arche', 'passerelle', 47120, 'toujours'],
  ]);

export const escalesDeLaVille = (k: Constructeur): void =>
  pose(k, [
    ['arche', 'sol', 7640, 'toujours'],
    ['vague', 'haute', 11500],
    ['arche', 'haute', 14600],
    ['arche', 'passerelle', 20020],
    ['boucle', 'haute', 24900],
    ['vague', 'haute', 29920],
    ['boucle', 'sol', 34250, 'toujours'],
  ]);

export const escalesDeLaPlage = (k: Constructeur): void =>
  pose(k, [
    ['boucle', 'haute', 9270],
    ['vague', 'haute', 13040],
    ['vague', 'haute', 19320],
  ]);

export const escalesDesCollines = (k: Constructeur): void =>
  pose(k, [
    ['boucle', 'haute', 5450],
    ['vague', 'haute', 7400],
    ['vague', 'haute', 9000],
    ['arche', 'sol', 12720, 'toujours'],
    ['marches', 'haute', 14300],
    ['arche', 'haute', 18020],
    ['boucle', 'haute', 20200],
  ]);

export const escalesDuStade = (k: Constructeur): void =>
  pose(k, [
    ['arche', 'sol', 900, 'toujours'],
    ['boucle', 'haute', 8720],
    ['arche', 'haute', 10000],
    ['marches', 'haute', 14100],
    ['arche', 'haute', 19870],
  ]);

export const escalesDuFise = (k: Constructeur): void =>
  pose(k, [
    ['vague', 'haute', 9100],
    ['boucle', 'sol', 9320, 'toujours'],
    ['arche', 'sol', 14280],
    ['arche', 'haute', 16950],
  ]);
