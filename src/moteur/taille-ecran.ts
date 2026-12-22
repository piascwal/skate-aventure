/* Hauteur réellement visible du jeu (--hauteur). Sur Android, la hauteur annoncée par le navigateur peut
   rester celle d'avant le plein écran ou la rotation : le bas du jeu, donc les boutons, sort alors de
   l'écran. On remesure pendant toute la bascule et, en plein écran, on ne dépasse jamais l'écran. */
export interface Mesures {
  largeur: number;
  hauteur: number;
  pleinEcran: boolean;
  ecranLargeur: number;
  ecranHauteur: number;
}

/** délais (ms) des nouvelles mesures : la bascule d'Android est animée et n'annonce pas toujours sa fin */
const DELAIS = [0, 100, 300, 700, 1500];

export function hauteurVisible(m: Mesures): number {
  if (!m.pleinEcran || m.ecranLargeur <= 0 || m.ecranHauteur <= 0) return m.hauteur;
  // page dézoomée : elle compte plus de pixels que l'écran, en largeur comme en hauteur
  const zoom = Math.max(1, m.largeur / m.ecranLargeur);
  return Math.min(m.hauteur, Math.round(m.ecranHauteur * zoom));
}

function mesure(): void {
  const hauteur = hauteurVisible({
    largeur: innerWidth,
    hauteur: innerHeight,
    // l'application installée (Android) est en plein écran sans passer par l'API
    pleinEcran: document.fullscreenElement !== null || matchMedia('(display-mode: fullscreen)').matches,
    ecranLargeur: screen.width,
    ecranHauteur: screen.height,
  });
  if (hauteur > 0) document.documentElement.style.setProperty('--hauteur', `${hauteur}px`);
}

export function surveilleTaille(): void {
  let attentes: number[] = [];
  const remesure = () => {
    attentes.forEach(clearTimeout);
    mesure();
    attentes = DELAIS.map((d) => window.setTimeout(mesure, d));
  };
  remesure();
  addEventListener('resize', remesure);
  addEventListener('pageshow', remesure);
  document.addEventListener('fullscreenchange', remesure);
  document.addEventListener('visibilitychange', remesure);
  screen.orientation?.addEventListener('change', remesure);
}
