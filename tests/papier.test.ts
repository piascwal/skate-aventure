import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  depliage,
  dureeFilm,
  imagePapier,
  planPapierSuivant,
  sonsEntre,
} from '../src/jeu/histoire/papier/etat';
import { FILMS_PAPIER } from '../src/jeu/histoire/papier/films';
import { mesures } from '../src/jeu/musique/partition';
import { persoDe } from '../src/jeu/persos';

const fiche = (perso: string) => `public/sprites/animations/${perso}/animations.json`;

function animations(perso: string): Map<string, number> {
  const f = JSON.parse(readFileSync(fiche(perso), 'utf8')) as {
    sheets: Record<string, { animations: { name: string; frames: number }[] }>;
  };
  return new Map(Object.values(f.sheets).flatMap((s) => s.animations.map((a) => [a.name, a.frames])));
}

describe('films « livre animé »', () => {
  it.skipIf(!existsSync(fiche('mar-1')))('le père et le fils ont toutes les images demandées', () => {
    for (const film of FILMS_PAPIER)
      for (const p of film.plans.flatMap((x) => x.pistes)) {
        const anims = animations(p.qui);
        const nom = anims.has(p.anim) ? p.anim : persoDe(p.qui).replis[p.anim]?.anim;
        expect(nom, `${p.qui} ${p.anim}`).toBeDefined();
        for (const i of p.images ?? []) expect(i, p.anim).toBeLessThan(anims.get(p.anim)!);
      }
  });

  it('à chaque instant, le père et le fils ne sont jamais deux fois à l’image', () => {
    for (const film of FILMS_PAPIER)
      for (let t = 0; t < dureeFilm(film); t += 0.05) {
        const qui = imagePapier(film, t)!.acteurs.map((a) => a.qui);
        expect(new Set(qui).size, `t = ${t}`).toBe(qui.length);
        expect(qui.length, `t = ${t}`).toBeGreaterThan(0);
      }
  });

  it('les commentaires viennent d’inconnus toujours différents, sauf mamie, et de plus en plus nombreux', () => {
    const ecrans = FILMS_PAPIER.flatMap((f) => f.plans.flatMap((p) => p.ecran ?? []));
    const videos = [...new Map(ecrans.map((e) => [e.numero, e])).values()];
    const noms = videos.flatMap((e) => e.commentaires.map((c) => c.de)).filter((n) => n !== 'MAMIE');
    expect(new Set(noms).size).toBe(noms.length);
    videos.forEach((e, i) => {
      expect(e.foule.total).toBeGreaterThan(videos[i - 1]?.foule.total ?? 5);
      expect(e.foule.total).toBeLessThan(e.vers);
      for (const [, texte] of e.foule.gens) expect(texte.length, texte).toBeLessThanOrEqual(28);
    });
  });

  it('chaque légende est rencontrée une fois, puis revient au contest', () => {
    const vues = (n: number) =>
      new Set(FILMS_PAPIER[n - 1]!.plans.flatMap((p) => (p.figurants ?? []).map((f) => f.qui)));
    const apprises = [2, 3, 4, 5, 6].flatMap((n) => [...vues(n)]);
    expect(apprises).toEqual(['nora', 'tomas', 'lani', 'joe', 'victor']);
    expect([...vues(8)]).toEqual(apprises);
  });

  it('un film de plus, un sticker de plus sur la planche, toujours dans le même ordre', () => {
    const planches = FILMS_PAPIER.flatMap((f) =>
      f.plans.flatMap((p) => (p.planche ? [p.planche.stickers] : [])),
    );
    planches.slice(0, 9).forEach((s, i) => {
      expect(s).toHaveLength(i);
      expect(s).toEqual(planches[8]!.slice(0, i));
    });
  });

  it('en roulant, personne ne se téléporte à l’intérieur d’un plan', () => {
    const DT = 1 / 60;
    for (const film of FILMS_PAPIER)
      for (let t = DT; t < dureeFilm(film); t += DT) {
        const a = imagePapier(film, t - DT)!;
        const b = imagePapier(film, t)!;
        if (a.plan !== b.plan) continue;
        for (const x of b.acteurs) {
          const avant = a.acteurs.find((y) => y.qui === x.qui);
          if (avant) expect(Math.hypot(x.x - avant.x, x.y - avant.y), `${x.qui} t = ${t}`).toBeLessThan(20);
        }
      }
  });

  it('un décor se déplie, reste debout, puis se replie', () => {
    const d = { lieu: 'port' as const, x0: 0, x1: 100, ouvre: 1, ferme: 5 };
    expect([0, 1, 3, 5, 7].map((t) => depliage(d, t))).toEqual([0, 0, 1, 1, 0]);
  });

  it('chaque bruitage est joué une seule fois, et un toucher passe au plan suivant', () => {
    const film = FILMS_PAPIER[0]!;
    let n = 0;
    for (let t = 0; t < dureeFilm(film); t += 0.016) n += sonsEntre(film, t, t + 0.016).length;
    expect(n).toBe(film.plans.reduce((s, p) => s + (p.sons?.length ?? 0), 0));
    expect(planPapierSuivant(film, 0.1)).toBeCloseTo(film.plans[0]!.duree);
    expect(imagePapier(film, dureeFilm(film) + 0.01)).toBeNull();
  });

  it('les mots tiennent à l’écran', () => {
    for (const m of FILMS_PAPIER.flatMap((f) => f.plans.flatMap((p) => p.mots)))
      expect(m.texte.length * 6 * m.taille, m.texte).toBeLessThan(320);
  });

  it('les légendes restent dans la bande du bas et le temps d’être lues', () => {
    for (const m of FILMS_PAPIER.flatMap((f) => f.plans.flatMap((p) => p.mots))) {
      if (!m.enBas) continue;
      const demi = 3.5 * m.taille;
      expect(m.y + demi, m.texte).toBeLessThanOrEqual(-3);
      expect(m.y - demi, m.texte).toBeGreaterThanOrEqual(-32);
      expect(m.fin - m.debut - m.texte.length / m.cadence!, m.texte).toBeGreaterThan(0.8);
    }
  });

  it('la musique de chaque plan dure exactement autant que lui', () => {
    for (const p of FILMS_PAPIER.flatMap((f) => f.plans))
      expect(mesures(p.musique.reduce((s, x) => s + x.mesures, 0))).toBeCloseTo(p.duree, 6);
  });
});
