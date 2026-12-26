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
import { menuChoixNiveau } from './choix-niveau';
import { ouvreChoixPerso, ouvreChoixRider } from './choix-rider';
import { ouvreFichePerso } from './fiche-perso';
import { optionsArcade, optionsHistoire } from './options-partie';
import { type Preferences } from './preferences';
import { menuProgres } from './progres';
import {
  type Progression,
  type Resultats,
  type Sauvegarde,
  enregistreSauvegarde,
  noteMissions,
  noteResultat,
  progressionDe,
} from './sauvegarde';
import { type OptionsSession, type Session } from './session';
import { vignetteNiveau } from './vignette-niveau';

interface ResultatSolo {
  record: boolean;
  /** points de stats trouvés pendant la partie */
  points: number;
  rang: Rang;
}

/** Ce que l'application fait pour le jeu en solo. */
export interface SceneSolo {
  prefs: Preferences;
  sauvegarde: Sauvegarde;
  visuels: Visuels;
  montre: (ecran: HTMLElement) => void;
  son: (s: Son) => void;
  /** on est dans les menus : ni commandes tactiles, ni musique */
  auMenu: () => void;
  /** le niveau choisi, montré derrière le menu */
  vitrine: (niveau: Niveau) => void;
  film: (c: ChapitreAJouer, fin: () => void) => void;
  joue: (niveau: Niveau, options: OptionsSession) => void;
  titre: () => void;
}

export class JeuSolo {
  private mode: 'histoire' | 'arcade' = 'histoire';
  private numero = 1;
  private resultat: ResultatSolo | null = null;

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
      suite: () => this.fiche(),
      retour: titre,
    });
  }

  /** Arcade : le personnage choisi, sa planche et ses stats, avant de jouer. */
  private fiche(): void {
    const { prefs, sauvegarde, visuels, montre } = this.s;
    ouvreFichePerso(persoDe(prefs.arcade), this.perso, visuels.res, {
      montre,
      enregistre: () => enregistreSauvegarde(sauvegarde),
      stats: () => this.stats(0, () => this.fiche()),
      jouer: () => this.niveaux(null),
      retour: () => this.arcade(),
    });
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

  /** Choix du niveau (sans départ : le premier pas encore fini). */
  niveaux(depart: number | null = this.numero): void {
    const { visuels, montre, auMenu, vitrine } = this.s;
    auMenu();
    const n = depart ?? niveauAJouer(this.resultats.rangs, NIVEAUX.length);
    const missions = this.mode === 'arcade' ? this.perso.acquis : null;
    montre(
      menuChoixNiveau(this.resultats, missions, n, {
        montre: vitrine,
        jouer: (numero) => this.commence(numero),
        vignette: (niveau) => vignetteNiveau(visuels, niveau),
        retour: () => (this.mode === 'arcade' ? this.fiche() : this.histoire()),
      }),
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
    const { prefs, joue } = this.s;
    this.numero = n;
    this.resultat = null;
    const options = this.mode === 'arcade' ? optionsArcade(this.perso, n, prefs) : optionsHistoire(prefs);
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
    enregistreSauvegarde(this.s.sauvegarde);
  }

  /** Fin de la partie : record et rang enregistrés. Renvoie vrai pour un nouveau record. */
  termine(s: Session): boolean {
    const { niveau, missions } = s.partie;
    const record = noteResultat(this.resultats, niveau.numero, bilan(s.partie).total, s.rang);
    enregistreSauvegarde(this.s.sauvegarde);
    this.resultat = { record, points: missions?.statsTrouvees.length ?? 0, rang: s.rang };
    return record;
  }

  get record(): boolean {
    return this.resultat?.record ?? false;
  }

  /** « Suivant » au bilan. Histoire : le lieu suivant et sa vidéo, ou le film final. Arcade : les points à dépenser, puis
      le choix du niveau. */
  suite(): void {
    const dernier = this.numero >= NIVEAUX.length;
    if (this.mode === 'histoire') return dernier ? this.fin() : this.commence(this.numero + 1);
    const apres = () => this.niveaux(dernier ? null : this.numero + 1);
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
