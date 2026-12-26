/* L'écran de la boutique de skates. Le mur défile du doigt, par pages ; on touche une planche, elle vient devant nous et on la
   fait tourner. « Rouler avec » la choisit et lance la suite ; une planche qu'on vient de débloquer se dévoile. Ouverte avant de
   jouer en arcade, et partout depuis la pause, le bilan et le choix du niveau. */
import { type Article, type Caisse, devoile, prochainSeuil } from '../jeu/boutique';
import { type Son } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { type Ressources } from '../moteur/banque';
import { DessinBoutique } from '../rendu/boutique';
import { PAR_PAGE, type PlanBoutique, pagesPour, placeDe, planBoutique } from '../rendu/boutique-plan';
import { bouton, el } from './dom';
import { fichePlanche } from './fiche-planche';
import { PriseEnMain } from './prise-en-main';
import './boutique.css';

export interface ActionsBoutique {
  montre: (ecran: HTMLElement) => void;
  /** une planche choisie : à garder */
  change: (planche: string) => void;
  /** une planche dévoilée : à garder aussi */
  vue: () => void;
  son: (s: Son) => void;
  retour: () => void;
  /** le bouton d'une planche à nous : ce qu'il dit, et où l'on va ensuite */
  roule: { texte: string; action: () => void };
  /** arcade, avant de jouer */
  suite?: { libres: number; stats: () => void };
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

/** durée de l'éclat d'une découverte, et du suspense juste avant (s) */
const DUREE_ECLAT = 0.9;
const SUSPENSE = 1.1;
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
  private readonly fleches: [HTMLButtonElement, HTMLButtonElement];
  private readonly bas: HTMLElement;
  private plan!: PlanBoutique;
  private dessin!: DessinBoutique;
  private prise: PriseEnMain | null = null;
  private fiche: HTMLElement | null = null;
  /** temps avant que la planche prise en main se dévoile (null : rien à dévoiler) */
  private suspense: number | null = null;
  private eclat = 0;
  private temps = 0;
  private defile = 0;
  private sens: -1 | 0 | 1 = 0;

  constructor(
    private readonly r: Rayon,
    private readonly res: Ressources,
    private readonly a: ActionsBoutique,
  ) {
    this.bas = this.barre();
    this.fleches = [this.fleche('←', -1), this.fleche('→', 1)];
    this.racine.append(this.toile, this.mur, ...this.fleches, this.bas);
  }

  /** Dessine tant que l'écran est affiché. */
  lance(): void {
    this.mesure();
    this.mur.scrollLeft = this.pageDeDepart() * this.mur.clientWidth;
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

  /** On arrive devant la planche à dévoiler, sinon devant celle qu'on a sous les pieds. */
  private pageDeDepart(): number {
    const { articles, choisie } = this.r;
    const nouvelle = articles.findIndex((a) => a.nouvelle);
    const i = nouvelle >= 0 ? nouvelle : articles.findIndex((a) => a.planche.id === choisie);
    return Math.floor(Math.max(0, i) / PAR_PAGE);
  }

  private mesure(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { clientWidth, clientHeight } = this.racine;
    if (!clientWidth || !clientHeight) return;
    // la page affichée reste la même quand l'écran tourne
    const page = this.plan ? Math.round(this.defile / this.plan.largeur) : 0;
    this.plan = planBoutique(clientWidth * dpr, clientHeight * dpr);
    const { largeur, hauteur, taille, debout } = this.plan;
    this.toile.width = largeur;
    this.toile.height = hauteur;
    this.toile.style.width = `${(largeur * taille) / dpr}px`;
    this.toile.style.height = `${(hauteur * taille) / dpr}px`;
    this.racine.classList.toggle('debout', debout);
    this.dessin = new DessinBoutique(this.plan, this.res, this.r.perso);
    this.placeBoutons(taille / dpr);
    this.mur.scrollLeft = page * this.mur.clientWidth;
    this.litDefilement(0);
    if (this.prise) this.prise.deplace(this.placeAffichee(this.prise.main.article));
    this.dessine();
  }

  private placeAffichee(a: Article) {
    return placeDe(this.plan, this.r.articles.indexOf(a), this.defile);
  }

  /** Le mur est une vraie zone qui défile, invisible, avec un bouton sur chaque planche : le dessin est dans la toile. */
  private placeBoutons(k: number): void {
    const boutons = this.r.articles.map((article, i) => {
      const p = this.plan.places[i % PAR_PAGE]!;
      const b = el('button', { class: 'place', type: 'button', 'aria-label': decrit(article) });
      Object.assign(b.style, {
        left: `${p.x * k}px`,
        top: `${p.y * k}px`,
        width: `${p.l * k}px`,
        height: `${p.h * k}px`,
      });
      b.addEventListener('click', () => this.decroche(article));
      return b;
    });
    const pages = Array.from({ length: pagesPour(boutons.length) }, (_, i) =>
      el('div', { class: 'page' }, ...boutons.slice(i * PAR_PAGE, (i + 1) * PAR_PAGE)),
    );
    this.mur.replaceChildren(...pages);
    const { places, etagere, debout } = this.plan;
    const y = debout ? etagere + 30 : places[0]!.y + places[0]!.h / 2;
    for (const f of this.fleches) f.style.top = `${y * k}px`;
  }

  private fleche(texte: string, vers: -1 | 1): HTMLButtonElement {
    const nom = vers < 0 ? 'Planches précédentes' : 'Planches suivantes';
    const va = () => this.mur.scrollBy({ left: vers * this.mur.clientWidth, behavior: 'smooth' });
    const b = bouton(texte, va, `bouton fleche ${vers < 0 ? 'gauche' : 'droite'}`);
    b.setAttribute('aria-label', nom);
    return b;
  }

  /** Où en est le mur : le dessin le suit, le personnage roule avec, et les flèches disparaissent au bout. */
  private litDefilement(dt: number): void {
    const { clientWidth, scrollLeft } = this.mur;
    if (!clientWidth) return;
    const defile = Math.round((scrollLeft / clientWidth) * this.plan.largeur);
    const ecart = defile - this.defile;
    if (dt > 0) this.sens = ecart > 0 ? 1 : ecart < 0 ? -1 : 0;
    this.defile = defile;
    const page = defile / this.plan.largeur;
    const ferme = this.prise !== null;
    this.fleches[0].hidden = ferme || page < 0.5;
    this.fleches[1].hidden = ferme || page > pagesPour(this.r.articles.length) - 1.5;
  }

  private barre(): HTMLElement {
    const { suite, retour, roule } = this.a;
    return el(
      'div',
      { class: 'barre' },
      bouton('Retour', retour),
      suite !== undefined && bouton(suite.libres ? `Stats +${suite.libres}` : 'Stats', suite.stats),
      suite !== undefined && bouton('Jouer', roule.action, 'bouton principal'),
    );
  }

  private decroche(article: Article): void {
    if (this.prise) return;
    this.a.son('ollie');
    this.prise = new PriseEnMain(article, this.placeAffichee(article), this.toile);
    this.mur.classList.add('ferme');
    this.bas.hidden = true;
    if (!article.nouvelle) return this.montreFiche();
    this.suspense = SUSPENSE;
    this.prise.lance();
  }

  private raccroche(): void {
    this.prise?.raccroche();
    this.fiche?.remove();
    this.fiche = null;
    this.mur.classList.remove('ferme');
    this.bas.hidden = false;
  }

  private montreFiche(): void {
    const article = this.prise!.main.article;
    const { caisse, choisie, indices, perso } = this.r;
    const contexte = {
      rider: article.planche.id === choisie ? perso.nom : null,
      ramasses: caisse.ramasses,
      indices,
      roule: this.a.roule.texte,
    };
    this.fiche = fichePlanche(
      article,
      contexte,
      () => this.roule(article),
      () => this.raccroche(),
    );
    this.racine.append(this.fiche);
  }

  /** L'ombre tombe : le dessin apparaît dans un éclat, et la planche est prête à rouler. */
  private devoile(): void {
    const { main } = this.prise!;
    this.suspense = null;
    main.ombre = false;
    devoile(this.r.caisse, main.article);
    this.a.vue();
    this.eclat = 1;
    this.prise!.lance();
    this.a.son('mission');
    const i = this.r.articles.indexOf(main.article);
    this.mur.querySelectorAll('.place')[i]?.setAttribute('aria-label', decrit(main.article));
    this.montreFiche();
  }

  private roule(article: Article): void {
    this.a.son('tag');
    this.r.choisie = article.planche.id;
    this.a.change(article.planche.id);
    this.a.roule.action();
  }

  private avance(dt: number): void {
    this.temps += dt;
    this.eclat = Math.max(0, this.eclat - dt / DUREE_ECLAT);
    if (this.suspense !== null && (this.suspense -= dt) <= 0) this.devoile();
    if (this.prise && !this.prise.maj(dt)) this.prise = null;
    this.litDefilement(dt);
    this.dessine();
  }

  private dessine(): void {
    const ctx = this.toile.getContext('2d');
    if (!ctx) return;
    const { articles, choisie, caisse } = this.r;
    this.dessin.dessine(ctx, {
      articles,
      choisie,
      coins: caisse.ramasses,
      prochain: prochainSeuil(articles),
      enMain: this.prise?.main ?? null,
      eclat: this.eclat,
      temps: this.temps,
      defile: this.defile,
      sens: this.sens,
    });
  }
}

function decrit(a: Article): string {
  if (a.nouvelle) return 'Nouvelle planche à découvrir';
  if (a.aToi) return `Planche ${a.planche.nom}, à toi`;
  return a.seuil === null
    ? `Planche à gagner : premier, ${a.contest}`
    : `Planche à découvrir à ${a.seuil} skate coins`;
}
