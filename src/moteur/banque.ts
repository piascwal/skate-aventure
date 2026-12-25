/* Ressources tirées de sprite-bank (copiées dans public/sprites par `npm run sprites`) : planches
   d'animation du personnage, objets de décor, passants, icônes. Les fiches donnent tailles et images. */
import { type Perso } from '../jeu/persos/types';
import { A_DEUX_CORPS } from '../jeu/tandem';
import { type ImageRognee, chargeImage, rogne } from './images';

const RACINE = `${import.meta.env.BASE_URL}sprites/`;

export interface FicheAnim {
  name: string;
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

interface FichePlanche {
  file: string;
  frameWidth: number;
  frameHeight: number;
  sol: number;
  hauteurDebout: number;
  animations: FicheAnim[];
}

/** Une animation prête à dessiner : sa planche, sa ligne et sa case. */
export interface Anim extends FicheAnim {
  image: HTMLImageElement;
  largeur: number;
  hauteur: number;
  sol: number;
  hauteurDebout: number;
  /** échelle propre à ce personnage (sinon, celle des planches de MAT) */
  echelle?: number;
  /** animation de rechange : la case de la planche à montrer pour chaque image, et si elle est tête en bas */
  cases?: readonly number[];
  renverse?: boolean;
  /** voir la fiche du personnage (`jeu/persos/types.ts`) */
  net?: boolean;
  crosse?: boolean;
}

export interface Prop {
  id: string;
  /** largeur relative (fiche) */
  largeur: number;
  images: ImageRognee[];
}

export interface Ressources {
  anims: Map<string, Anim>;
  /** animations des autres personnages (amis de l'histoire, autres skateurs jouables), par personnage */
  amis: Map<string, Map<string, Anim>>;
  props: Map<string, Prop>;
  pnjs: Map<string, { hauteur: number; images: ImageRognee[] }>;
  icones: Map<string, HTMLImageElement>;
  portrait: HTMLImageElement | null;
}

const json = async <T>(chemin: string): Promise<T> => {
  const r = await fetch(RACINE + chemin);
  if (!r.ok) throw new Error(`Fiche introuvable : ${chemin}`);
  return (await r.json()) as T;
};

/** Charge chaque élément à part : une image qui manque se voit à peine, elle ne doit pas empêcher de jouer. */
async function chacun<T>(elements: readonly T[], charge: (e: T) => Promise<void>): Promise<void> {
  await Promise.all(elements.map((e) => charge(e).catch((erreur: unknown) => console.warn(erreur))));
}

async function chargeAnims(perso: string, jouable?: Perso): Promise<Map<string, Anim>> {
  const anims = new Map<string, Anim>();
  const fiche = await json<{ sheets: Record<string, FichePlanche> }>(`animations/${perso}/animations.json`);
  await chacun(Object.entries(fiche.sheets), async ([planche, p]) => {
    const image = await chargeImage(`${RACINE}animations/${perso}/${p.file}`);
    for (const a of p.animations) {
      const echelle = jouable?.echelles[a.name] ?? jouable?.echelles[planche];
      anims.set(a.name, {
        ...a,
        image,
        largeur: p.frameWidth,
        hauteur: p.frameHeight,
        sol: p.sol,
        hauteurDebout: p.hauteurDebout,
        ...(echelle ? { echelle } : {}),
        net: jouable?.net ?? false,
        crosse: jouable?.crosse ?? false,
      });
    }
  });
  return anims;
}

async function chargeProps(): Promise<Map<string, Prop>> {
  const ids = await json<string[]>('props/index.json');
  const props = new Map<string, Prop>();
  await chacun(ids, async (id) => {
    const f = await json<{ width: number; files: string[] }>(`props/${id}/prop.json`);
    const images = await Promise.all(f.files.map((n) => chargeImage(`${RACINE}props/${id}/${n}`)));
    props.set(id, { id, largeur: f.width, images: images.map(rogne) });
  });
  return props;
}

async function chargePnjs(): Promise<Ressources['pnjs']> {
  const ids = await json<string[]>('npcs/index.json');
  const pnjs: Ressources['pnjs'] = new Map();
  await chacun(ids, async (id) => {
    const f = await json<{ height: number; variants: { image: string }[] }>(`npcs/${id}/npc.json`);
    const images = await Promise.all(f.variants.map((v) => chargeImage(`${RACINE}npcs/${id}/${v.image}`)));
    pnjs.set(id, { hauteur: f.height, images: images.map(rogne) });
  });
  return pnjs;
}

async function chargeIcones(): Promise<Map<string, HTMLImageElement>> {
  const ids = await json<string[]>('icones/index.json');
  const icones = new Map<string, HTMLImageElement>();
  await chacun(ids, async (id) => void icones.set(id, await chargeImage(`${RACINE}icones/${id}.png`)));
  return icones;
}

async function chargePortrait(perso: string): Promise<HTMLImageElement | null> {
  try {
    const f = await json<{ files: Record<string, string> }>(`personnages/${perso}/character.json`);
    return f.files.portrait ? await chargeImage(`${RACINE}personnages/${perso}/${f.files.portrait}`) : null;
  } catch {
    return null;
  }
}

async function chargeAmis(ids: readonly string[]): Promise<Ressources['amis']> {
  const amis: Ressources['amis'] = new Map();
  await Promise.all(
    ids.map(async (id) => {
      try {
        amis.set(id, await chargeAnims(id));
      } catch {
        /* personnage absent de la banque : il ne viendra pas sur scène */
      }
    }),
  );
  return amis;
}

/** Les animations d'un personnage jouable ; celles que la banque n'a pas pour lui sont remplacées par une autre. */
async function chargeSkateur(res: Ressources, p: Perso): Promise<void> {
  const anims = await chargeAnims(p.id, p);
  // les figures où ils sont dessinés à deux sont rangées avec MAT, quel que soit celui que l'on joue
  for (const [nom, a] of res.anims) if (nom.startsWith(A_DEUX_CORPS)) anims.set(nom, a);
  for (const [nom, r] of Object.entries(p.replis)) {
    const source = anims.get(r.anim);
    if (!source || anims.has(nom)) continue;
    const fps = res.anims.get(nom)?.fps ?? source.fps;
    anims.set(nom, { ...source, frames: r.images.length, fps, cases: r.images, renverse: r.renverse });
  }
  res.amis.set(p.id, anims);
}

const enCours = new Map<string, Promise<void>>();

/** Charge un personnage jouable s'il ne l'est pas encore (seulement quand on en a besoin : la mémoire du
    téléphone est comptée). En cas d'échec, on pourra réessayer ; en attendant, il a l'allure de MAT. */
export function preparePerso(res: Ressources, p: Perso, defaut: string): Promise<void> {
  if (p.id === defaut) return Promise.resolve();
  const deja = enCours.get(p.id);
  if (deja) return deja;
  const charge = chargeSkateur(res, p).catch(() => void enCours.delete(p.id));
  enCours.set(p.id, charge);
  return charge;
}

/** Les animations de ce personnage, ou celles de MAT tant qu'elles ne sont pas chargées. */
export const animsDe = (res: Ressources, perso: string): Map<string, Anim> =>
  res.amis.get(perso) ?? res.anims;

export async function chargeRessources(perso: string, amis: readonly string[] = []): Promise<Ressources> {
  const [anims, autres, props, pnjs, icones, portrait] = await Promise.all([
    chargeAnims(perso),
    chargeAmis(amis),
    chargeProps(),
    chargePnjs(),
    chargeIcones(),
    chargePortrait(perso),
  ]);
  if (!anims.has('p8_sk_roule')) throw new Error('Le skateur est introuvable');
  return { anims, amis: autres, props, pnjs, icones, portrait };
}
