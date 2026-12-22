/* Figures composées : une à trois poses du corps (`poses.ts`) et un mouvement de planche dessiné en code,
   combinés façon arcade. Le premier flip d'un saut garde le plus souvent son image ; les suivants sont
   composés. Le joystick choisit la famille du flip, le hasard la variante et les poses. Plus il reste de
   temps en l'air, plus la figure peut être longue : flip double, puis plusieurs poses d'affilée. */
import { type Mouvement } from '../planches';
import { TRICKS as R } from '../reglages';
import { type DefTrick, type Etape } from './catalogue';
import { type Hasard } from './hasard';
import { POSES_CORPS, type PoseCorps } from './poses';

interface FlipPlanche {
  id: Mouvement;
  nom: string;
  points: number;
}

/** Une famille de flips : les simples (le premier est celui du joystick) et le grand, plus long. */
interface FamilleFlips {
  simples: readonly FlipPlanche[];
  grand: FlipPlanche;
}

const f = (id: Mouvement, nom: string, points: number): FlipPlanche => ({ id, nom, points });

const FAMILLES: Readonly<Record<string, FamilleFlips>> = {
  kickflip: {
    simples: [
      f('kickflip', 'KICKFLIP', 100),
      f('hardflip', 'HARDFLIP', 200),
      f('varial', 'VARIAL KICKFLIP', 180),
    ],
    grand: f('double-kickflip', 'DOUBLE KICKFLIP', 300),
  },
  heelflip: {
    simples: [
      f('heelflip', 'HEELFLIP', 120),
      f('varial-heelflip', 'VARIAL HEELFLIP', 190),
      f('laser', 'LASER FLIP', 280),
    ],
    grand: f('double-heelflip', 'DOUBLE HEELFLIP', 320),
  },
  shoveit: {
    simples: [f('shoveit', 'SHOVE-IT', 80), f('shoveit-360', '360 SHOVE-IT', 160)],
    grand: f('shoveit-540', '540 SHOVE-IT', 280),
  },
  treflip: { simples: [f('treflip', '360 FLIP', 250)], grand: f('flip-720', '720 FLIP', 450) },
  impossible: {
    simples: [f('impossible', 'IMPOSSIBLE', 300)],
    grand: f('double-impossible', 'DOUBLE IMPOSSIBLE', 480),
  },
};

/** Les formes possibles, de la plus longue à la plus courte (la dernière est toujours permise). */
const FORMES = [
  { poses: 3, grand: true },
  { poses: 2, grand: true },
  { poses: 1, grand: true },
  { poses: 1, grand: false },
] as const;
type Forme = (typeof FORMES)[number];

/** Durée d'une forme, en nombre de flips simples. */
const dureeForme = (x: Forme): number => x.poses - 1 + (x.grand ? R.dureeGrandFlip : 1);

/** La plus longue forme qui tient dans le temps restant, ou parfois une plus courte (pour varier). */
function choisitForme(h: Hasard, reste: number, dureeFlip: number): Forme {
  const tiennent = FORMES.filter((x) => dureeForme(x) * dureeFlip + R.margeFigureLongue <= reste);
  return tiennent.find(() => h.tire() < R.chanceFigureLongue) ?? FORMES[FORMES.length - 1]!;
}

function pioche<T>(h: Hasard, choix: readonly T[]): T {
  return choix[Math.min(choix.length - 1, Math.floor(h.tire() * choix.length))]!;
}

/** Poses déjà vues dans la figure précédente (l'identifiant est « pose+pose:flip »). */
const posesDe = (id: string | null): string[] => id?.split(':')[0]!.split('+') ?? [];

function choisitPoses(
  h: Hasard,
  n: number,
  precedente: string | null,
  toutes: readonly PoseCorps[],
): PoseCorps[] {
  const prises = posesDe(precedente);
  return Array.from({ length: n }, () => {
    const p = pioche(
      h,
      toutes.filter((x) => !prises.includes(x.id)),
    );
    prises.push(p.id);
    return p;
  });
}

/** Une figure composée sur la famille de `flip`, qui tient dans `reste` secondes en l'air. */
export function composee(
  h: Hasard,
  flip: DefTrick,
  precedente: string | null,
  reste = 0,
  dureeFlip: number = R.dureeFlip,
  toutes: readonly PoseCorps[] = POSES_CORPS,
): DefTrick {
  const famille = FAMILLES[flip.id]!;
  const forme = choisitForme(h, reste, dureeFlip);
  const poses = choisitPoses(h, forme.poses, precedente, toutes);
  const final = forme.grand ? famille.grand : pioche(h, famille.simples);
  const etapes: Etape[] = poses.map((p, i) => {
    const derniere = i === poses.length - 1;
    return {
      nom: derniere ? `${p.nom} ${final.nom}` : p.nom,
      anim: p.anim,
      images: p.images,
      mouvement: derniere ? final.id : famille.simples[0]!.id,
      duree: derniere && forme.grand ? R.dureeGrandFlip : 1,
    };
  });
  return {
    id: `${poses.map((p) => p.id).join('+')}:${final.id}`,
    nom: [...poses.map((p) => p.nom), final.nom].join(' '),
    famille: 'flip',
    points: poses.reduce((s, p) => s + p.bonus, final.points),
    anim: etapes[0]!.anim,
    images: etapes[0]!.images,
    etapes,
  };
}

/** Durée d'une figure, en nombre de flips simples. */
export const dureeEnFlips = (d: DefTrick): number => d.etapes?.reduce((s, e) => s + e.duree, 0) ?? 1;

/** Où en est une figure composée : l'étape en cours (`t` compté en flips simples) et son avancée (0 à 1). */
export function etapeA(etapes: readonly Etape[], t: number): { etape: Etape; n: number; progres: number } {
  let debut = 0;
  for (const [n, etape] of etapes.entries()) {
    if (t < debut + etape.duree || n === etapes.length - 1)
      return { etape, n, progres: Math.min(1, (t - debut) / etape.duree) };
    debut += etape.duree;
  }
  throw new Error('Figure composée sans étape');
}
