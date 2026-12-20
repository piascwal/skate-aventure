/* La partie à plusieurs vue par le jeu : rôle (hôte ou invité), joueurs du salon, fantômes des autres,
   envoi régulier de notre position, classement d'arrivée. */
import { nettoiePseudo } from '@piascwal/lan-kit';
import { nomAnim, numeroAnim } from '../jeu/noms-anims';
import { type Fantome } from '../rendu/fantomes';
import { Hote } from './hote';
import { type Invite } from './invite';
import { type Joueur, type Ligne, encode } from './protocole';

const ENVOIS_PAR_SECONDE = 20;
/** un fantôme sans nouvelles depuis ce temps disparaît */
const OUBLI = 3;

export type Visible = Omit<Fantome, 'nom' | 'planche' | 'progres'> & { planche: number; progres: number };

export class Multi {
  joueurs: Joueur[] = [];
  moi = 0;
  classement: Ligne[] = [];
  private readonly fantomes = new Map<number, Fantome & { age: number }>();
  private attente = 0;
  surSalon: () => void = () => {};
  surDepart: (niveau: number) => void = () => {};
  surClassement: () => void = () => {};
  surCoupure: () => void = () => {};

  constructor(readonly role: Hote | Invite) {
    role.ecoute = {
      salon: (joueurs, moi) => {
        this.joueurs = joueurs;
        this.moi = moi;
        this.surSalon();
      },
      depart: (niveau) => {
        this.classement = [];
        this.fantomes.clear();
        this.surDepart(niveau);
      },
      instantane: (i) => {
        if (i.joueur === this.moi) return;
        const nom = this.joueurs[i.joueur]?.nom ?? '?';
        this.fantomes.set(i.joueur, { ...i, nom, anim: nomAnim(i.anim), age: 0 });
      },
      classement: (lignes) => {
        this.classement = lignes;
        this.surClassement();
      },
      coupure: () => this.surCoupure(),
    };
  }

  static joueur(pseudo: string): Joueur {
    return { nom: nettoiePseudo(pseudo, 'SKATEUR'), version: __VERSION__ };
  }

  get estHote(): boolean {
    return this.role instanceof Hote;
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

  arrive(total: number, temps: number): void {
    this.role.arrive(total, temps);
  }

  ferme(): void {
    this.role.ferme();
  }
}
