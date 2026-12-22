/* La partie à plusieurs vue par le jeu : rôle (hôte ou invité), joueurs du salon, réglages choisis par l'hôte,
   fantômes des autres, envoi régulier de notre position, classement. */
import { nettoiePseudo } from '@piascwal/lan-kit';
import { type Resultat } from '../jeu/modes';
import { nomAnim, numeroAnim } from '../jeu/noms-anims';
import { type Fantome } from '../rendu/fantomes';
import { type Concurrent } from '../rendu/hud-course';
import { Hote } from './hote';
import { type Invite } from './invite';
import { type Depart, type Joueur, type Ligne, type Reglages, encode } from './protocole';

const ENVOIS_PAR_SECONDE = 20;
/** un fantôme sans nouvelles depuis ce temps disparaît */
const OUBLI = 3;

export type Visible = Omit<Fantome, 'nom' | 'perso' | 'planche' | 'progres'> & {
  planche: number;
  progres: number;
  score: number;
};

type Suivi = Fantome & { age: number; score: number };

export class Multi {
  joueurs: Joueur[] = [];
  moi = 0;
  reglages: Reglages = { mode: 'chrono', niveau: 1 };
  /** partie en cours (ou la dernière) */
  depart: Depart | null = null;
  classement: Ligne[] = [];
  private readonly fantomes = new Map<number, Suivi>();
  private attente = 0;
  surSalon: () => void = () => {};
  surDepart: (d: Depart) => void = () => {};
  surClassement: () => void = () => {};
  surCoupure: () => void = () => {};

  constructor(readonly role: Hote | Invite) {
    if (role instanceof Hote) this.reglages = role.reglages;
    role.ecoute = {
      salon: (joueurs, moi, reglages) => {
        // quelqu'un est parti : les numéros des joueurs ont pu changer
        if (joueurs.length !== this.joueurs.length) this.fantomes.clear();
        this.joueurs = joueurs;
        this.moi = moi;
        this.reglages = reglages;
        this.surSalon();
      },
      depart: (d) => {
        this.depart = d;
        this.classement = [];
        this.fantomes.clear();
        this.surDepart(d);
      },
      instantane: (i) => {
        if (i.joueur === this.moi) return;
        const j = this.joueurs[i.joueur];
        const qui = { nom: j?.nom ?? '?', perso: j?.perso ?? 'mat' };
        this.fantomes.set(i.joueur, { ...i, ...qui, anim: nomAnim(i.anim), age: 0 });
      },
      classement: (lignes) => {
        this.classement = lignes;
        this.surClassement();
      },
      coupure: () => this.surCoupure(),
    };
  }

  static joueur(pseudo: string, perso: string): Joueur {
    return { nom: nettoiePseudo(pseudo, 'SKATEUR'), version: __VERSION__, perso };
  }

  get estHote(): boolean {
    return this.role instanceof Hote;
  }

  /** Tout le monde a fini : on peut lancer la revanche. */
  get termine(): boolean {
    return this.classement.length > 0 && this.classement.every((l) => l.fini);
  }

  /** À chaque pas de jeu : vieillit les fantômes et envoie notre position de temps en temps. */
  tick(dt: number, moi: Visible): void {
    for (const [k, f] of this.fantomes) {
      f.age += dt;
      if (f.age > OUBLI) this.fantomes.delete(k);
    }
    this.attente -= dt;
    if (this.attente > 0) return;
    this.attente = 1 / ENVOIS_PAR_SECONDE;
    const b = encode({ ...moi, joueur: this.moi, anim: numeroAnim(moi.anim) });
    this.role.envoieInstantane(b);
  }

  visibles(): Fantome[] {
    return [...this.fantomes.values()];
  }

  /** Classement en direct : aux points en tricks, au plus avancé sur la piste en chrono. */
  enDirect(x: number, score: number): Concurrent[] {
    const mode = this.depart?.mode ?? this.reglages.mode;
    const moi = { nom: this.joueurs[this.moi]?.nom ?? 'TOI', moi: true, x, score };
    const autres = [...this.fantomes.values()].map((f) => ({ ...f, moi: false }));
    const mesure = (j: { x: number; score: number }) => (mode === 'tricks' ? j.score : j.x);
    return [moi, ...autres]
      .sort((a, b) => mesure(b) - mesure(a))
      .map((j) => ({ nom: j.nom, moi: j.moi, detail: mode === 'tricks' ? String(j.score) : '' }));
  }

  choisitPerso(perso: string): void {
    this.role.choisitPerso(perso);
  }

  arrive(resultat: Resultat): void {
    if (this.depart) this.role.arrive(this.depart.course, resultat);
  }

  ferme(): void {
    this.role.ferme();
  }
}
