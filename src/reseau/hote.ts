/* L'appareil qui héberge la partie : il s'annonce sur le Wi-Fi, accepte les joueurs, relaie les
   instantanés de chacun aux autres et établit le classement. */
import { Annuaire, Liaison, Veille, salonsDuReseau } from '@piascwal/lan-kit';
import { type Mode, type Resultat, classe, niveauxDuMode } from '../jeu/modes';
import {
  type AnnoncePartie,
  APP,
  JOUEURS_MAX,
  type Joueur,
  type Ligne,
  type MsgCtrl,
  type Reglages,
  decode,
  encode,
  valideAnnoncePartie,
  valideCtrl,
} from './protocole';
import { type Ecouteurs, ecouteursVides } from './ecouteurs';

interface Pair {
  liaison: Liaison;
  veille: Veille;
  joueur: Joueur;
}

const PAS_FINI: Resultat = { fini: false, score: 0, combos: 0, meilleurCombo: 0, temps: 0 };

export class Hote {
  private annuaire: Annuaire<AnnoncePartie> | null = null;
  private readonly pairs: Pair[] = [];
  /** résultats de la partie en cours, par joueur (deux joueurs peuvent avoir le même pseudo) */
  private readonly lignes = new Map<Joueur, Ligne>();
  private course = 0;
  private enCourse = false;
  ecoute: Ecouteurs = ecouteursVides();

  constructor(
    private readonly moi: Joueur,
    public reglages: Reglages,
  ) {}

  get joueurs(): Joueur[] {
    return [this.moi, ...this.pairs.map((p) => p.joueur)];
  }

  async ouvre(): Promise<void> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    const annuaire = new Annuaire<AnnoncePartie>({
      app: APP,
      salons,
      valideContenu: valideAnnoncePartie,
      testament: true,
    });
    this.annuaire = annuaire;
    annuaire.onSignal = (de, salon, s) => {
      if (s.type !== 'offre') return;
      if (this.pairs.length + 1 >= JOUEURS_MAX || this.enCourse) {
        void annuaire.signale(de, salon, { type: 'refus', raison: 'complet' });
        return;
      }
      void this.accueille(de, salon, s.sdp, ipsPubliques);
    };
    await annuaire.ouvre();
    this.annonce();
  }

  private annonce(): void {
    const { nom, version } = this.moi;
    this.annuaire?.annonce({ nom, joueurs: this.joueurs.length, version, mode: this.reglages.mode });
  }

  private async accueille(de: string, salon: number, sdp: string, ips: string[]): Promise<void> {
    const liaison = new Liaison(true, ips);
    try {
      const reponse = await liaison.accepteOffre(sdp);
      await this.annuaire?.signale(de, salon, { type: 'reponse', sdp: reponse });
      await liaison.ouverte();
    } catch {
      liaison.ferme();
      return;
    }
    const pair: Pair = {
      liaison,
      veille: new Veille(liaison, () => liaison.ferme()),
      joueur: { nom: 'JOUEUR', version: '0', perso: this.moi.perso },
    };
    liaison.onCtrl = (brut) => {
      if (pair.veille.recu(brut as { t: string })) return;
      const m = valideCtrl(brut);
      if (m) this.recoit(pair, m);
    };
    liaison.onJeu = (b) => this.relaie(pair, b);
    liaison.onFerme = () => this.retire(pair);
    this.pairs.push(pair);
  }

  private recoit(pair: Pair, m: MsgCtrl): void {
    if (m.t === 'bonjour') {
      Object.assign(pair.joueur, { nom: m.nom, version: m.version, perso: m.perso });
      this.publieSalon();
    } else if (m.t === 'perso') {
      pair.joueur.perso = m.perso;
      this.publieSalon();
    } else if (m.t === 'arrivee' && m.course === this.course) this.noteArrivee(pair.joueur, m.resultat);
  }

  private relaie(pair: Pair, b: ArrayBuffer): void {
    pair.veille.recuJeu();
    const i = decode(b);
    const index = this.pairs.indexOf(pair) + 1;
    if (!i || index <= 0) return;
    const corrige = encode({ ...i, joueur: index });
    for (const autre of this.pairs) if (autre !== pair) autre.liaison.envoieJeu(corrige);
    this.ecoute.instantane({ ...i, joueur: index });
  }

  private retire(pair: Pair): void {
    pair.veille.arrete();
    const i = this.pairs.indexOf(pair);
    if (i >= 0) this.pairs.splice(i, 1);
    this.publieSalon();
    // parti sans finir : on ne l'attend plus
    if (this.lignes.get(pair.joueur)?.fini === false) {
      this.lignes.delete(pair.joueur);
      this.publieClassement();
    }
  }

  private publieSalon(): void {
    const joueurs = this.joueurs;
    this.pairs.forEach((p, i) =>
      p.liaison.envoieCtrl({ t: 'salon', joueurs, vous: i + 1, reglages: this.reglages }),
    );
    this.ecoute.salon(joueurs, 0, this.reglages);
    if (!this.enCourse) this.annonce();
  }

  /** L'hôte change de mode ou de niveau : tout le salon le voit. */
  regle(reglages: Reglages): void {
    this.reglages = reglages;
    this.publieSalon();
  }

  /** Autre mode : on garde le niveau s'il y est proposé, sinon le premier. */
  changeMode(mode: Mode): void {
    const niveaux = niveauxDuMode(mode);
    const garde = niveaux.find((n) => n.numero === this.reglages.niveau) ?? niveaux[0]!;
    this.regle({ mode, niveau: garde.numero });
  }

  choisitPerso(perso: string): void {
    this.moi.perso = perso;
    this.publieSalon();
  }

  lance(): void {
    this.enCourse = true;
    this.course++;
    this.lignes.clear();
    for (const j of this.joueurs) this.lignes.set(j, { nom: j.nom, perso: j.perso, ...PAS_FINI });
    this.annuaire?.retireAnnonce();
    const depart = { ...this.reglages, course: this.course };
    for (const p of this.pairs) p.liaison.envoieCtrl({ t: 'depart', ...depart });
    this.ecoute.depart(depart);
    this.publieClassement();
  }

  envoieInstantane(b: ArrayBuffer): void {
    for (const p of this.pairs) p.liaison.envoieJeu(b);
  }

  arrive(course: number, resultat: Resultat): void {
    if (course === this.course) this.noteArrivee(this.moi, resultat);
  }

  private noteArrivee(j: Joueur, resultat: Resultat): void {
    this.lignes.set(j, { nom: j.nom, perso: j.perso, ...resultat, fini: true });
    this.publieClassement();
  }

  private publieClassement(): void {
    const lignes = classe([...this.lignes.values()], this.reglages.mode);
    for (const p of this.pairs) p.liaison.envoieCtrl({ t: 'classement', lignes });
    this.ecoute.classement(lignes);
  }

  /** Retour au salon après une course : on peut relancer. */
  rouvre(): void {
    this.enCourse = false;
    this.annonce();
  }

  latence(): (number | null)[] {
    return this.pairs.map((p) => p.veille.latenceMs);
  }

  ferme(): void {
    for (const p of [...this.pairs]) p.liaison.ferme();
    this.annuaire?.ferme();
  }
}
