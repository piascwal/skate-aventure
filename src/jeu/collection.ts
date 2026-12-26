/* La collection : les planches à découvrir l'une après l'autre, de la plus simple à la plus belle. La dernière est la leur, le
   check entre le père et le fils. Dessins originaux : aucun logo officiel, aucun dessin de planche existante, aucun nom de
   skateur. Chaque planche a son illustration dans `rendu/motifs/`. */
import { type Planche } from './planches';

type Fiche = readonly [
  id: string,
  nom: string,
  dominante: string,
  motif: string,
  bouts: string,
  roues?: string,
];

const FICHES: readonly Fiche[] = [
  ['borne', '8-BIT', '#c6e82a', '#17171f', '#ff4f8a'],
  ['pizza', 'PIZZA', '#7fd8a8', '#ffc83c', '#d8402c', '#ffe9b0'],
  ['radio', 'BOOMBOX', '#ff7a6b', '#2b2b38', '#ffe08a'],
  ['freestyle', 'FREESTYLE', '#dba866', '#7a2e1c', '#f4e4c0', '#ff9a3c'],
  ['camera', 'REC', '#c9c3b8', '#2b2b38', '#e0332e'],
  ['flammes', 'FLAMES', '#262a36', '#ff8a1f', '#ffe03c', '#ffb03c'],
  ['festival', 'RIVERSIDE', '#f4eee0', '#2a2f6a', '#ff4f6a', '#3ac0d8'],
  ['pieuvre', 'OCTOPUS', '#7a1f45', '#ff8a4a', '#ffd0a0', '#ffd0a0'],
  ['espace', 'SATURN', '#262a63', '#ffb86a', '#9fe0ff', '#9fe0ff'],
  ['carpe', 'KOI', '#9fdcd8', '#ff6a2c', '#fff8ec'],
  ['rose', 'ROSE', '#a9b8cc', '#c8203c', '#1f5a3a', '#e8c8a0'],
  ['faucon', 'FALCON', '#58b2ee', '#3a3f58', '#ffd23c'],
  ['tour', 'PARIS', '#f29ab8', '#4a2a5e', '#ffe08a', '#ffe9b0'],
  ['calavera', 'CALAVERA', '#b494ee', '#fff8ec', '#ff4f8a', '#ffd23c'],
  ['vipere', 'VIPER', '#1f9e52', '#d2f04a', '#12351f', '#d2f04a'],
  ['dragon', 'DRAGON', '#0f6a62', '#ffb82c', '#d8303c', '#ffd86a'],
  ['treize', 'LUCKY 13', '#5a6478', '#ffd23c', '#17171f', '#ffd23c'],
  ['check', 'SKATE AND SON', '#e4507a', '#ffd23c', '#2a1c4a', '#ffe08a'],
];

export const COLLECTION: readonly Planche[] = FICHES.map(
  ([id, nom, dominante, motif, bouts, roues = '#f2f2f2']) => ({
    id,
    nom,
    dominante,
    motif,
    bouts,
    grip: '#26262e',
    roues,
    trucks: '#9aa0aa',
  }),
);
