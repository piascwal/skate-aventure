/* Table de mixage : une piste par instrument (saturation, haut-parleur d'ampli, place à gauche ou à droite, volume),
   une petite pièce qui résonne, puis un compresseur. */

export type NomPiste =
  'guitare-gauche' | 'guitare-droite' | 'claire' | 'contretemps' | 'basse' | 'cuivres' | 'batterie';

interface Reglage {
  volume: number;
  /** -1 : à gauche, 1 : à droite */
  cote: number;
  /** gain avant saturation (0 : pas de saturation) */
  drive: number;
  /** ce que laisse passer l'ampli (Hz) */
  bas: number;
  haut: number;
  /** part envoyée dans la pièce */
  piece: number;
  /** bosse de l'ampli : fréquence, décibels */
  bosse?: readonly [number, number];
}

const REGLAGES: Record<NomPiste, Reglage> = {
  'guitare-gauche': {
    volume: 0.3,
    cote: -0.75,
    drive: 14,
    bas: 95,
    haut: 4600,
    piece: 0.08,
    bosse: [2100, 5],
  },
  'guitare-droite': {
    volume: 0.3,
    cote: 0.75,
    drive: 11,
    bas: 105,
    haut: 4200,
    piece: 0.08,
    bosse: [1700, 5],
  },
  claire: { volume: 0.55, cote: 0.2, drive: 0, bas: 120, haut: 6500, piece: 0.4 },
  contretemps: { volume: 0.42, cote: -0.35, drive: 2.5, bas: 350, haut: 5200, piece: 0.2, bosse: [1500, 4] },
  basse: { volume: 0.55, cote: 0, drive: 2.2, bas: 38, haut: 2200, piece: 0, bosse: [700, 4] },
  cuivres: { volume: 0.34, cote: 0.12, drive: 1.6, bas: 180, haut: 7000, piece: 0.32, bosse: [1300, 4] },
  batterie: { volume: 0.85, cote: 0, drive: 0, bas: 30, haut: 16000, piece: 0.12 },
};

export const NOMS_PISTES = Object.keys(REGLAGES) as NomPiste[];

function courbe(drive: number): Float32Array<ArrayBuffer> {
  const c = new Float32Array(2048);
  for (let i = 0; i < c.length; i++) {
    const x = (i / (c.length - 1)) * 2 - 1;
    // un peu dissymétrique, comme une lampe : cela ajoute de la chaleur
    c[i] = (Math.tanh(drive * (x + 0.04)) - Math.tanh(drive * 0.04)) / Math.tanh(drive);
  }
  return c;
}

function filtre(
  ctx: BaseAudioContext,
  type: BiquadFilterType,
  f: number,
  q = 0.7,
  gain = 0,
): BiquadFilterNode {
  const n = ctx.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  n.gain.value = gain;
  return n;
}

function gain(ctx: BaseAudioContext, v: number): GainNode {
  const g = ctx.createGain();
  g.gain.value = v;
  return g;
}

function piste(ctx: BaseAudioContext, r: Reglage, sortie: AudioNode, piece: AudioNode): AudioNode {
  const entree = gain(ctx, 1);
  const chaine: AudioNode[] = [entree];
  if (r.drive) {
    const s = ctx.createWaveShaper();
    s.curve = courbe(r.drive);
    s.oversample = '2x';
    chaine.push(s);
  }
  chaine.push(filtre(ctx, 'highpass', r.bas), filtre(ctx, 'lowpass', r.haut));
  if (r.drive > 5) chaine.push(filtre(ctx, 'lowpass', r.haut * 1.1), filtre(ctx, 'peaking', 420, 1, -4));
  if (r.bosse) chaine.push(filtre(ctx, 'peaking', r.bosse[0], 0.8, r.bosse[1]));
  const pan = ctx.createStereoPanner();
  pan.pan.value = r.cote;
  const volume = gain(ctx, r.volume);
  chaine.push(volume, pan);
  chaine.reduce((a, b) => a.connect(b));
  pan.connect(sortie);
  if (r.piece) volume.connect(gain(ctx, r.piece)).connect(piece);
  return entree;
}

/** Résonance courte d'une salle de concert, calculée (bruit qui s'éteint). */
function salle(ctx: BaseAudioContext, alea: () => number): ConvolverNode {
  const b = ctx.createBuffer(2, Math.ceil(0.55 * ctx.sampleRate), ctx.sampleRate);
  for (const c of [0, 1]) {
    const d = b.getChannelData(c);
    let doux = 0;
    for (let i = 0; i < d.length; i++) {
      doux += (alea() * 2 - 1 - doux) * 0.5;
      d[i] = doux * Math.exp(-i / ctx.sampleRate / 0.12);
    }
  }
  const n = ctx.createConvolver();
  n.buffer = b;
  return n;
}

/** Monte la table et rend l'entrée de chaque piste. */
export function table(ctx: BaseAudioContext, alea: () => number): Record<NomPiste, AudioNode> {
  const compresseur = ctx.createDynamicsCompressor();
  Object.entries({ threshold: -16, ratio: 3.5, attack: 0.006, release: 0.14, knee: 8 }).forEach(([k, v]) => {
    compresseur[k as 'threshold' | 'ratio' | 'attack' | 'release' | 'knee'].value = v;
  });
  compresseur.connect(ctx.destination);
  const piece = salle(ctx, alea);
  piece.connect(compresseur);
  const pistes = NOMS_PISTES.map((n) => [n, piste(ctx, REGLAGES[n], compresseur, piece)]);
  return Object.fromEntries(pistes) as Record<NomPiste, AudioNode>;
}
