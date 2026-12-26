import { describe, expect, it } from 'vitest';
import { placeJauge } from '../src/rendu/jauge';

const [L, H, K] = [171, 66, 2];

describe('place de la jauge de spécial', () => {
  it('écran couché : à gauche du bouton Pause, à sa hauteur, sans toucher l’autocollant des figures', () => {
    const pause = { x: 1130, y: 14, l: 76, h: 76 };
    const { x, y } = placeJauge(1220, K, pause, L, H);
    expect(x + L).toBeLessThan(pause.x);
    expect(x).toBeGreaterThan(1220 / 2 + 82);
    expect(y + H / 2).toBeCloseTo(pause.y + pause.h / 2);
  });
  it('écran debout : sous le bouton Pause, avant les scores à plusieurs', () => {
    const pause = { x: 474, y: 14, l: 76, h: 76 };
    const seul = placeJauge(564, K, pause, L, H);
    expect(seul.y).toBeGreaterThan(pause.y + pause.h);
    expect(seul.x + L).toBeLessThanOrEqual(564);
    expect(seul.y + H).toBeLessThanOrEqual(90 * K);
  });
});
