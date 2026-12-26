import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type Caisse,
  type Exploits,
  caisseVide,
  debloque,
  devoile,
  prochainSeuil,
  rayon,
  seuilDe,
} from '../src/jeu/boutique';
import { interagit } from '../src/jeu/interactions';
import { NIVEAUX } from '../src/jeu/niveaux';
import { creePartie } from '../src/jeu/partie';
import { MAT, PERSOS } from '../src/jeu/persos';
import { TROPHEE } from '../src/jeu/planches';
import { JEU } from '../src/jeu/reglages';
import { planBoutique } from '../src/rendu/boutique-plan';
import { ToilePlanche } from '../src/rendu/planche-volume';
import { articlesDe, chargeSauvegarde, reinitialise } from '../src/ui/sauvegarde';

const RIEN: Exploits = { acquis: [], rangs: [] };
const mur = (c: Caisse) => rayon(MAT, c);
const apres = (ramasses: number, e = RIEN): Caisse => {
  const c = { ...caisseVide(), ramasses };
  debloque(c, PERSOS, e);
  return c;
};

/** Un navigateur où cette progression était enregistrée. */
function navigateurAvec(progression?: unknown): void {
  const m = new Map<string, string>();
  if (progression) m.set('skate-aventure:progression', JSON.stringify(progression));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  });
}

describe('boutique', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('on commence avec une seule planche, celle du personnage', () => {
    for (const p of PERSOS)
      expect(
        rayon(p, apres(0))
          .filter((a) => a.aToi)
          .map((a) => a.planche.id),
      ).toEqual([p.planche.id]);
  });

  it('chaque planche est au mur une seule fois, et se débloque d’une façon ou d’une autre', () => {
    const articles = mur(caisseVide());
    expect(new Set(articles.map((a) => a.planche.id)).size).toBe(articles.length);
    for (const a of articles.slice(1))
      expect((a.seuil === null) !== (a.contest === null), a.planche.nom).toBe(true);
    const seuils = articles.flatMap((a) => a.seuil ?? []);
    expect(seuils).toEqual([...seuils].sort((x, y) => x - y));
    // tout ramassé et tout gagné : plus rien en ombre
    const partout = Object.fromEntries(NIVEAUX.map((_, i) => [i + 1, 'S' as const]));
    const tout = apres(seuils.at(-1)!, { acquis: [], rangs: [partout] });
    expect(mur(tout).every((a) => a.aToi)).toBe(true);
    expect(prochainSeuil(mur(tout))).toBeNull();
  });

  it('les skate coins ramassés débloquent dans l’ordre, et la planche se dévoile une fois', () => {
    expect(mur(apres(seuilDe(2) - 1)).filter((a) => a.aToi)).toHaveLength(3);
    const caisse = apres(seuilDe(2));
    const [, nouvelle] = mur(caisse);
    expect(mur(caisse).filter((a) => a.nouvelle)).toHaveLength(3);
    devoile(caisse, nouvelle!);
    expect(mur(caisse).filter((a) => a.nouvelle)).toHaveLength(2);
  });

  it('un prix de contest demande la première place, pas des skate coins', () => {
    const prix = (c: Caisse) => mur(c).find((a) => a.planche.id === TROPHEE.id)!;
    const numero = NIVEAUX.findIndex((n) => n().nom === 'LE CONTEST') + 1;
    expect(prix(apres(1e6)).aToi).toBe(false);
    expect(prix(apres(0, { acquis: [], rangs: [{ [numero]: 'A' }] })).aToi).toBe(false);
    expect(prix(apres(0, { acquis: [], rangs: [{ [numero]: 'S' }] })).aToi).toBe(true);
  });

  it('la planche cachée d’un niveau se débloque en la trouvant', () => {
    const c = apres(0, { acquis: [{ 1: { missions: ['planche'], stats: [] } }], rangs: [] });
    expect(c.debloquees).toEqual(['ancre']);
  });

  it('une sauvegarde d’avant ne perd rien : planches gardées, coins dépensés recomptés', () => {
    navigateurAvec({
      parcours: 2,
      histoire: { records: {}, rangs: {} },
      arcade: { mat: { planche: 'metro', acquis: { 3: { missions: ['planche'], stats: [] } } } },
      boutique: { coins: 20, achetees: ['soleil'] },
    });
    const s = chargeSauvegarde();
    expect(s.boutique.ramasses).toBe(620);
    expect(s.boutique.debloquees).toEqual(expect.arrayContaining(['aigle', 'puck', 'metro', 'soleil']));
    // déjà connues : elles ne sont pas remises en ombre
    const connues = articlesDe(s, 'mat').filter((a) => a.aToi && !a.nouvelle);
    expect(connues.map((a) => a.planche.id).sort()).toEqual(['aigle', 'metro', 'puck', 'soleil']);
    expect(s.arcade.mat!.planche).toBe('metro');
    reinitialise(s);
    expect(chargeSauvegarde().boutique).toEqual(caisseVide());
  });

  it('une première partie commence avec rien', () => {
    navigateurAvec();
    expect(chargeSauvegarde().boutique).toEqual(caisseVide());
  });

  it('un choc ne fait perdre qu’une partie des skate coins', () => {
    const p = creePartie(NIVEAUX[0]!());
    const pnj = p.objets.pnjs[0]!;
    p.jetons = 100;
    Object.assign(p.skateur.corps, { x: pnj.x, y: pnj.y });
    interagit(p);
    expect(p.jetons).toBe(100 - JEU.jetonsPerdusMax);
    expect(p.objets.perdus).toHaveLength(JEU.jetonsPerdusMax);
  });

  it('les dix planches d’une page tiennent à l’écran sans se toucher, sur tous les écrans', () => {
    for (const [l, h] of [
      [844 * 3, 390 * 3],
      [667 * 2, 375 * 2],
      [568 * 2, 320 * 2],
      [1180 * 2, 820 * 2],
      [1920, 1080],
      [390 * 3, 844 * 3],
      [820 * 2, 1180 * 2],
    ] as const) {
      const p = planBoutique(l, h);
      const dit = `${l} × ${h}`;
      for (const a of p.places) {
        expect(a.x, dit).toBeGreaterThanOrEqual(0);
        expect(a.x + a.l, dit).toBeLessThanOrEqual(p.largeur);
        expect(a.y, dit).toBeGreaterThan(p.enseigne + 10);
        expect(a.y + a.h, dit).toBeLessThanOrEqual(p.etagere);
        for (const b of p.places)
          if (a !== b)
            expect(a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, dit).toBe(
              true,
            );
      }
    }
  });

  it('en volume, on voit le dessous de face, le grip après un demi-tour, et à peine la tranche de profil', () => {
    const vue = (tour: number) => {
      const t = new ToilePlanche(120, 260).dessine(MAT.planche, { tour, bascule: 0, penche: 0, echelle: 7 });
      let [pleins, orange] = [0, 0];
      for (let k = 0; k < t.pixels.length; k += 4) {
        if (!t.pixels[k + 3]) continue;
        pleins++;
        if (t.pixels[k]! > 180 && t.pixels[k + 2]! < 90) orange++;
      }
      return { pleins, orange };
    };
    const [dessous, profil, dessus] = [vue(0), vue(Math.PI / 2), vue(Math.PI)];
    expect(dessous.orange).toBeGreaterThan(dessous.pleins * 0.2);
    expect(dessus.orange).toBeLessThan(dessus.pleins * 0.1);
    expect(profil.pleins).toBeLessThan(dessous.pleins * 0.6);
  });
});
