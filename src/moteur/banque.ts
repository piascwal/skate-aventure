/* Ressources tirées de sprite-bank (copiées dans public/sprites par `npm run sprites`) : planches
   d'animation du personnage, objets de décor, passants, icônes. Les fiches donnent tailles et images. */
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
}

export interface Prop {
  id: string;
  /** largeur relative (fiche) */
  largeur: number;
  images: ImageRognee[];
}

export interface Ressources {
  anims: Map<string, Anim>;
  /** animations des autres personnages (amis de l'histoire), par personnage */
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

async function chargeAnims(perso: string): Promise<Map<string, Anim>> {
  const anims = new Map<string, Anim>();
  const fiche = await json<{ sheets: Record<string, FichePlanche> }>(`animations/${perso}/animations.json`);
  await Promise.all(
    Object.values(fiche.sheets).map(async (p) => {
      const image = await chargeImage(`${RACINE}animations/${perso}/${p.file}`);
      for (const a of p.animations) {
        anims.set(a.name, {
          ...a,
          image,
          largeur: p.frameWidth,
          hauteur: p.frameHeight,
          sol: p.sol,
          hauteurDebout: p.hauteurDebout,
        });
      }
    }),
  );
  return anims;
}

async function chargeProps(): Promise<Map<string, Prop>> {
  const ids = await json<string[]>('props/index.json');
  const props = new Map<string, Prop>();
  await Promise.all(
    ids.map(async (id) => {
      const f = await json<{ width: number; files: string[] }>(`props/${id}/prop.json`);
      const images = await Promise.all(f.files.map((n) => chargeImage(`${RACINE}props/${id}/${n}`)));
      props.set(id, { id, largeur: f.width, images: images.map(rogne) });
    }),
  );
  return props;
}

async function chargePnjs(): Promise<Ressources['pnjs']> {
  const ids = await json<string[]>('npcs/index.json');
  const pnjs: Ressources['pnjs'] = new Map();
  await Promise.all(
    ids.map(async (id) => {
      const f = await json<{ height: number; variants: { image: string }[] }>(`npcs/${id}/npc.json`);
      const images = await Promise.all(f.variants.map((v) => chargeImage(`${RACINE}npcs/${id}/${v.image}`)));
      pnjs.set(id, { hauteur: f.height, images: images.map(rogne) });
    }),
  );
  return pnjs;
}

async function chargeIcones(): Promise<Map<string, HTMLImageElement>> {
  const ids = await json<string[]>('icones/index.json');
  const icones = new Map<string, HTMLImageElement>();
  await Promise.all(ids.map(async (id) => icones.set(id, await chargeImage(`${RACINE}icones/${id}.png`))));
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

export async function chargeRessources(perso: string, amis: readonly string[] = []): Promise<Ressources> {
  const [anims, autres, props, pnjs, icones, portrait] = await Promise.all([
    chargeAnims(perso),
    chargeAmis(amis),
    chargeProps(),
    chargePnjs(),
    chargeIcones(),
    chargePortrait(perso),
  ]);
  return { anims, amis: autres, props, pnjs, icones, portrait };
}
