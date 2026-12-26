/* La partie à plusieurs vue par le jeu : rôle (hôte ou invité), joueurs du salon, réglages choisis par l'hôte,
   fantômes des autres, envoi régulier de notre position, classement. */
import { nettoiePseudo } from '@piascwal/lan-kit';
import { MARGE_CHRONO, avancee, bornesDe, creeDuel, suitDuel } from '../jeu/duel';
import { type Resultat } from '../jeu/modes';
import { nomAnim, numeroAnim } from '../jeu/noms-anims';
import { type Partie } from '../jeu/partie';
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
  private duel = creeDuel();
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
        if (joueurs.length !== this.joueurs.length) this.oublie();
        this.joueurs = joueurs;
        this.moi = moi;
        this.reglages = reglages;
        this.surSalon();
      },
      depart: (d) => {
        this.depart = d;
        this.classement = [];
        this.oublie();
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

  private oublie(): void {
    this.fantomes.clear();
    this.duel = creeDuel();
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

  /** Classement en direct : aux points en tricks, au plus avancé sur la piste en chrono (arrivée comprise). */
  enDirect(p: Partie, temps: number): Concurrent[] {
    const tricks = (this.depart?.mode ?? this.reglages.mode) === 'tricks';
    const bornes = bornesDe(p);
    const joueurs = new Map<number, { x: number; score: number }>(this.fantomes);
    joueurs.set(this.moi, { x: p.skateur.corps.x, score: p.score });
    const coureurs = [...joueurs].map(([id, j]) => ({
      id,
      mesure: tricks ? j.score : Math.min(j.x, bornes.arrivee),
    }));
    suitDuel(this.duel, coureurs, tricks ? 0 : MARGE_CHRONO, temps);
    const { ordre, dernier } = this.duel;
    return ordre.map((id) => {
      const { x, score } = joueurs.get(id)!;
      return {
        nom: this.joueurs[id]?.nom ?? '?',
        perso: this.joueurs[id]?.perso ?? 'mat',
        moi: id === this.moi,
        ...(tricks ? { points: score } : { avancee: avancee(x, bornes) }),
        ...(dernier?.id === id
          ? { passe: { depuis: temps - dernier.quand, moi: dernier.passe === this.moi } }
          : {}),
      };
    });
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
