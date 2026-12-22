/* Écran de chargement des vidéos et du replay en 3D : MAT pousse sur sa planche, les quais défilent. Il apparaît dès
   l'appui. Ses mouvements sont de simples déplacements de calques, confiés au navigateur : ils continuent même quand
   la préparation de la 3D occupe tout le processeur. Il reste un minimum de temps, pour ne jamais clignoter ; à la
   fin, MAT file hors de l'écran et l'image apparaît en fondu. */
import { type Anim, type Ressources } from '../moteur/banque';
import { DENSITE } from '../rendu/pixels';
import { dessineImageAnim } from '../rendu/sprite';
import { el } from './dom';

/** durée minimale à l'écran (ms) */
const MINIMUM = 900;
/** durée du départ, la même que dans la feuille de style (ms) */
const DEPART = 420;
/** case d'une image de MAT, et hauteur de ses pieds (unités du jeu) */
const CASE = { l: 96, h: 84, pieds: 80 };
/** part du petit côté de l'écran prise par une case */
const PART_ECRAN = 0.44;
/** un carreau de route : longueur (unités), et temps pour le parcourir (ms) */
const CARREAU = 64;
const TEMPS_CARREAU = 420;
/** les entrepôts du port défilent derrière, plus lentement (ms par largeur d'image) */
const TEMPS_PORT = 9000;
/** travail d'affilée permis avant de laisser respirer l'écran (ms) */
const TRANCHE = 10;

const boucle = (duration: number) => ({ duration, iterations: Infinity });

/** Les images de l'animation côte à côte ; on n'en voit qu'une, la bande saute d'une case à l'autre. */
function bandeDe(a: Anim, echelle: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CASE.l * DENSITE * a.frames;
  c.height = CASE.h * DENSITE;
  c.style.height = `${CASE.h * echelle}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(DENSITE, DENSITE);
  for (let i = 0; i < a.frames; i++)
    dessineImageAnim(ctx, a, i, { x: (i + 0.5) * CASE.l, y: CASE.pieds, angle: 0, sens: 1 });
  // des paliers écrits un par un : contrairement à `steps()`, tous les navigateurs les jouent sans le processeur
  const paliers = Array.from({ length: a.frames }, (_, i) => {
    const transform = `translateX(${-i * CASE.l * echelle}px)`;
    return [
      { transform, offset: i / a.frames },
      { transform, offset: (i + 1) / a.frames },
    ];
  });
  c.animate(paliers.flat(), boucle((a.frames / a.fps) * 1000));
  return c;
}

function route(echelle: number): HTMLElement {
  const r = el('div', { class: 'route' });
  const l = CARREAU * echelle;
  r.style.setProperty('--carreau', `${l}px`);
  r.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-l}px)` }], boucle(TEMPS_CARREAU));
  return r;
}

/** Une couche du fond du port, répétée ; elle défile si `duree` est donnée. */
function couche(res: Ressources, id: string, echelle: number, duree = 0): HTMLElement | null {
  const image = res.props.get(id)?.images[0]?.source;
  if (!(image instanceof HTMLImageElement)) return null;
  const e = el('div', { class: `couche ${id}` });
  const l = (image.naturalWidth / DENSITE) * echelle;
  e.style.backgroundImage = `url("${image.src}")`;
  e.style.backgroundSize = `${l}px auto`;
  e.style.height = `${(image.naturalHeight / DENSITE) * echelle}px`;
  e.style.width = `calc(100% + ${l}px)`;
  if (duree) e.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-l}px)` }], boucle(duree));
  return e;
}

function mots(): HTMLElement {
  const points = [0, 1, 2].map((i) => {
    const p = el('i', {}, '.');
    const [avant, apres] = [(i + 1) / 5, 0.9];
    p.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: avant },
        { opacity: 1, offset: avant },
        { opacity: 1, offset: apres },
        { opacity: 0, offset: 1 },
      ],
      boucle(1100),
    );
    return p;
  });
  return el('div', { class: 'mots' }, 'Chargement', ...points);
}

export class Chargement {
  private readonly ecran: HTMLElement;
  private readonly debut = performance.now();
  private fini = false;

  constructor(res: Ressources) {
    const jeu = document.getElementById('jeu')!;
    const echelle = (Math.min(jeu.clientHeight, jeu.clientWidth) * PART_ECRAN) / CASE.h;
    const a = res.anims.get('p8_sk_pousse');
    const mat = el('div', { class: 'mat' }, a ? bandeDe(a, echelle) : null);
    mat.style.width = `${CASE.l * echelle}px`;
    this.ecran = el(
      'div',
      { id: 'chargement', role: 'status' },
      el(
        'div',
        { class: 'scene' },
        couche(res, 'port-ciel', echelle),
        couche(res, 'port-milieu', echelle, TEMPS_PORT),
        mat,
        route(echelle),
      ),
      mots(),
    );
    // sous les boutons (« Passer », « Retour »), au-dessus de l'image du jeu
    jeu.insertBefore(this.ecran, document.getElementById('couche'));
  }

  /** Vrai quand il est resté assez longtemps pour ne pas clignoter. */
  get assezVu(): boolean {
    return performance.now() - this.debut >= MINIMUM;
  }

  /** Attend qu'il soit vraiment à l'écran : le gros travail ne commence qu'après. */
  peint(): Promise<void> {
    return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }

  async attendsAssezVu(): Promise<void> {
    await new Promise((r) => setTimeout(r, Math.max(0, MINIMUM - (performance.now() - this.debut))));
  }

  /** S'en va, une seule fois : l'image est prête (ou l'on n'attend plus). */
  part(): void {
    if (this.fini) return;
    this.fini = true;
    this.ecran.classList.add('part');
    setTimeout(() => this.ecran.remove(), DEPART);
  }
}

/** Pause courte à glisser dans un long travail : elle ne s'arrête vraiment que si la tranche de temps est passée. */
export function respiration(): () => Promise<void> {
  let debut = performance.now();
  return async () => {
    if (performance.now() - debut < TRANCHE) return;
    await new Promise((r) => setTimeout(r));
    debut = performance.now();
  };
}
