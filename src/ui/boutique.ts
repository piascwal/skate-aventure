/* L'écran de la boutique de skates. Au mur, on touche une planche : elle vient devant nous, on la fait tourner du doigt, et
   son étiquette permet de l'acheter ou de rouler avec. Ouverte avant de jouer en arcade, et partout depuis la pause, le
   bilan et le choix du niveau. */
import { type Article, type Caisse, achete } from '../jeu/boutique';
import { type Son } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { type Ressources } from '../moteur/banque';
import { DessinBoutique, type EnMain, type EtatBoutique } from '../rendu/boutique';
import { type PlanBoutique, type Rect, planBoutique } from '../rendu/boutique-plan';
import { bouton, el } from './dom';
import { PriseEnMain } from './prise-en-main';
import './boutique.css';

export interface ActionsBoutique {
  montre: (ecran: HTMLElement) => void;
  /** une planche achetée ou choisie : à garder */
  change: (planche: string) => void;
  son: (s: Son) => void;
  retour: () => void;
  /** arcade, avant de jouer */
  suite?: { libres: number; stats: () => void; jouer: () => void };
}

export interface Rayon {
  perso: Perso;
  articles: Article[];
  caisse: Caisse;
  /** planche sous les pieds du personnage */
  choisie: string;
  /** en arcade, les planches se cachent aussi dans les niveaux : dire où */
  indices: boolean;
}

/** durée de l'éclat d'un achat (s) */
const DUREE_ECLAT = 0.9;
/** pas de temps le plus long (onglet revenu au premier plan) */
const PAS_MAX = 0.05;

export function ouvreBoutique(r: Rayon, res: Ressources, a: ActionsBoutique): void {
  const ecran = new EcranBoutique(r, res, a);
  a.montre(ecran.racine);
  ecran.lance();
}

class EcranBoutique {
  readonly racine = el('div', { class: 'ecran-menu boutique' });
  private readonly toile = document.createElement('canvas');
  private readonly mur = el('div', { class: 'mur' });
  private readonly bas: HTMLElement;
  private plan!: PlanBoutique;
  private dessin!: DessinBoutique;
  private prise: PriseEnMain | null = null;
  private fiche: HTMLElement | null = null;
  private eclat = 0;
  private temps = 0;

  constructor(
    private readonly r: Rayon,
    private readonly res: Ressources,
    private readonly a: ActionsBoutique,
  ) {
    this.bas = this.barre();
    this.racine.append(this.toile, this.mur, this.bas);
  }

  /** Dessine tant que l'écran est affiché. */
  lance(): void {
    this.mesure();
    const taille = new ResizeObserver(() => this.mesure());
    taille.observe(this.racine);
    let avant = performance.now();
    const image = (t: number) => {
      if (!this.racine.isConnected) return taille.disconnect();
      // la première image peut dater d'avant l'ouverture
      this.avance(Math.max(0, Math.min(PAS_MAX, (t - avant) / 1000)));
      avant = t;
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  }

  private mesure(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { clientWidth, clientHeight } = this.racine;
    if (!clientWidth || !clientHeight) return;
    this.plan = planBoutique(clientWidth * dpr, clientHeight * dpr, this.r.articles.length);
    const { largeur, hauteur, taille, debout } = this.plan;
    this.toile.width = largeur;
    this.toile.height = hauteur;
    this.toile.style.width = `${(largeur * taille) / dpr}px`;
    this.toile.style.height = `${(hauteur * taille) / dpr}px`;
    this.racine.classList.toggle('debout', debout);
    this.dessin = new DessinBoutique(this.plan, this.res, this.r.perso);
    this.prise?.deplace(this.plan.places[this.r.articles.indexOf(this.prise.main.article)]!);
    this.placeBoutons(taille / dpr);
    this.dessine();
  }

  /** Un bouton invisible sur chaque planche : le dessin est dans la toile. */
  private placeBoutons(k: number): void {
    const boutons = this.r.articles.map((article, i) => {
      const p = this.plan.places[i]!;
      const b = el('button', { class: 'place', type: 'button', 'aria-label': decrit(article) });
      Object.assign(b.style, {
        left: `${p.x * k}px`,
        top: `${p.y * k}px`,
        width: `${p.l * k}px`,
        height: `${p.h * k}px`,
      });
      b.addEventListener('click', () => this.decroche(article, p));
      return b;
    });
    this.mur.replaceChildren(...boutons);
  }

  private barre(): HTMLElement {
    const { suite, retour } = this.a;
    return el(
      'div',
      { class: 'barre' },
      bouton('Retour', retour),
      suite !== undefined && bouton(suite.libres ? `Stats +${suite.libres}` : 'Stats', suite.stats),
      suite !== undefined && bouton('Jouer', suite.jouer, 'bouton principal'),
    );
  }

  private decroche(article: Article, place: Rect): void {
    this.a.son('ollie');
    this.prise = new PriseEnMain(article, place, this.toile);
    this.mur.hidden = this.bas.hidden = true;
    this.montreFiche();
  }

  private raccroche(): void {
    this.prise?.raccroche();
    this.fiche?.remove();
    this.fiche = null;
    this.mur.hidden = this.bas.hidden = false;
  }

  /** L'étiquette de la planche prise en main, avec ce qu'on peut en faire. */
  private montreFiche(): void {
    const article = this.prise!.main.article;
    const { planche, prix, aToi, lieu } = article;
    const { caisse, choisie, indices } = this.r;
    const manque = prix - caisse.coins;
    const etat = aToi
      ? planche.id === choisie
        ? `${this.r.perso.nom} roule avec`
        : 'Elle est à toi'
      : `${prix} skate coins`;
    const action = aToi
      ? planche.id !== choisie && bouton('Rouler avec', () => this.choisit(article), 'bouton principal')
      : manque <= 0
        ? bouton('Acheter', () => this.achete(article), 'bouton principal')
        : el('div', { class: 'manque' }, `Il t'en manque ${manque}`);
    const fiche = el(
      'div',
      { class: 'fiche-planche' },
      el('h2', { class: 'nom-planche' }, planche.nom),
      el('div', { class: 'etat' }, etat),
      action,
      indices &&
        lieu !== null &&
        el(
          'div',
          { class: 'indice' },
          el('span', {}, 'Gratuite si tu la trouves'),
          el('span', {}, `Cachée : ${lieu}`),
        ),
      bouton('Au mur', () => this.raccroche()),
    );
    this.fiche?.remove();
    this.fiche = fiche;
    this.racine.append(fiche);
  }

  private achete(article: Article): void {
    if (!achete(this.r.caisse, article)) return;
    this.eclat = 1;
    this.prise?.lance();
    this.a.son('mission');
    this.roule(article);
  }

  private choisit(article: Article): void {
    this.prise?.lance();
    this.a.son('tag');
    this.roule(article);
  }

  private roule(article: Article): void {
    this.r.choisie = article.planche.id;
    this.a.change(article.planche.id);
    this.montreFiche();
    const i = this.r.articles.indexOf(article);
    this.mur.children[i]?.setAttribute('aria-label', decrit(article));
  }

  private avance(dt: number): void {
    this.temps += dt;
    this.eclat = Math.max(0, this.eclat - dt / DUREE_ECLAT);
    if (this.prise && !this.prise.maj(dt)) this.prise = null;
    this.dessine();
  }

  private dessine(): void {
    const ctx = this.toile.getContext('2d');
    if (!ctx) return;
    const enMain: EnMain | null = this.prise?.main ?? null;
    const { articles, choisie, caisse } = this.r;
    const etat: EtatBoutique = {
      articles,
      choisie,
      coins: caisse.coins,
      enMain,
      eclat: this.eclat,
      temps: this.temps,
    };
    this.dessin.dessine(ctx, etat);
  }
}

const decrit = (a: Article): string =>
  `Planche ${a.planche.nom}, ${a.aToi ? 'à toi' : `${a.prix} skate coins`}`;
