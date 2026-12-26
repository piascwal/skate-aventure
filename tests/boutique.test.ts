import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRIX, type Caisse, achete, caisseVide, rayon, rembourse } from '../src/jeu/boutique';
import { interagit } from '../src/jeu/interactions';
import { NIVEAUX } from '../src/jeu/niveaux';
import { creePartie } from '../src/jeu/partie';
import { MAT } from '../src/jeu/persos';
import { JEU } from '../src/jeu/reglages';
import { planBoutique } from '../src/rendu/boutique-plan';
import { ToilePlanche } from '../src/rendu/planche-volume';
import { chargeSauvegarde, reinitialise } from '../src/ui/sauvegarde';

const article = (c: Caisse, id: string) => rayon(MAT, c, []).find((a) => a.planche.id === id)!;

describe('boutique', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('chaque planche cachée a un prix, et l’on ne paie que ce qu’on peut', () => {
    const caisse: Caisse = { ...caisseVide(), coins: 250 };
    for (const a of rayon(MAT, caisse, [])) if (!a.aToi) expect(a.prix, a.planche.nom).toBeGreaterThan(0);
    expect(achete(caisse, article(caisse, 'neon'))).toBe(false);
    expect(achete(caisse, article(caisse, 'ancre'))).toBe(true);
    expect(caisse).toEqual({ coins: 250 - PRIX.ancre!, achetees: ['ancre'] });
    // déjà à nous : on ne la repaie pas
    expect(achete(caisse, article(caisse, 'ancre'))).toBe(false);
  });

  it('trouvée après avoir été achetée : remboursée une seule fois', () => {
    const caisse: Caisse = { coins: 10, achetees: ['ancre'] };
    expect(rembourse(caisse, 'ancre')).toBe(PRIX.ancre);
    expect(rembourse(caisse, 'ancre')).toBe(0);
    expect(caisse).toEqual({ coins: 10 + PRIX.ancre!, achetees: [] });
  });

  it('une sauvegarde d’avant la boutique garde ses planches, le porte-monnaie est vide', () => {
    const m = new Map([
      [
        'skate-aventure:progression',
        JSON.stringify({
          parcours: 2,
          histoire: { records: {}, rangs: {} },
          arcade: { mat: { planche: 'metro', acquis: { 3: { missions: ['planche'], stats: [] } } } },
        }),
      ],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
    const s = chargeSauvegarde();
    expect(s.boutique).toEqual(caisseVide());
    expect(s.arcade.mat!.planche).toBe('metro');
    s.boutique = { coins: 99, achetees: ['neon'] };
    reinitialise(s);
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

  it('les dix planches tiennent à l’écran sans se toucher, sur tous les écrans', () => {
    for (const [l, h] of [
      [844 * 3, 390 * 3],
      [667 * 2, 375 * 2],
      [568 * 2, 320 * 2],
      [1180 * 2, 820 * 2],
      [1920, 1080],
      [390 * 3, 844 * 3],
      [820 * 2, 1180 * 2],
    ] as const) {
      const p = planBoutique(l, h, 10);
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
