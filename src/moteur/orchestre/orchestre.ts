/* L'orchestre : transforme une partition en un son prêt à jouer. Les notes sont d'abord écrites dans une piste par
   instrument (simples additions), puis la table de mixage traite les pistes d'un coup, hors du fil du jeu. Pendant le
   film, le téléphone n'a plus qu'un son à lire. Rien à télécharger : tout est synthétisé. */
import { type NoteMusique } from '../../jeu/musique/partition';
import { type Corde, corde } from './cordes';
import { souffle } from './cuivres';
import { type Batterie, NOTE_TOM, batterie, hasard } from './percussions';
import { type NomPiste, NOMS_PISTES, table } from './table';

/** assez pour des cymbales, un quart de calcul et de mémoire en moins que la qualité d'un disque */
const FREQUENCE = 32000;
/** le dernier accord a le temps de s'éteindre */
const QUEUE = 0.6;
const CRETE = 0.92;
/** fin de note : le son est étouffé en quelques millisecondes, comme une main posée sur les cordes */
const ETOUFFE = 0.012;

const CORDES = {
  saturee: { tenue: 5, brillance: 0.75 },
  etouffee: { tenue: 0.22, brillance: 0.5 },
  contretemps: { tenue: 0.9, brillance: 0.9 },
  claire: { tenue: 2.4, brillance: 0.6 },
  basse: { tenue: 3, brillance: 0.4 },
} satisfies Record<string, Corde>;

type NomCorde = keyof typeof CORDES;

const VOLUMES: Record<keyof Batterie, number> = {
  'grosse-caisse': 0.95,
  'caisse-claire': 0.8,
  charley: 0.3,
  'charley-ouvert': 0.3,
  cymbale: 0.42,
  tom: 0.8,
  baguette: 0.5,
};

const estCorde = (x: string): x is NomCorde => x in CORDES;
const estPercussion = (x: string): x is keyof Batterie => x in VOLUMES;

interface Lecture {
  t: number;
  duree: number;
  volume: number;
  vitesse: number;
}

/** Ajoute un son à une piste, à la vitesse voulue. */
function ajoute(piste: Float32Array, son: Float32Array, l: Lecture): void {
  const debut = Math.round(l.t * FREQUENCE);
  const tenue = l.duree * FREQUENCE;
  const chute = ETOUFFE * FREQUENCE;
  const n = Math.min(piste.length - debut, Math.floor((son.length - 2) / l.vitesse), tenue + 6 * chute);
  for (let i = 0; i < n; i++) {
    const p = i * l.vitesse;
    const k = p | 0;
    const x = son[k]! + (son[k + 1]! - son[k]!) * (p - k);
    piste[debut + i]! += x * l.volume * (i > tenue ? Math.exp((tenue - i) / chute) : 1);
  }
}

class Orchestre {
  private readonly alea = hasard(2412);
  private readonly batterie: Batterie;
  private readonly cordes = new Map<string, ReturnType<typeof corde>>();
  private readonly pistes: Record<NomPiste, AudioBuffer>;

  constructor(private readonly ctx: OfflineAudioContext) {
    this.batterie = batterie(ctx);
    const vide = () => ctx.createBuffer(1, ctx.length, FREQUENCE);
    this.pistes = Object.fromEntries(NOMS_PISTES.map((n) => [n, vide()])) as Record<NomPiste, AudioBuffer>;
  }

  private piste(nom: NomPiste): Float32Array {
    return this.pistes[nom].getChannelData(0);
  }

  /** Personne ne joue exactement sur le temps : quelques millisecondes d'écart. */
  private humain(ms: number): number {
    return (this.alea() * ms) / 1000;
  }

  private pince(nom: NomCorde, n: NoteMusique): void {
    const cle = `${nom}-${n.note}`;
    let c = this.cordes.get(cle);
    if (!c) this.cordes.set(cle, (c = corde(this.ctx, n.note, CORDES[nom])));
    const { son, vitesse } = c;
    const joue = (piste: NomPiste, volume: number, desaccord = 1) =>
      ajoute(this.piste(piste), son.getChannelData(0), {
        t: n.t + this.humain(6),
        duree: n.duree,
        volume,
        vitesse: vitesse * desaccord,
      });
    if (nom !== 'saturee' && nom !== 'etouffee') return joue(nom, n.force * 0.8);
    // deux guitaristes, un de chaque côté, jamais tout à fait accordés
    joue('guitare-gauche', n.force * 0.5, 0.9985);
    joue('guitare-droite', n.force * 0.5, 1.0015);
  }

  note(n: NoteMusique): void {
    if (estCorde(n.instrument)) return this.pince(n.instrument, n);
    if (estPercussion(n.instrument)) {
      const son = this.batterie[n.instrument];
      const vitesse = n.instrument === 'tom' ? 2 ** ((n.note - NOTE_TOM) / 12) : 1;
      const volume = n.force * VOLUMES[n.instrument];
      const l = { t: n.t + this.humain(3), duree: son.duration, volume, vitesse };
      return ajoute(this.piste('batterie'), son.getChannelData(0), l);
    }
    const volume = n.force * (n.instrument === 'trompette' ? 0.34 : 0.3);
    souffle(this.piste('cuivres'), FREQUENCE, { ...n, t: n.t + this.humain(9), volume });
  }

  /** Branche les pistes sur la table et enregistre. */
  mixe(): Promise<AudioBuffer> {
    const entrees = table(this.ctx, hasard(77));
    for (const nom of NOMS_PISTES) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.pistes[nom];
      src.connect(entrees[nom]);
      src.start();
    }
    return this.ctx.startRendering();
  }
}

/** Ramène le point le plus fort juste sous la limite. */
function ajuste(b: AudioBuffer): AudioBuffer {
  const voies = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  let max = 0;
  for (const d of voies) for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i]!));
  const k = max > 0 ? CRETE / max : 1;
  for (const d of voies) for (let i = 0; i < d.length; i++) d[i] = d[i]! * k;
  return b;
}

/** Enregistre un morceau de `duree` secondes. */
export async function enregistre(notes: readonly NoteMusique[], duree: number): Promise<AudioBuffer> {
  const o = new Orchestre(new OfflineAudioContext(2, Math.ceil((duree + QUEUE) * FREQUENCE), FREQUENCE));
  for (const n of notes) o.note(n);
  return ajuste(await o.mixe());
}
