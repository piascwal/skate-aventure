/* Les riders du replay : celui que l'on joue (il change à chaque relais du duo), et l'autre quand il vole à côté. */
import { Group } from 'three';
import { type Perso } from '../../../jeu/persos/types';
import { persoDe } from '../../../jeu/persos';
import { type EtatRalenti, type ImageRalenti } from '../../../jeu/ralenti';
import { type Ressources } from '../../../moteur/banque';
import { type Textures } from '../textures';
import { SkateurReplay } from './skateur';

/** l'autre est un peu en retrait : les deux feuilles ne se traversent pas */
const RETRAIT = -7;

const meme = (a: EtatRalenti | undefined, b: EtatRalenti | undefined): boolean =>
  a?.anim === b?.anim &&
  a?.image === b?.image &&
  a?.planche === b?.planche &&
  a?.progres === b?.progres &&
  a?.perso === b?.perso;

export class RidersReplay {
  readonly groupe = new Group();
  private readonly riders = new Map<string, SkateurReplay>();

  constructor(
    images: readonly ImageRalenti[],
    res: Ressources,
    textures: Textures,
    private readonly perso: Perso,
  ) {
    const ids = new Set(images.flatMap((i) => [this.id(i), ...(i.ami ? [this.id(i.ami)] : [])]));
    for (const id of ids) {
      const p = persoDe(id);
      const planche = images.find((i) => this.id(i) === id)?.modele ?? p.planche;
      const r = new SkateurReplay(res, textures, { ...p, planche });
      this.riders.set(id, r);
      this.groupe.add(r.groupe);
    }
  }

  private id(i: EtatRalenti): string {
    return i.perso ?? this.perso.id;
  }

  private rider(i: EtatRalenti): SkateurReplay {
    return this.riders.get(this.id(i))!;
  }

  /** Découpe d'avance les poses de cette image ; faux si ce sont celles de l'image d'avant. */
  prepare(i: ImageRalenti, avant?: ImageRalenti): boolean {
    if (avant && meme(i, avant) && meme(i.ami, avant.ami)) return false;
    this.rider(i).prepare(i);
    if (i.ami) this.rider(i.ami).prepare(i.ami);
    return true;
  }

  maj(i: ImageRalenti, z: number, tour: number, dt: number): void {
    const { ami } = i;
    for (const [id, r] of this.riders)
      r.montre(id === this.id(i) || (ami !== undefined && id === this.id(ami)));
    this.rider(i).maj(i, z, tour, dt);
    if (ami) this.rider(ami).maj(ami, z + RETRAIT, tour, dt);
  }

  empreinte(i: ImageRalenti, z: number): void {
    this.rider(i).empreinte(i, z);
  }

  chauffe(images: readonly ImageRalenti[]): void {
    for (const [id, r] of this.riders) {
      const i = images.find((x) => this.id(x) === id) ?? images.find((x) => x.ami?.perso === id)?.ami;
      if (i) r.chauffe(i);
    }
  }

  recommence(): void {
    for (const r of this.riders.values()) r.recommence();
  }

  libere(): void {
    for (const r of this.riders.values()) r.libere();
  }
}
