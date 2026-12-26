/* Le jeu en solo autour d'une partie, dans ses deux modes. Histoire : on choisit son rider, puis les niveaux s'enchaînent avec
   leurs vidéos. Arcade : on choisit son personnage, on le prépare (planche, stats), puis un niveau et ses missions. */
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { type Son, bilan } from '../jeu/partie';
import { persoDe } from '../jeu/persos';
import { type Rang } from '../jeu/sequences';
import { niveauAJouer } from '../jeu/suite';
import { type Visuels } from '../rendu/scene';
import { type ChapitreAJouer, chapitreDeFin, chapitreDuNiveau } from './chapitres';
import { type ActionsBoutique, ouvreBoutique } from './boutique';
import { menuChoixNiveau } from './choix-niveau';
import { ouvreChoixPerso, ouvreChoixRider } from './choix-rider';
import { optionsArcade, optionsHistoire, persoEquipe } from './options-partie';
import { type Preferences } from './preferences';
import { menuProgres } from './progres';
import {
  type Progression,
  type Resultats,
  type Sauvegarde,
  articlesDe,
  decouvre,
  debloqueTout,
  enregistreSauvegarde,
  noteMissions,
  noteResultat,
  nouveautes,
  ouverts,
  progressionDe,
} from './sauvegarde';
import { type OptionsSession, type Session } from './session';
import { vignetteNiveau } from './vignette-niveau';

interface ResultatSolo {
  record: boolean;
  /** points de stats trouvés pendant la partie */
  points: number;
  rang: Rang;
  /** le lieu que cette partie vient d'ouvrir */
  lieu: string | null;
}

/** place des riders au choix du niveau : au-dessus du bouton Jouer, et à gauche (ou au-dessus) des défis en arcade */
const CADRAGE = {
  histoire: { x: 0, y: 0.07 },
  arcade: { x: 0.27, y: 0.07, debout: { x: 0, y: 0.52 } },
};

/** Ce que l'application fait pour le jeu en solo. */
export interface SceneSolo {
  prefs: Preferences;
  sauvegarde: Sauvegarde;
  visuels: Visuels;
  montre: (ecran: HTMLElement) => void;
  son: (s: Son) => void;
  /** on est dans les menus : ni commandes tactiles, ni musique */
  auMenu: () => void;
  /** le niveau choisi, montré derrière le menu avec ses riders */
  vitrine: (niveau: Niveau, options: OptionsSession) => void;
  film: (c: ChapitreAJouer, fin: () => void) => void;
  joue: (niveau: Niveau, options: OptionsSession) => void;
  titre: () => void;
}

export class JeuSolo {
  private mode: 'histoire' | 'arcade' = 'histoire';
  private numero = 1;
  private resultat: ResultatSolo | null = null;
  /** skate coins de la partie en cours déjà comptés dans le total */
  private encaisses = 0;

  constructor(private readonly s: SceneSolo) {}

  /** La progression du personnage choisi en arcade. */
  private get perso(): Progression {
    return progressionDe(this.s.sauvegarde, this.s.prefs.arcade);
  }

  private get resultats(): Resultats {
    return this.mode === 'arcade' ? this.perso : this.s.sauvegarde.histoire;
  }

  histoire(): void {
    this.mode = 'histoire';
    const { prefs, visuels, montre, son, titre } = this.s;
    ouvreChoixRider(prefs, visuels.res, { montre, son, suite: () => this.niveaux(null), retour: titre });
  }

  arcade(): void {
    this.mode = 'arcade';
    const { prefs, sauvegarde, visuels, montre, son, titre } = this.s;
    ouvreChoixPerso(prefs, sauvegarde, visuels.res, {
      montre,
      son,
      suite: () => this.avantDeJouer(),
      retour: titre,
    });
  }

  /** Arcade : la boutique, où l'on choisit sa planche, puis ses stats ou Jouer. */
  private avantDeJouer(): void {
    this.boutique(() => this.arcade(), {
      suite: {
        libres: this.perso.libres,
        stats: () => this.stats(0, () => this.avantDeJouer()),
      },
      roule: { texte: 'Rouler avec', action: () => this.niveaux(null) },
    });
  }

  /** La boutique, pour le personnage que l'on joue. `session` : la partie en pause, où la planche change tout de suite ;
      `roule` : où l'on va une planche choisie (sinon, là d'où l'on vient). */
  boutique(
    retour: () => void,
    plus: Partial<Pick<ActionsBoutique, 'suite' | 'roule'>> & { session?: Session } = {},
  ): void {
    const { prefs, sauvegarde, visuels, montre, son } = this.s;
    const id = this.mode === 'arcade' ? prefs.arcade : prefs.rider;
    const p = progressionDe(sauvegarde, id);
    const change = (planche: string) => {
      p.planche = planche;
      enregistreSauvegarde(sauvegarde);
      plus.session?.changePlanche(persoEquipe(sauvegarde, id).planche);
    };
    const rayon = {
      perso: persoDe(id),
      articles: articlesDe(sauvegarde, id),
      caisse: sauvegarde.boutique,
      choisie: persoEquipe(sauvegarde, id).planche.id,
      indices: this.mode === 'arcade',
    };
    ouvreBoutique(rayon, visuels.res, {
      montre,
      change,
      son,
      retour,
      vue: () => enregistreSauvegarde(sauvegarde),
      roule: plus.roule ?? { texte: 'Rouler avec', action: retour },
      ...(plus.suite ? { suite: plus.suite } : {}),
    });
  }

  /** Planches débloquées à dévoiler à la boutique, pour le personnage que l'on joue. */
  get nouveautes(): number {
    const { prefs, sauvegarde } = this.s;
    return nouveautes(sauvegarde, this.mode === 'arcade' ? prefs.arcade : prefs.rider);
  }

  private stats(gagnes: number, suite: () => void): void {
    const { prefs, sauvegarde, visuels, montre, son } = this.s;
    const enregistre = () => enregistreSauvegarde(sauvegarde);
    montre(
      menuProgres(this.perso, persoDe(prefs.arcade), visuels.res, {
        gagnes,
        enregistre,
        son,
        continuer: suite,
      }),
    );
  }

  /** Choix du niveau (sans départ : le lieu qui vient de s'ouvrir, ou le premier pas encore fini). */
  niveaux(depart: number | null = this.numero): void {
    const { prefs, sauvegarde, visuels, son, montre, auMenu, vitrine } = this.s;
    auMenu();
    const lieux = ouverts(sauvegarde);
    const nouveaux = decouvre(sauvegarde);
    const n = depart ?? [...nouveaux].at(-1) ?? niveauAJouer(this.resultats.rangs, NIVEAUX.length, lieux);
    const arcade = this.mode === 'arcade';
    const missions = arcade ? this.perso.acquis : null;
    // en arcade, le rider laisse la place aux défis ; dans l'histoire, celui qui filme est là aussi
    const riders: OptionsSession = arcade
      ? { perso: persoEquipe(sauvegarde, prefs.arcade), cadrage: CADRAGE.arcade }
      : { ...optionsHistoire(sauvegarde, prefs), cadrage: CADRAGE.histoire };
    montre(
      menuChoixNiveau(
        { resultats: this.resultats, missions, ouverts: lieux, nouveaux, depart: n },
        {
          montre: (niveau) => vitrine(niveau, riders),
          son,
          jouer: (numero) => this.commence(numero),
          histoire: arcade ? () => this.histoire() : null,
          vignette: (niveau) => vignetteNiveau(visuels, niveau),
          boutique: !arcade ? () => this.boutique(() => this.niveaux(n)) : null,
          retour: () => (arcade ? this.avantDeJouer() : this.histoire()),
        },
      ),
    );
  }

  /** Dans l'histoire, la vidéo passe avant le niveau. */
  private commence(n: number): void {
    const { prefs, sauvegarde, film } = this.s;
    if (this.mode === 'arcade' || !prefs.histoire) return this.lance(n);
    const rang = sauvegarde.histoire.rangs[n - 1] ?? null;
    film(chapitreDuNiveau(NIVEAUX[n - 1]!(), rang, prefs.troisD), () => this.lance(n));
  }

  private lance(n: number): void {
    const { prefs, sauvegarde, joue } = this.s;
    this.numero = n;
    this.encaisses = 0;
    this.resultat = null;
    const options =
      this.mode === 'arcade' ? optionsArcade(sauvegarde, n, prefs) : optionsHistoire(sauvegarde, prefs);
    joue(NIVEAUX[n - 1]!(), options);
  }

  rejoue(): void {
    this.lance(this.numero);
  }

  /** Pendant la partie : une mission réussie ou un point trouvé est gardé tout de suite. */
  suit(s: Session): void {
    const { missions, niveau } = s.partie;
    if (!missions?.aEnregistrer) return;
    noteMissions(this.perso, niveau.numero, missions);
    debloqueTout(this.s.sauvegarde);
    enregistreSauvegarde(this.s.sauvegarde);
  }

  /** Les skate coins ramassés depuis la dernière fois s'ajoutent au total : à la pause (ils débloquent tout de suite, et rien
      n'est perdu si l'on quitte) et à la fin. Le total ne baisse jamais : ceux qu'un choc fait perdre après coup restent. */
  encaisse(s: Session): void {
    const { sauvegarde } = this.s;
    sauvegarde.boutique.ramasses += Math.max(0, s.partie.jetons - this.encaisses);
    this.encaisses = Math.max(this.encaisses, s.partie.jetons);
    debloqueTout(sauvegarde);
    enregistreSauvegarde(sauvegarde);
  }

  /** Fin de la partie : record et rang enregistrés. Renvoie vrai pour un nouveau record. */
  termine(s: Session): boolean {
    const { niveau, missions } = s.partie;
    this.encaisse(s);
    const avant = ouverts(this.s.sauvegarde);
    const record = noteResultat(this.resultats, niveau.numero, bilan(s.partie).total, s.rang);
    debloqueTout(this.s.sauvegarde);
    enregistreSauvegarde(this.s.sauvegarde);
    const ouvert = [...ouverts(this.s.sauvegarde)].find((n) => !avant.has(n));
    const lieu = ouvert ? NIVEAUX[ouvert - 1]!().nom : null;
    this.resultat = { record, points: missions?.statsTrouvees.length ?? 0, rang: s.rang, lieu };
    return record;
  }

  get record(): boolean {
    return this.resultat?.record ?? false;
  }

  /** Le lieu que la partie vient d'ouvrir. */
  get lieuOuvert(): string | null {
    return this.resultat?.lieu ?? null;
  }

  /** « Suivant » au bilan. Histoire : le lieu suivant et sa vidéo, ou le film final. Arcade : les points à dépenser, puis
      le choix du niveau. */
  suite(): void {
    const dernier = this.numero >= NIVEAUX.length;
    if (this.mode === 'histoire') return dernier ? this.fin() : this.commence(this.numero + 1);
    const suivant = this.numero + 1;
    const apres = () => this.niveaux(ouverts(this.s.sauvegarde).has(suivant) ? suivant : this.numero);
    const points = this.resultat?.points ?? 0;
    if (points || this.perso.libres) this.stats(points, apres);
    else apres();
  }

  private fin(): void {
    const { prefs, film, titre } = this.s;
    if (!prefs.histoire) return titre();
    film(chapitreDeFin(this.resultat?.rang ?? null, prefs.troisD), titre);
  }
}
