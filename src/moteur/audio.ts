/* Son synthétisé (Web Audio) : bips 8 bits, bruits, boucle de roulement, petite musique. Le contexte
   est créé au premier geste ; tout est coupé dès que l'appli passe en arrière-plan. */
export type Onde = OscillatorType;

export interface Note {
  /** décalage en secondes depuis maintenant */
  t: number;
  freq: number;
  duree: number;
  onde?: Onde;
  volume?: number;
  /** fréquence d'arrivée (glissando) */
  vers?: number;
}

/** Morceau en cours de lecture. */
export interface Lecture {
  /** où en est le morceau (s) */
  position(): number;
  arrete(): void;
}

/** entrée et sortie en douceur d'un morceau (s) */
const FONDU = 0.02;

export class Audio {
  private ctx: AudioContext | null = null;
  private maitre: GainNode | null = null;
  private bruitBuffer: AudioBuffer | null = null;
  private roulement: { gain: GainNode; filtre: BiquadFilterNode } | null = null;
  private volume = 0.7;
  private coupe = false;

  /** À appeler sur un geste de l'utilisateur. */
  reveille(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.maitre = this.ctx.createGain();
      this.maitre.connect(this.ctx.destination);
      this.appliqueVolume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  suspend(): void {
    void this.ctx?.suspend();
    this.regleRoulement(0, 0);
  }

  reprend(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  regle(volume: number, coupe: boolean): void {
    this.volume = volume;
    this.coupe = coupe;
    this.appliqueVolume();
  }

  private appliqueVolume(): void {
    if (this.maitre) this.maitre.gain.value = this.coupe ? 0 : this.volume * 0.5;
  }

  get actif(): boolean {
    return !!this.ctx && this.ctx.state === 'running' && !this.coupe;
  }

  get maintenant(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** Le son sort-il vraiment ? (faux avant le premier geste, ou en arrière-plan) */
  get enMarche(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Lit un morceau enregistré, à partir de `depuis` secondes. Suit le volume et la coupure du son du jeu. */
  lit(morceau: AudioBuffer, depuis: number, volume: number): Lecture | null {
    const { ctx, maitre } = this;
    if (!ctx || !maitre) return null;
    const src = ctx.createBufferSource();
    src.buffer = morceau;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(volume, ctx.currentTime + FONDU);
    src.connect(g).connect(maitre);
    src.start(0, depuis);
    const debut = ctx.currentTime - depuis;
    return {
      position: () => ctx.currentTime - debut,
      arrete: () => {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setTargetAtTime(0, ctx.currentTime, FONDU);
        src.stop(ctx.currentTime + FONDU * 6);
      },
    };
  }

  /** Joue des notes ; `debut` absolu (temps du contexte) pour la musique, sinon maintenant. */
  joue(notes: readonly Note[], debut = this.maintenant): void {
    const ctx = this.ctx;
    const maitre = this.maitre;
    if (!ctx || !maitre || !this.actif) return;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = debut + n.t;
      osc.type = n.onde ?? 'square';
      osc.frequency.setValueAtTime(n.freq, t0);
      if (n.vers) osc.frequency.exponentialRampToValueAtTime(n.vers, t0 + n.duree);
      g.gain.setValueAtTime((n.volume ?? 0.3) * 0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + n.duree);
      osc.connect(g).connect(maitre);
      osc.start(t0);
      osc.stop(t0 + n.duree + 0.02);
    }
  }

  private bruit(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.bruitBuffer) {
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.bruitBuffer = b;
    }
    return this.bruitBuffer;
  }

  /** Souffle de bruit filtré (chute, réception, grind). */
  souffle(duree: number, frequence: number, volume = 0.3): void {
    const ctx = this.ctx;
    const buffer = this.bruit();
    if (!ctx || !buffer || !this.maitre || !this.actif) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = frequence;
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duree);
    src.connect(f).connect(g).connect(this.maitre);
    src.start();
    src.stop(ctx.currentTime + duree);
  }

  /** Bruit continu des roues : volume et hauteur suivent la vitesse (0 = silence). */
  regleRoulement(volume: number, frequence: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.maitre) return;
    if (!this.roulement) {
      const buffer = this.bruit();
      if (!buffer) return;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filtre).connect(gain).connect(this.maitre);
      src.start();
      this.roulement = { gain, filtre };
    }
    this.roulement.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    this.roulement.filtre.frequency.setTargetAtTime(Math.max(60, frequence), ctx.currentTime, 0.05);
  }
}
