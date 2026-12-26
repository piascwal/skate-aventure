import { type Planche } from './planches';

const P = (id: string, dominante: string): Planche => ({
  id,
  nom: id.toUpperCase(),
  dominante,
  motif: '#ffecb2',
  bouts: '#26264a',
  grip: '#26262e',
  roues: '#f2f2f2',
  trucks: '#9aa0aa',
});
export const COLLECTION: readonly Planche[] = [
  P('borne', '#3a8f5a'),
  P('pizza', '#c8323c'),
  P('radio', '#2f6fb8'),
  P('freestyle', '#d88a2a'),
  P('camera', '#5a5566'),
  P('flammes', '#a02a6a'),
  P('festival', '#3a8f5a'),
  P('pieuvre', '#c8323c'),
  P('espace', '#2f6fb8'),
  P('carpe', '#d88a2a'),
  P('rose', '#5a5566'),
  P('faucon', '#a02a6a'),
  P('tour', '#3a8f5a'),
  P('calavera', '#c8323c'),
  P('vipere', '#2f6fb8'),
  P('dragon', '#d88a2a'),
  P('treize', '#5a5566'),
  P('check', '#a02a6a'),
];
