import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Gltf {
  asset: { copyright?: string };
  images?: unknown[];
  textures?: unknown[];
  animations?: unknown[];
  extensionsUsed?: string[];
  nodes: { name?: string; translation?: number[]; rotation?: number[] }[];
  materials: { name: string }[];
  meshes: { primitives: { material: number; attributes: Record<string, number> }[] }[];
}

const glb = readFileSync(new URL('../../../public/models/notebook.glb', import.meta.url));
// GLB: 12-byte header, then the JSON chunk (length, type, data).
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')) as Gltf;

describe('notebook.glb', () => {
  it('is a small binary glTF', () => {
    expect(glb.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(glb.length).toBeLessThanOrEqual(1_500_000);
  });

  it('ships no textures, animation or compression the CSP would block', () => {
    expect(gltf.images ?? []).toEqual([]);
    expect(gltf.textures ?? []).toEqual([]);
    expect(gltf.animations ?? []).toEqual([]);
    for (const ext of gltf.extensionsUsed ?? []) expect(ext).not.toMatch(/draco|meshopt/i);
  });

  it('keeps the author credit inside the file', () => {
    expect(gltf.asset.copyright).toMatch(/timblewee.*CC-BY-4\.0, modified/);
  });

  it('has a lid hinged at the back, closed at rest, and one screen with UVs', () => {
    const lid = gltf.nodes.find((n) => n.name === 'lid')!;
    expect(lid.translation![2]).toBeLessThan(0);
    expect(lid.rotation).toBeUndefined();
    const screens = gltf.meshes.flatMap((m) => m.primitives).filter((p) => gltf.materials[p.material]!.name === 'screen');
    expect(screens).toHaveLength(1);
    expect(screens[0]!.attributes).toHaveProperty('TEXCOORD_0');
  });

  it('draws the trackpad outline as its own ring, not as the sub-pixel groove of the deck', () => {
    const used = gltf.meshes.flatMap((m) => m.primitives).map((p) => gltf.materials[p.material]!.name);
    expect(used).toContain('groove');
  });
});
