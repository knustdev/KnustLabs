import { BufferGeometry, Float32BufferAttribute, Mesh, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const HEAD_URL = `${import.meta.env.BASE_URL}models/head.glb`;
const LOAD_TIMEOUT_MS = 10000;

function firstMesh(root: Object3D): Mesh | undefined {
  let found: Mesh | undefined;
  root.traverse((o) => {
    if (!found && (o as Mesh).isMesh) found = o as Mesh;
  });
  return found;
}

/**
 * The GLB is KHR_mesh_quantization (int16 normalized) with a node scale. Convert to float32 before
 * transforming: applying a matrix to a normalized int16 attribute would clamp it back to [-1, 1].
 */
export function prepareHeadGeometry(mesh: Mesh): BufferGeometry {
  mesh.updateWorldMatrix(true, false);
  const src = mesh.geometry;
  const geometry = new BufferGeometry();
  for (const name of ['position', 'normal'] as const) {
    const attr = src.getAttribute(name);
    if (!attr) throw new Error(`head.glb has no ${name}`);
    const out = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) {
      out[i * 3] = attr.getX(i);
      out[i * 3 + 1] = attr.getY(i);
      out[i * 3 + 2] = attr.getZ(i);
    }
    geometry.setAttribute(name, new Float32BufferAttribute(out, 3));
  }
  const index = src.getIndex();
  if (index) geometry.setIndex(index.clone());
  geometry.applyMatrix4(mesh.matrixWorld);
  geometry.computeBoundingBox();
  return geometry;
}

/** Loads the scan inside the lazy chunk. Rejects on error or timeout so the caller can show the fallback. */
export async function loadHeadGeometry(url = HEAD_URL): Promise<BufferGeometry> {
  let timer = 0;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('head.glb timeout')), LOAD_TIMEOUT_MS);
  });
  try {
    const gltf = await Promise.race([new GLTFLoader().loadAsync(url), timeout]);
    const mesh = firstMesh(gltf.scene);
    if (!mesh) throw new Error('head.glb has no mesh');
    return prepareHeadGeometry(mesh);
  } finally {
    window.clearTimeout(timer);
  }
}
