/* L'appareil qui héberge la partie : il s'annonce sur le Wi-Fi, accepte les joueurs, relaie les
   instantanés de chacun aux autres et établit le classement. */
import { Annuaire, Liaison, Veille, salonsDuReseau } from '@piascwal/lan-kit';
import {
  type AnnoncePartie,
  APP,
  JOUEURS_MAX,
  type Joueur,
  type Ligne,
  type MsgCtrl,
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

export class Hote {
  private annuaire: Annuaire<AnnoncePartie> | null = null;
  private readonly pairs: Pair[] = [];
  private readonly arrivees = new Map<string, Ligne>();
  private enCourse = false;
  ecoute: Ecouteurs = ecouteursVides();

  constructor(private readonly moi: Joueur) {}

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
    this.annuaire?.annonce({ nom: this.moi.nom, joueurs: this.joueurs.length, version: this.moi.version });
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
      joueur: { nom: '…', version: '0' },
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
      pair.joueur = { nom: m.nom, version: m.version };
      this.publieSalon();
    } else if (m.t === 'arrivee') this.noteArrivee(pair.joueur.nom, m.total, m.temps);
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
  }

  private publieSalon(): void {
    const joueurs = this.joueurs;
    this.pairs.forEach((p, i) => p.liaison.envoieCtrl({ t: 'salon', joueurs, vous: i + 1 }));
    this.ecoute.salon(joueurs, 0);
    this.annonce();
  }

  lance(niveau: number): void {
    this.enCourse = true;
    this.arrivees.clear();
    this.annuaire?.retireAnnonce();
    for (const p of this.pairs) p.liaison.envoieCtrl({ t: 'depart', niveau });
    this.ecoute.depart(niveau);
  }

  envoieInstantane(b: ArrayBuffer): void {
    for (const p of this.pairs) p.liaison.envoieJeu(b);
  }

  arrive(total: number, temps: number): void {
    this.noteArrivee(this.moi.nom, total, temps);
  }

  private noteArrivee(nom: string, total: number, temps: number): void {
    this.arrivees.set(nom, { nom, total, temps });
    const lignes = [...this.arrivees.values()].sort((a, b) => b.total - a.total);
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
