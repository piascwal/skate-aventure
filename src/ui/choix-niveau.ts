/* Le choix du niveau. Le lieu choisi prend tout l'écran, dessiné par le jeu, avec son nom en géant ; les autres sont en bas,
   sur une pellicule, et l'on passe de l'un à l'autre en les touchant ou en balayant. En arcade, un volet montre les défis du
   personnage ; dans l'histoire, il n'y en a pas : on voit seulement où l'on en est. Un lieu pas encore ouvert reste en ombre. */
import { milliers, missionsDe } from '../jeu/missions/liste';
import { type Acquis, acquisVide } from '../jeu/missions/types';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { type Son } from '../jeu/partie';
import { cartesDefis } from './defis';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { cadenas, verrou } from './lieu-verrouille';
import { type Progression, type Resultats } from './sauvegarde';
import './choix-niveau.css';

export interface ActionsChoix {
  /** un autre niveau est choisi : le montrer derrière le menu */
  montre: (niveau: Niveau) => void;
  jouer: (n: number) => void;
  vignette: (niveau: Niveau) => HTMLElement;
  son: (s: Son) => void;
  /** dans l'histoire ; en arcade, on vient d'en sortir */
  boutique: (() => void) | null;
  /** en arcade : aller ouvrir un lieu en histoire */
  histoire: (() => void) | null;
  retour: () => void;
}

export interface EtatLieux {
  resultats: Resultats;
  missions: Missions;
  /** lieux où l'on peut jouer */
  ouverts: ReadonlySet<number>;
  /** ceux qui viennent de s'ouvrir : leur cadenas saute */
  nouveaux: ReadonlySet<number>;
  /** lieu montré d'abord */
  depart: number;
}

/** Acquis du personnage par niveau ; null dans l'histoire, qui n'a pas de missions. */
type Missions = Progression['acquis'] | null;

/** noms trop longs pour une vignette */
const COURTS: Readonly<Record<string, string>> = { 'FISE DE MONTPELLIER': 'LE FISE' };
/** balayage : distance à parcourir (px) */
const BALAYAGE = 45;
/** le rideau couvre tout l'écran : le décor change derrière lui (ms, voir `rideau` dans la feuille de style) */
const RIDEAU_FERME = 190;
/** le cadenas d'un nouveau lieu saute (ms, voir `cadenas-saute` dans la feuille de style) */
const CADENAS_SAUTE = 900;

const acquisDe = (m: Progression['acquis'], n: Niveau): Acquis => m[n.numero] ?? acquisVide();

/** Où l'on en est : les défis réussis en arcade, le meilleur rang dans l'histoire. */
function compte(r: Resultats, m: Missions, n: Niveau): { texte: string; complet: boolean; dit: string } {
  if (!m) {
    const rang = r.rangs[n.numero];
    return { texte: rang ?? '', complet: rang === 'S', dit: rang ? `rang ${rang}` : 'à faire' };
  }
  const faites = acquisDe(m, n).missions.length;
  const total = missionsDe(n).length;
  return { texte: `${faites}/${total}`, complet: faites >= total, dit: `${faites} défis sur ${total}` };
}

/** Un lieu sur la pellicule : son image, son nom, et où l'on en est. */
function vue(e: EtatLieux, n: Niveau, image: HTMLElement): HTMLButtonElement {
  const ouvert = e.ouverts.has(n.numero);
  const nouveau = e.nouveaux.has(n.numero);
  const { texte, complet, dit } = ouvert
    ? compte(e.resultats, e.missions, n)
    : { texte: '', complet: false, dit: 'verrouillé' };
  const etat = nouveau ? ' nouveau' : ouvert ? '' : ' ferme';
  return el(
    'button',
    { class: `vue-lieu${etat}`, type: 'button', 'aria-label': `${n.nom}, ${dit}` },
    el('span', { class: 'cadre' }, image),
    etat ? cadenas() : null,
    texte ? el('span', { class: `compte${complet ? ' complet' : ''}` }, texte) : null,
    el('span', { class: 'nom' }, COURTS[n.nom] ?? n.nom),
  );
}

/** Le nom du lieu en lettres géantes, réglées sur son mot le plus long, et le record. */
function affiche(r: Resultats, n: Niveau): HTMLElement {
  const record = r.records[n.numero];
  const rang = r.rangs[n.numero];
  const nom = el('h2', { class: 'nom-lieu' }, n.nom);
  nom.style.setProperty('--lettres', String(Math.max(...n.nom.split(' ').map((mot) => mot.length))));
  return el(
    'div',
    { class: 'affiche' },
    nom,
    record !== undefined &&
      el('div', { class: 'record' }, `Record ${milliers(record)}`, rang ? el('b', {}, `Rang ${rang}`) : null),
  );
}

function volet(m: Progression['acquis'], n: Niveau): HTMLElement {
  const acquis = acquisDe(m, n);
  const total = missionsDe(n).length;
  const faites = acquis.missions.length;
  const crans = Array.from({ length: total }, (_, i) => el('i', i < faites ? { class: 'plein' } : {}));
  return el(
    'div',
    { class: 'contenu-defis' },
    el(
      'div',
      { class: `titre-defis${faites >= total ? ' complet' : ''}` },
      el('h3', {}, faites >= total ? 'Tout réussi' : `Défis ${faites}/${total}`),
      el('div', { class: 'crans-defis' }, ...crans),
    ),
    cartesDefis(n, acquis),
  );
}

/** Balayer la scène ou flèches du clavier : le lieu d'à côté (-1 ou 1). */
function ecouteCote(ecran: HTMLElement, pellicule: HTMLElement, va: (cote: number) => void): void {
  let debut: { x: number; y: number } | null = null;
  ecran.addEventListener('pointerdown', (e) => {
    debut = pellicule.contains(e.target as Node) ? null : { x: e.clientX, y: e.clientY };
  });
  ecran.addEventListener('pointerup', (e) => {
    if (!debut) return;
    const [dx, dy] = [e.clientX - debut.x, e.clientY - debut.y];
    debut = null;
    if (Math.abs(dx) > BALAYAGE && Math.abs(dx) > Math.abs(dy) * 1.5) va(dx < 0 ? 1 : -1);
  });
  ecran.addEventListener('keydown', (e) => {
    const cote = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!cote) return;
    e.preventDefault();
    va(cote);
  });
}

/** La vue choisie au milieu de la pellicule, quand celle-ci défile. */
function centre(pellicule: HTMLElement, vue: HTMLElement): void {
  pellicule.scrollLeft = vue.offsetLeft - (pellicule.clientWidth - vue.offsetWidth) / 2;
}

/** Ferme et rouvre le rideau, dans le sens où l'on va ; `ferme` change le décor derrière lui. */
function creeRideau(): { bande: HTMLElement; passe: (cote: number, ferme: () => void) => void } {
  const bande = el('div', { class: 'rideau' });
  let attente = 0;
  const passe = (cote: number, ferme: () => void) => {
    bande.className = 'rideau';
    void bande.offsetWidth; // relance l'animation, même en plein passage
    bande.classList.add(cote > 0 ? 'suivant' : 'precedent');
    clearTimeout(attente);
    // l'écran a pu se fermer entre-temps : ne pas remplacer la partie qui commence
    attente = window.setTimeout(() => bande.isConnected && ferme(), RIDEAU_FERME);
  };
  return { bande, passe };
}

/** Ce que montrent la scène et le volet pour un lieu fermé : quel lieu finir, et un bouton pour y aller. */
function verrouDe(
  niveaux: readonly Niveau[],
  n: Niveau,
  { ouverts }: EtatLieux,
  { histoire }: ActionsChoix,
  va: (i: number) => void,
): HTMLElement {
  // le lieu d'avant peut être fermé lui aussi : « Y aller » mène au dernier ouvert
  const etape = Math.max(...[...ouverts].filter((x) => x < n.numero)) - 1;
  return verrou(
    niveaux[n.numero - 2]!,
    histoire ? { texte: 'Histoire', va: histoire } : { texte: 'Y aller', va: () => va(etape) },
  );
}

/** Remplit la scène (nom, record, Jouer) et le volet des défis pour ce lieu. */
function remplit(
  { scene, defis }: { scene: HTMLElement; defis: HTMLElement | null },
  e: EtatLieux,
  n: Niveau,
  a: ActionsChoix,
  ferme: () => HTMLElement,
): void {
  const jouer = () => {
    a.son('parfait');
    a.jouer(n.numero);
  };
  const ouvert = e.ouverts.has(n.numero);
  scene.replaceChildren(affiche(e.resultats, n));
  if (ouvert) scene.append(bouton('Jouer', jouer, 'bouton principal'));
  else if (!defis) scene.append(ferme());
  if (e.missions)
    defis?.replaceChildren(el('div', { class: 'fond-defis' }), ouvert ? volet(e.missions, n) : ferme());
}

export function menuChoixNiveau(e: EtatLieux, a: ActionsChoix): HTMLElement {
  const niveaux = NIVEAUX.map((creer) => creer());
  const vues = niveaux.map((n) => vue(e, n, a.vignette(n)));
  const pellicule = el('nav', { class: 'pellicule', 'aria-label': 'Niveaux' }, ...vues);
  const scene = el('div', { class: 'scene-lieu' });
  const defis = e.missions && el('section', { class: 'volet-defis', 'aria-label': 'Défis' });
  const rideau = creeRideau();
  const ombre = el('div', { class: 'ombre-lieu' });
  const ecran = el('div', { class: `ecran-menu ecran-lieux${defis ? ' arcade' : ''}` });
  let rang = niveaux[e.depart - 1] ? e.depart - 1 : 0;

  const montre = (n: Niveau) => {
    ombre.classList.toggle('noire', !e.ouverts.has(n.numero));
    a.montre(n);
  };
  const pose = () => {
    const n = niveaux[rang]!;
    vues.forEach((v, i) => v.setAttribute('aria-current', String(i === rang)));
    vues[rang]!.focus({ preventScroll: true });
    centre(pellicule, vues[rang]!);
    remplit({ scene, defis }, e, n, a, () => verrouDe(niveaux, n, e, a, choisit));
  };
  const choisit = (i: number) => {
    const n = niveaux[i];
    if (i === rang || !n) return;
    rideau.passe(i - rang, () => montre(n));
    rang = i;
    a.son('tag');
    pose();
  };
  vues.forEach((v, i) => v.addEventListener('click', () => choisit(i)));
  ecouteCote(ecran, pellicule, (cote) => choisit(rang + cote));
  const retour = boutonIcone(urlIcone('retour'), 'Retour', a.retour);
  ecran.append(ombre, rideau.bande, scene, ...(defis ? [defis] : []), pellicule, retour);
  if (a.boutique) ecran.append(bouton('Boutique', a.boutique, 'bouton vers-boutique'));
  montre(niveaux[rang]!);
  pose();
  // la pellicule ne se mesure qu'une fois affichée
  requestAnimationFrame(pose);
  if (e.nouveaux.size) setTimeout(() => ecran.isConnected && a.son('mission'), CADENAS_SAUTE);
  return ecran;
}
