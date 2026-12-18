/* Couleurs de chaque ambiance : ciel en bandes, immeubles, sol, modules. */
import { type Ambiance } from '../jeu/niveaux/types';

export interface Palette {
  ciel: string[];
  loin: string;
  proche: string;
  fenetre: string;
  sol: string;
  solMotif: string;
  bord: string;
  trait: string;
  module: string;
  moduleMotif: string;
  eau: string | null;
  neige: boolean;
}

export const PALETTES: Record<Ambiance, Palette> = {
  jour: {
    ciel: ['#3c7dd9', '#4e92e6', '#63a7f0', '#7dbcf6', '#9dd1fa', '#c3e6fd'],
    loin: '#9cc2e0',
    proche: '#6f97c0',
    fenetre: '#cfe6f8',
    sol: '#8c8c9c',
    solMotif: '#7a7a8a',
    bord: '#e8e8f0',
    trait: '#2c2c3a',
    module: '#c88d4f',
    moduleMotif: '#a8703a',
    eau: '#2f6fb8',
    neige: false,
  },
  couchant: {
    ciel: ['#3b2a5e', '#6a3a78', '#a64a7a', '#e0656a', '#f6965e', '#ffc46e'],
    loin: '#7a4a7e',
    proche: '#4a2e5a',
    fenetre: '#ffd76a',
    sol: '#6e5a6e',
    solMotif: '#5e4a5e',
    bord: '#e8c8a8',
    trait: '#1e1428',
    module: '#b0603a',
    moduleMotif: '#8e4a2c',
    eau: null,
    neige: false,
  },
  neige: {
    ciel: ['#5a86c0', '#6e9acc', '#86b0da', '#a2c6e6', '#c0dcf0', '#e0eefa'],
    loin: '#c8dcf0',
    proche: '#94b4d4',
    fenetre: '#fff4c0',
    sol: '#a8bcd4',
    solMotif: '#98aec8',
    bord: '#ffffff',
    trait: '#2a3a5a',
    module: '#8a6a52',
    moduleMotif: '#725642',
    eau: null,
    neige: true,
  },
};
