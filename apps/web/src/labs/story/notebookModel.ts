/** Procedural notebook: no external model. Base on y <= 0, hinge along x at the back, lid opening towards +z. */
import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  Texture,
  Vector3,
} from 'three';
import type { Vec3 } from './notebookMath';

const WIDTH = 3.2;
const DEPTH = 2.14;
const BASE = 0.12;
const LID = 0.06;
/** Height of the hinge over the base, so a closed lid clears the keys. */
const HINGE = 0.04;
/** 16:10, the ratio of the screen canvas. */
const SCREEN_W = 3.04;
const SCREEN_H = 1.9;
const SCREEN_Z = 1.09;

export interface NotebookPalette {
  wine: string;
  coral: string;
  ink: string;
  muted: string;
}

export interface Notebook {
  group: Group;
  setLid(angle: number): void;
  /** World-space corners of base and lid, for framing. Call after updateMatrixWorld. */
  corners(): Vec3[];
  screenCorners(): Vec3[];
  dispose(): void;
}

/** Flat slab with rounded corners, lying in xz with its top at y = 0. */
function slab(width: number, depth: number, thickness: number, radius: number): BufferGeometry {
  const bevel = 0.015;
  const w = width / 2 - bevel;
  const d = depth / 2 - bevel;
  const shape = new Shape()
    .moveTo(-w + radius, -d)
    .lineTo(w - radius, -d)
    .quadraticCurveTo(w, -d, w, -d + radius)
    .lineTo(w, d - radius)
    .quadraticCurveTo(w, d, w - radius, d)
    .lineTo(-w + radius, d)
    .quadraticCurveTo(-w, d, -w, d - radius)
    .lineTo(-w, -d + radius)
    .quadraticCurveTo(-w, -d, -w + radius, -d);
  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -(thickness - bevel), 0);
  return geometry;
}

export function createNotebook(screen: Texture, palette: NotebookPalette): Notebook {
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const geo = <T extends BufferGeometry>(g: T): T => (geometries.push(g), g);
  const mat = <T extends Material>(m: T): T => (materials.push(m), m);

  const body = mat(new MeshStandardMaterial({ color: palette.muted, metalness: 0.45, roughness: 0.42 }));
  const dark = mat(new MeshStandardMaterial({ color: '#141114', metalness: 0.2, roughness: 0.6 }));

  const group = new Group();
  const base = new Mesh(geo(slab(WIDTH, DEPTH, BASE, 0.14)), body);

  // Keyboard well, keys and trackpad.
  const well = new Mesh(geo(new PlaneGeometry(2.86, 1.08)), mat(new MeshStandardMaterial({ color: '#2a2528', roughness: 0.8 })));
  well.rotation.x = -Math.PI / 2;
  well.position.set(0, 0.002, -0.36);
  const rows: readonly (readonly number[])[] = [
    Array<number>(13).fill(1),
    Array<number>(13).fill(1),
    [1.5, ...Array<number>(10).fill(1), 1.5],
    [2, ...Array<number>(9).fill(1), 2],
    [1, 1, 1, 1.25, 4.5, 1.25, 1, 1, 1],
  ];
  const keys = new InstancedMesh(geo(new BoxGeometry(1, 0.03, 0.165)), dark, rows.reduce((n, r) => n + r.length, 0));
  const matrix = new Matrix4();
  let key = 0;
  rows.forEach((row, r) => {
    const unit = 2.76 / row.reduce((a, b) => a + b, 0);
    let x = -1.38;
    for (const size of row) {
      matrix.compose(
        new Vector3(x + (size * unit) / 2, 0.016, -0.78 + r * 0.205),
        new Quaternion(),
        new Vector3(size * unit - 0.035, 1, 1),
      );
      keys.setMatrixAt(key++, matrix);
      x += size * unit;
    }
  });
  const pad = new Mesh(geo(new PlaneGeometry(1.15, 0.66)), mat(new MeshStandardMaterial({ color: '#8b8286', metalness: 0.4, roughness: 0.3 })));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.003, 0.6);
  const hinge = new Mesh(geo(new BoxGeometry(2.4, 0.07, 0.09)), dark);
  hinge.position.set(0, 0.02, -DEPTH / 2 + 0.03);
  group.add(base, well, keys, pad, hinge);

  const lid = new Group();
  lid.position.set(0, HINGE, -DEPTH / 2);
  const shell = new Mesh(geo(slab(WIDTH, DEPTH, LID, 0.14)), body);
  shell.position.set(0, LID, DEPTH / 2);
  const bezel = new Mesh(geo(new PlaneGeometry(WIDTH - 0.08, DEPTH - 0.08)), dark);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.002, DEPTH / 2);
  const display = new Mesh(geo(new PlaneGeometry(SCREEN_W, SCREEN_H)), mat(new MeshBasicMaterial({ map: screen, toneMapped: false })));
  display.rotation.x = Math.PI / 2;
  display.position.set(0, -0.005, SCREEN_Z);
  lid.add(shell, bezel, display);
  group.add(lid);

  const world = (object: Group | Mesh, x: number, y: number, z: number): Vec3 =>
    new Vector3(x, y, z).applyMatrix4(object.matrixWorld).toArray();
  const box = (object: Group | Mesh, ys: readonly number[], z0: number, z1: number): Vec3[] =>
    [-WIDTH / 2, WIDTH / 2].flatMap((x) => ys.flatMap((y) => [z0, z1].map((z) => world(object, x, y, z))));

  return {
    group,
    setLid(angle) {
      lid.rotation.x = -angle;
    },
    corners: () => [...box(base, [-BASE, 0], -DEPTH / 2, DEPTH / 2), ...box(lid, [0, LID], 0, DEPTH)],
    screenCorners: () =>
      [-SCREEN_W / 2, SCREEN_W / 2].flatMap((x) => [-SCREEN_H / 2, SCREEN_H / 2].map((y) => world(display, x, y, 0))),
    dispose() {
      keys.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      screen.dispose();
    },
  };
}
