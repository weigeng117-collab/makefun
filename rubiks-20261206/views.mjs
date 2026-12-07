import { Cube, FACES } from './cube.mjs';

// Proper spatial rotations, generated from orthogonal face normals. Recoloring
// the rotated centres keeps every representation in the URFDLB convention.
const normals = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const positions = [];
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  positions.push([
    [c-1,1,r-1], [1,1-r,1-c], [c-1,1-r,1],
    [c-1,-1,1-r], [-1,1-r,c-1], [1-c,1-r,-1],
  ][f]);
}
const key = (v) => v.join(',');
const faceByNormal = new Map(normals.map((v,i) => [key(v),i]));
const stickerByGeometry = new Map(positions.map((p,i) => [key(normals[(i/9)|0]) + ':' + key(p), i]));

function rotation(x, y) {
  const z = [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  const apply = (v) => [0,1,2].map(i => v[0]*x[i]+v[1]*y[i]+v[2]*z[i]);
  const faces = normals.map(v => faceByNormal.get(key(apply(v))));
  const inverseFaces = [];
  faces.forEach((f,i) => { inverseFaces[f] = i; });
  const stickers = positions.map((p,i) => stickerByGeometry.get(key(apply(normals[(i/9)|0])) + ':' + key(apply(p))));
  return { faces, inverseFaces, stickers };
}

// Distinct two-phase subgroups: preserve each of the three possible axes.
const axes = [
  rotation([1,0,0],[0,1,0]),
  rotation([0,1,0],[0,0,1]),
  rotation([0,0,1],[1,0,0]),
];

export const ROTATIONS = [
  ...axes,
  ...normals.flatMap(x => normals.filter(y => x.every((v, i) => !v || !y[i]))
    .map(y => rotation(x, y)))
    .filter(candidate => !axes.some(view => view.faces.every((face, i) => face === candidate.faces[i]))),
];

export function rotate(cube, view) {
  const original = cube.toFacelets(), result = new Array(54);
  for (let i = 0; i < 54; i++) result[view.stickers[i]] = FACES[view.faces[FACES.indexOf(original[i])]];
  const transformed = Cube.fromFacelets(result.join(''));
  if (!transformed) throw new Error('invalid rotated cube');
  return transformed;
}

export function inverse(cube) {
  const result = new Cube();
  for (let i=0;i<8;i++) { result.cp[cube.cp[i]]=i; result.co[cube.cp[i]]=(3-cube.co[i])%3; }
  for (let i=0;i<12;i++) { result.ep[cube.ep[i]]=i; result.eo[cube.ep[i]]=cube.eo[i]; }
  return result;
}

export function originalMoves(moves, view, inverted) {
  const result = moves.map(m => view.inverseFaces[(m/3)|0]*3 + m%3);
  return inverted ? result.reverse().map(m => ((m/3)|0)*3 + 2-m%3) : result;
}

export function simplify(moves) {
  const result = moves.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i=1;i<result.length;i++) {
      const a=result[i-1], b=result[i], fa=(a/3)|0, fb=(b/3)|0;
      if (fa===fb) {
        const power=(a%3+b%3+2)%4;
        result.splice(i-1,2,...(power ? [fa*3+power-1] : []));
        changed=true; break;
      }
      if (fa===fb+3) { result[i-1]=b; result[i]=a; changed=true; }
    }
  }
  return result;
}
