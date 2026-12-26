import { BufferGeometry, Material, Mesh, Texture } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createNotebook } from './notebookModel';

const palette = { wine: '#8E2947', coral: '#F08085', ink: '#F5F1F2', muted: '#A59A9E' };

describe('createNotebook', () => {
  it('pivots the lid at the hinge', () => {
    const notebook = createNotebook(new Texture(), palette);
    const top = () => {
      notebook.group.updateMatrixWorld(true);
      return Math.max(...notebook.corners().map((c) => c[1]));
    };
    notebook.setLid(0);
    const closed = top();
    notebook.setLid(1.6);
    expect(top()).toBeGreaterThan(closed + 1.5);
    expect(notebook.screenCorners()).toHaveLength(4);
    notebook.dispose();
  });

  it('disposes every geometry, material and the screen texture', () => {
    const texture = new Texture();
    const notebook = createNotebook(texture, palette);
    const owned = new Set<BufferGeometry | Material | Texture>([texture]);
    notebook.group.traverse((o) => {
      if (o instanceof Mesh) {
        owned.add(o.geometry as BufferGeometry);
        owned.add(o.material as Material);
      }
    });
    const spies = [...owned].map((thing) => vi.spyOn(thing, 'dispose'));
    notebook.dispose();
    expect(spies.length).toBeGreaterThan(5);
    for (const spy of spies) expect(spy).toHaveBeenCalled();
  });
});
