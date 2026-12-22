/* Un joueur qui cherche les parties du Wi-Fi et en rejoint une. */
import { type Annonce, Annuaire, Liaison, Veille, salonsDuReseau } from '@piascwal/lan-kit';
import { type Resultat } from '../jeu/modes';
import { type Ecouteurs, ecouteursVides } from './ecouteurs';
import {
  type AnnoncePartie,
  APP,
  type Joueur,
  type MsgCtrl,
  decode,
  valideAnnoncePartie,
  valideCtrl,
} from './protocole';

export class Invite {
  private annuaire: Annuaire<AnnoncePartie> | null = null;
  private ips: string[] = [];
  private liaison: Liaison | null = null;
  private veille: Veille | null = null;
  readonly parties = new Map<string, Annonce<AnnoncePartie>>();
  surParties: () => void = () => {};
  ecoute: Ecouteurs = ecouteursVides();

  constructor(private moi: Joueur) {}

  /** Le joueur a pu changer de pseudo pendant la recherche. */
  presente(moi: Joueur): void {
    this.moi = moi;
  }

  async cherche(): Promise<void> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    this.ips = ipsPubliques;
    const annuaire = new Annuaire<AnnoncePartie>({ app: APP, salons, valideContenu: valideAnnoncePartie });
    this.annuaire = annuaire;
    annuaire.onAnnonce = (a) => {
      this.parties.set(a.id, a);
      this.surParties();
    };
    annuaire.onRetrait = (id) => {
      this.parties.delete(id);
      this.surParties();
    };
    await annuaire.ouvre();
    annuaire.ecouteAnnonces();
  }

  async rejoint(a: Annonce<AnnoncePartie>): Promise<void> {
    const annuaire = this.annuaire;
    if (!annuaire) throw new Error('reseau');
    const liaison = new Liaison(true, this.ips);
    this.liaison = liaison;
    const reponse = new Promise<string>((resoudre, rejeter) => {
      annuaire.onSignal = (de, _salon, s) => {
        if (de !== a.id) return;
        if (s.type === 'reponse') resoudre(s.sdp);
        if (s.type === 'refus') rejeter(new Error(s.raison));
      };
    });
    const offre = await liaison.creeOffre();
    await annuaire.signale(a.id, a.salon, { type: 'offre', sdp: offre, nom: this.moi.nom, spect: false });
    await liaison.accepteReponse(await reponse);
    await liaison.ouverte();
    annuaire.arreteAnnonces();
    this.branche(liaison);
    liaison.envoieCtrl({ t: 'bonjour', ...this.moi });
  }

  private branche(liaison: Liaison): void {
    const veille = new Veille(liaison, () => liaison.ferme());
    this.veille = veille;
    liaison.onCtrl = (brut) => {
      if (veille.recu(brut as { t: string })) return;
      const m = valideCtrl(brut);
      if (m) this.recoit(m);
    };
    liaison.onJeu = (b) => {
      veille.recuJeu();
      const i = decode(b);
      if (i) this.ecoute.instantane(i);
    };
    liaison.onFerme = () => {
      veille.arrete();
      this.ecoute.coupure();
    };
  }

  private recoit(m: MsgCtrl): void {
    if (m.t === 'salon') this.ecoute.salon(m.joueurs, m.vous, m.reglages);
    else if (m.t === 'depart') this.ecoute.depart(m);
    else if (m.t === 'classement') this.ecoute.classement(m.lignes);
  }

  envoieInstantane(b: ArrayBuffer): void {
    this.liaison?.envoieJeu(b);
  }

  arrive(course: number, resultat: Resultat): void {
    this.liaison?.envoieCtrl({ t: 'arrivee', course, resultat });
  }

  choisitPerso(perso: string): void {
    this.moi.perso = perso;
    this.liaison?.envoieCtrl({ t: 'perso', perso });
  }

  latence(): number | null {
    return this.veille?.latenceMs ?? null;
  }

  ferme(): void {
    this.liaison?.ferme();
    this.annuaire?.ferme();
  }
}
