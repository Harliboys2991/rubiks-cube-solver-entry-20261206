// Rubik's Cube solver entry: one program answers all 10 cubes of a set.
// Node 22 runs this file directly (erasable TypeScript only). It reads
// /input/<id>/cube.txt for each instance and writes
// /output/<id>/solution.txt, one move string per cube. The search is cut
// off by a fixed node budget per cube, never by the clock, so two runs on
// the same set write the same bytes. Budget: 60 s of wall for the whole
// set in the grader; tables take a few seconds, the rest is search.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTables, fromFacelets, solveCube, inverseCubie, invertMoves, MOVE_NAMES } from './cube.ts';

// Nodes spent searching each cube, split evenly between the cube and its
// inverse: the inverse search walks different phase-1 prefixes, and on
// the kit practice set the split scored about 703k where the same budget
// on the cube alone scored about 667k. The
// inverse pass only counts a solution shorter than the first pass found.
// 32M nodes per cube keeps the same practice score as 40M with a wider
// margin under the grader's 60 s wall.
const NODES_PER_CUBE = 32000000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const tables = buildTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = solveCube(cube, tables, { maxLength: 22, nodeBudget: NODES_PER_CUBE / 2 }).moves;
  const inverse = solveCube(inverseCubie(cube), tables, {
    maxLength: 22,
    nodeBudget: NODES_PER_CUBE / 2,
    improveBelow: best ? best.length : 23,
  }).moves;
  if (inverse) {
    const moves = invertMoves(inverse);
    if (!best || moves.length < best.length) best = moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map((m) => MOVE_NAMES[m]).join(' ') + '\n');
}
