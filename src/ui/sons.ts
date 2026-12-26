/* Bruitages et musique du jeu, joués par le moteur audio. */
import { type Ambiance } from '../jeu/niveaux/types';
import { type Son } from '../jeu/partie';
import { type Audio, type Note } from '../moteur/audio';

const n = (t: number, freq: number, duree: number, extra: Partial<Note> = {}): Note => ({
  t,
  freq,
  duree,
  ...extra,
});

const BRUITAGES: Partial<Record<Son, readonly Note[]>> = {
  ollie: [n(0, 220, 0.08, { vers: 520, volume: 0.25 })],
  trick: [n(0, 660, 0.06, { vers: 990, onde: 'triangle', volume: 0.2 })],
  tag: [n(0, 587, 0.05), n(0.05, 880, 0.05), n(0.1, 1175, 0.16, { onde: 'triangle' })],
  parfait: [n(0, 784, 0.08), n(0.08, 1047, 0.08), n(0.16, 1319, 0.14)],
  banque: [n(0, 523, 0.07), n(0.07, 659, 0.07), n(0.14, 784, 0.07), n(0.21, 1047, 0.18)],
  encaisse: [
    n(0.12, 1319, 0.05, { volume: 0.18 }),
    n(0.18, 1568, 0.05, { volume: 0.18 }),
    n(0.24, 1976, 0.05, { volume: 0.18 }),
    n(0.3, 2637, 0.2, { volume: 0.2 }),
  ],
  jeton: [n(0, 1319, 0.05, { volume: 0.18 }), n(0.05, 1976, 0.12, { volume: 0.18 })],
  ressort: [n(0, 180, 0.3, { vers: 900, onde: 'triangle', volume: 0.35 })],
  boost: [n(0, 300, 0.25, { vers: 1200, onde: 'sawtooth', volume: 0.15 })],
  balise: [n(0, 880, 0.1), n(0.1, 1175, 0.2)],
  paf: [n(0, 300, 0.1, { vers: 80, volume: 0.35 })],
  perte: [
    n(0, 600, 0.12, { vers: 200, onde: 'sawtooth', volume: 0.25 }),
    n(0.12, 400, 0.2, { vers: 120, volume: 0.2 }),
  ],
  objet: [n(0, 988, 0.06), n(0.06, 1319, 0.06), n(0.12, 1760, 0.2, { onde: 'triangle' })],
  mission: [
    n(0, 659, 0.09),
    n(0.09, 784, 0.09),
    n(0.18, 988, 0.09),
    n(0.27, 1319, 0.35),
    n(0.27, 659, 0.35, { onde: 'triangle' }),
  ],
  arrivee: [
    n(0, 523, 0.12),
    n(0.12, 659, 0.12),
    n(0.24, 784, 0.12),
    n(0.36, 1047, 0.4),
    n(0.36, 523, 0.4, { onde: 'triangle' }),
  ],
};

/** Le public acclame : plusieurs souffles de bruit, comme des cris et des applaudissements. */
function acclame(audio: Audio): void {
  audio.souffle(1.1, 900, 0.22);
  audio.souffle(0.7, 1800, 0.12);
  audio.joue([
    n(0.05, 1200, 0.12, { vers: 1600, onde: 'triangle', volume: 0.06 }),
    n(0.25, 1400, 0.1, { vers: 1900, onde: 'triangle', volume: 0.05 }),
  ]);
}

export function joueSon(audio: Audio, son: Son): void {
  if (son === 'reception') return audio.souffle(0.12, 400, 0.35);
  // une claque dans la main
  if (son === 'tag') audio.souffle(0.07, 2200, 0.5);
  if (son === 'acclamation') return acclame(audio);
  if (son === 'chute') {
    audio.souffle(0.35, 250, 0.5);
    return audio.joue([n(0, 200, 0.25, { vers: 60, onde: 'sawtooth', volume: 0.2 })]);
  }
  const notes = BRUITAGES[son];
  if (notes) audio.joue(notes);
}

/** Thèmes : basse et mélodie (fréquences, 0 = silence), une case par croche. */
const THEMES: Record<Ambiance, { tempo: number; basse: number[]; melodie: number[] }> = {
  jour: {
    tempo: 150,
    basse: [131, 0, 131, 196, 175, 0, 175, 220, 147, 0, 147, 220, 196, 0, 196, 247],
    melodie: [523, 0, 659, 784, 0, 659, 587, 0, 523, 587, 659, 0, 784, 880, 784, 0],
  },
  couchant: {
    tempo: 138,
    basse: [110, 0, 110, 165, 98, 0, 98, 147, 87, 0, 87, 131, 98, 0, 123, 147],
    melodie: [440, 0, 523, 0, 587, 523, 440, 0, 392, 0, 440, 523, 494, 0, 392, 0],
  },
  'big-one': {
    tempo: 160,
    basse: [82, 82, 0, 82, 98, 0, 110, 0, 82, 82, 0, 82, 123, 0, 110, 98],
    melodie: [330, 0, 392, 0, 440, 0, 392, 330, 0, 294, 330, 0, 392, 440, 494, 0],
  },
  'san-francisco': {
    tempo: 128,
    basse: [147, 0, 220, 0, 131, 0, 196, 0, 117, 0, 175, 0, 131, 0, 196, 0],
    melodie: [587, 659, 740, 0, 880, 0, 740, 659, 587, 0, 494, 0, 554, 587, 0, 0],
  },
  plage: {
    tempo: 144,
    basse: [131, 0, 196, 0, 147, 0, 220, 0, 175, 0, 262, 0, 196, 0, 147, 0],
    melodie: [659, 0, 784, 880, 0, 784, 659, 0, 587, 659, 0, 523, 587, 0, 659, 0],
  },
  fise: {
    tempo: 172,
    basse: [110, 110, 0, 110, 147, 0, 131, 0, 98, 98, 0, 98, 131, 0, 147, 165],
    melodie: [440, 0, 523, 659, 0, 587, 523, 0, 494, 523, 0, 659, 784, 0, 659, 0],
  },
  contest: {
    tempo: 176,
    basse: [87, 87, 0, 87, 104, 0, 117, 0, 87, 87, 0, 131, 117, 0, 104, 98],
    melodie: [349, 0, 415, 523, 0, 466, 415, 0, 349, 415, 0, 523, 622, 0, 523, 466],
  },
  hangar: {
    tempo: 168,
    basse: [98, 98, 0, 98, 117, 0, 98, 0, 87, 87, 0, 87, 131, 0, 117, 0],
    melodie: [392, 0, 466, 523, 0, 466, 392, 0, 349, 392, 0, 466, 523, 587, 523, 0],
  },
};

/** Petite musique en boucle, programmée un peu à l'avance. */
export class Musique {
  private minuteur: ReturnType<typeof setInterval> | null = null;
  private prochaine = 0;
  private pas = 0;

  constructor(private readonly audio: Audio) {}

  lance(ambiance: Ambiance): void {
    this.arrete();
    const theme = THEMES[ambiance];
    const croche = 30 / theme.tempo;
    this.prochaine = this.audio.maintenant + 0.1;
    this.pas = 0;
    this.minuteur = setInterval(() => {
      if (!this.audio.actif) {
        this.prochaine = this.audio.maintenant + 0.1;
        return;
      }
      while (this.prochaine < this.audio.maintenant + 0.3) {
        const i = this.pas % theme.basse.length;
        const notes: Note[] = [];
        if (theme.basse[i])
          notes.push(n(0, theme.basse[i]!, croche * 0.9, { onde: 'triangle', volume: 0.22 }));
        if (theme.melodie[i]) notes.push(n(0, theme.melodie[i]!, croche * 0.7, { volume: 0.07 }));
        this.audio.joue(notes, this.prochaine);
        this.prochaine += croche;
        this.pas++;
      }
    }, 100);
  }

  arrete(): void {
    if (this.minuteur) clearInterval(this.minuteur);
    this.minuteur = null;
  }
}
