import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import { NECK_FADE, eyeAnchors } from '../hologram/facePoints';

const root = fileURLToPath(new URL('../../', import.meta.url));
const head = join(root, 'public/models/head.glb');

interface Gltf {
  accessors: { min?: number[]; max?: number[]; count: number }[];
  meshes: { primitives: { attributes: Record<string, number> }[] }[];
  nodes: { translation?: number[]; scale?: number[] }[];
  materials?: unknown[];
  images?: unknown[];
  textures?: unknown[];
}

function readGltf(): Gltf {
  const buf = readFileSync(head);
  const jsonLength = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8')) as Gltf;
}

test('head.glb exists, is under 1MB and has glTF magic', () => {
  assert.ok(existsSync(head), 'public/models/head.glb missing');
  assert.ok(statSync(head).size < 1_048_576, 'head.glb exceeds 1MB');
  assert.equal(readFileSync(head).subarray(0, 4).toString('ascii'), 'glTF');
});

test('head.glb is one mesh with only POSITION and NORMAL, no materials or textures, 10k-30k vertices', () => {
  const g = readGltf();
  assert.equal(g.meshes.length, 1);
  assert.equal(g.meshes[0]?.primitives.length, 1);
  const attrs = g.meshes[0]?.primitives[0]?.attributes ?? {};
  assert.deepEqual(Object.keys(attrs).sort(), ['NORMAL', 'POSITION']);
  assert.ok(!g.materials?.length && !g.images?.length && !g.textures?.length);
  const count = g.accessors[attrs.POSITION ?? 0]?.count ?? 0;
  assert.ok(count >= 10_000 && count <= 30_000, `vertex count ${count}`);
});

test('head.glb is baked to scene units: eyes and neck fade fit its bounding box', () => {
  const g = readGltf();
  const acc = g.accessors[g.meshes[0]?.primitives[0]?.attributes.POSITION ?? 0];
  const node = g.nodes[0];
  assert.ok(acc?.min && acc.max && node);
  const world = (i: number, v: number) => (node.translation?.[i] ?? 0) + (node.scale?.[i] ?? 1) * (v / 32767);
  const min = acc.min.map((v, i) => world(i, v));
  const max = acc.max.map((v, i) => world(i, v));
  const { left, right, radius } = eyeAnchors();
  for (const eye of [left, right]) {
    assert.ok(eye[0] - radius > (min[0] ?? 0) && eye[0] + radius < (max[0] ?? 0), 'eye x inside the head');
    assert.ok(eye[1] > (min[1] ?? 0) && eye[1] < (max[1] ?? 0), 'eye y inside the head');
    assert.ok(eye[2] < (max[2] ?? 0) && eye[2] > (min[2] ?? 0), 'eye z inside the head');
  }
  assert.ok(NECK_FADE[0] >= (min[1] ?? 0) - 0.1, 'neck fade starts near the bottom of the mesh');
  assert.ok((max[1] ?? 0) > 0.4 && (max[1] ?? 0) < 0.7, 'crown height');
});
