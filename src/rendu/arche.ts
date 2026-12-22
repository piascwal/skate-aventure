/* L'arche d'arrivée d'un lieu qui n'a pas encore la sienne dans la banque : deux tours en treillis et un bandeau
   à damier, sans aucune marque. */
const HAUTEUR = 120;
const DEMI = 78;
const TOUR = 12;
const BANDEAU = 26;
const CASE = 13;

export function dessineArche(ctx: CanvasRenderingContext2D, x: number, y: number, accent: string): void {
  const encre = '#1a1424';
  for (const g of [x - DEMI, x + DEMI - TOUR]) {
    ctx.fillStyle = encre;
    ctx.fillRect(g, y - HAUTEUR, TOUR, HAUTEUR);
    ctx.fillStyle = '#b8bccb';
    ctx.fillRect(g + 1, y - HAUTEUR, 2, HAUTEUR);
    ctx.fillRect(g + TOUR - 3, y - HAUTEUR, 2, HAUTEUR);
    for (let h = 0; h < HAUTEUR; h += 4)
      ctx.fillRect(g + 3 + Math.abs(((h / 4) % 6) - 3) * 2, y - h - 4, 2, 4);
    ctx.fillStyle = encre;
    ctx.fillRect(g - 5, y - 6, TOUR + 10, 6);
  }
  const haut = y - HAUTEUR;
  ctx.fillStyle = encre;
  ctx.fillRect(x - DEMI - 4, haut - 4, 2 * DEMI + 8, BANDEAU + 8);
  for (let i = 0; i * CASE < 2 * DEMI; i++)
    for (const r of [0, 1]) {
      ctx.fillStyle = (i + r) % 2 ? '#f6f0e4' : '#2a2434';
      ctx.fillRect(x - DEMI + i * CASE, haut + r * CASE, CASE, CASE);
    }
  ctx.fillStyle = accent;
  ctx.fillRect(x - DEMI - 4, haut - 8, 2 * DEMI + 8, 4);
  ctx.fillRect(x - DEMI - 4, haut + BANDEAU + 4, 2 * DEMI + 8, 3);
}
