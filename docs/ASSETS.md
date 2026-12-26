# Assets

## Modelo 3D da cabeça (`apps/web/public/models/head.glb`)

### Origem

- Modelo: "Human Base Meshes" (bundle v1.4.1), objeto `GEO-body_male_realistic` (corpo masculino realista, escaneado, com Multires) e seus olhos `GEO-body_male_realistic.eye.L/.R`. Do corpo, só a cabeça e o pescoço foram mantidos.
- Autor do objeto (metadado do asset no `.blend`): Dan Ulrich. Distribuição: Blender Studio / Blender Foundation.
- Licença: CC0 (domínio público). Confirmada pelo metadado `license = CC0` e `author = Dan Ulrich` do próprio asset "Body Male - Realistic" dentro do `.blend` oficial (lido com `bpy`). As páginas oficiais (wiki/docs do Blender, studio.blender.org) não puderam confirmar o texto da licença: a wiki do desenvolvedor não cita licença do bundle e a página do Blender Studio exige JavaScript. Sem obrigação de atribuição; o crédito no rodapé é cortesia.
- Páginas: https://studio.blender.org/projects/human-base-meshes/ e https://developer.blender.org/docs/features/asset_system/asset_bundles/human_base_meshes/
- Download: https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip (50.643.039 bytes)
- Uso comercial: permitido (CC0).

### Texto de crédito (cortesia)

> Modelo 3D: Human Base Meshes, Blender Studio (Dan Ulrich), CC0 (https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br), modificado.

Aplicado no rodapé em `apps/web/src/components/Footer.tsx`.

O modelo anterior (scan de Lee Perry-Smith, CC BY 3.0) deixou de ser usado e sua atribuição foi removida.

### Pipeline de exportação

Ferramentas (fora do repo, em pasta temporária): Blender 4.5.17 portátil (zip oficial, sem instalar no sistema), `@gltf-transform/cli` via `npx`. Sem Draco e sem meshopt (CSP).

1. Exportar com Blender headless (`blender -b human_base_meshes_bundle.blend --python export_head.py -- raw.glb`). O script:
   - avalia o Multires no nível 2 do objeto `GEO-body_male_realistic`;
   - corta tudo abaixo de `z = 1.34` (fica cabeça, pescoço e o topo dos ombros);
   - decima (Decimate collapse) para ~24.000 vértices;
   - recentra no ponto médio entre os olhos, escala por 4,7 e translada para que esse ponto fique em `(0, 0.016, 0.41)` em unidades de cena (y para cima, rosto para +z);
   - exporta só POSITION e NORMAL (sem materiais, UV, cores).
2. Otimizar:

```sh
npx @gltf-transform/cli weld raw.glb w.glb
npx @gltf-transform/cli prune w.glb p.glb
npx @gltf-transform/cli dedup p.glb d.glb
npx @gltf-transform/cli quantize d.glb head.glb --quantize-position 14 --quantize-normal 10
```

3. Copiar `head.glb` para `apps/web/public/models/head.glb`.

Script de exportação (`export_head.py`):

```python
import bpy, bmesh, sys
from mathutils import Vector, Matrix
out = sys.argv[sys.argv.index("--") + 1]
CUT_Z, TARGET_VERTS, MULTIRES_LEVEL, SCALE = 1.34, 24000, 2, 4.7
EYE_TARGET_SCENE = (0.0, 0.016, 0.41)
src = bpy.data.objects["GEO-body_male_realistic"]
for m in src.modifiers:
    if m.type == 'MULTIRES': m.levels = MULTIRES_LEVEL
bpy.context.view_layer.update()
mids = []
for s in "LR":
    e = bpy.data.objects["GEO-body_male_realistic.eye." + s]
    ev = e.evaluated_get(bpy.context.evaluated_depsgraph_get())
    pts = [e.matrix_world @ v.co for v in ev.to_mesh().vertices]
    mids.append(sum(pts, Vector()) / len(pts))
mid = (mids[0] + mids[1]) / 2
ev = src.evaluated_get(bpy.context.evaluated_depsgraph_get())
me = bpy.data.meshes.new_from_object(ev)
me.transform(src.matrix_world)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < CUT_Z], context='VERTS')
bm.to_mesh(me); bm.free()
ob = bpy.data.objects.new("face", me); bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob
d = ob.modifiers.new("d", 'DECIMATE'); d.ratio = TARGET_VERTS / len(me.vertices)
bpy.ops.object.modifier_apply(modifier="d")
tgt = Vector((EYE_TARGET_SCENE[0], -EYE_TARGET_SCENE[2], EYE_TARGET_SCENE[1]))
me.transform(Matrix.Translation(-mid)); me.transform(Matrix.Scale(SCALE, 4)); me.transform(Matrix.Translation(tgt))
for p in me.polygons: p.use_smooth = True
me.materials.clear()
for o in list(bpy.data.objects):
    if o is not ob: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_materials='NONE',
    export_texcoords=False, export_normals=True, export_attributes=False, export_cameras=False, export_lights=False, export_yup=True)
```

### Métricas

| Item | Valor |
| --- | --- |
| Bytes | 673.992 |
| Vértices | 24.104 |
| Triângulos | 47.873 |
| Atributos | POSITION, NORMAL (sem UV, materiais ou texturas) |
| Extensões | `KHR_mesh_quantization` (obrigatória) |

Bounding box (unidades de cena, após translação e escala do nó): x -1,09 a 1,09; y -1,08 a 0,54; z -0,62 a 0,61.

Quantização: posições int16 normalizadas com escala uniforme 1,0886 e translação no nó; `headModel.ts` converte para float32 e aplica a matriz do nó.

### Olhos

Os olhos do modelo (`eye.L/.R`, esferas de 0,0117 m de raio) não são exportados. Suas posições, já em unidades de cena, estão em `EYE_MODEL` (`facePoints.ts`): centros `(±0.1548, 0.016, 0.41)`, raio `0.055`. O globo procedural é desenhado nessa posição.

## Modelo 3D do notebook (`apps/web/public/models/notebook.glb`)

### Origem e licença

- Modelo: "Macbook Pro 13 inch 2020", de timblewee (https://sketchfab.com/timblewee).
- Licença: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), confirmada em `asset.extras` do `scene.gltf` (author, license, source, title).
- Página: https://sketchfab.com/3d-models/macbook-pro-13-inch-2020-efab224280fd4c3993c808107f7c0b38
- Download: cópia em https://github.com/yashrajbharti/Macbook-model-3d-animation, commit `6a0fb3b7aaccc0aeffd36ce3b624637f6f366189` (`scene.gltf` e `scene.bin`; texturas não baixadas).
- SHA-256: `scene.gltf` `6c103b1e941a7c5a2f13c846edb249eb10d6c14c11f6de85542f9d35b3b8c04a`; `scene.bin` `73281c44db18f6b191448e9d5475d0cb5002d7e7076487e062c727c3274e0266`.
- Modificado: sem texturas, animação e luzes; sem logotipo e letreiros de marca; materiais refeitos; grade dos alto-falantes, teclas e plástico simplificados (o deck não: a simplificação deformava a borda frontal); filete plano sobre o sulco do trackpad; tampa em nó próprio (`lid`, dobradiça na origem); tela com UV de 0 a 1.

### Texto de crédito (obrigatório)

> Modelo 3D: Macbook Pro 13 inch 2020 de timblewee, CC BY 4.0, modificado.

Aplicado no rodapé em `apps/web/src/labs/LabsFooter.tsx`, com os links do modelo e da licença, e gravado em `asset.copyright` do GLB.

### Imagem estática (`notebook-still.webp`, 1200 x 900)

Renderizada da própria cena (`labs/notebook/notebookScene.ts`) com a animação pausada e fundo transparente. Só é pedida quando o WebGL não roda. Refaça ao mudar modelo, luz ou enquadramento.

### Pipeline de preparo

Fora do repo, em pasta temporária: `@gltf-transform/core`, `extensions` e `functions` 4.5.1 e `meshoptimizer` 1.3.0 (`npm install --ignore-scripts`, `npm audit` sem achados). Sem Draco e sem meshopt no arquivo (CSP). Uso: `node prep.mjs <pasta com scene.gltf e scene.bin> notebook.glb`.

```js
// usage: node prep.mjs <dir with scene.gltf + scene.bin> <out.glb>
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { copyToDocument, dedup, joinPrimitives, prune, quantize, simplifyPrimitive, transformMesh, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const [, , inDir, out] = process.argv;
const json = JSON.parse(await readFile(join(inDir, 'scene.gltf'), 'utf8'));
// Embedded textures (wallpaper, touch bar capture) are dropped before loading: they are not downloaded at all.
delete json.images;
delete json.textures;
delete json.samplers;
delete json.animations;
for (const m of json.materials) delete m.pbrMetallicRoughness?.baseColorTexture;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const src = await io.readJSON({ json, resources: { 'scene.bin': new Uint8Array(await readFile(join(inDir, 'scene.bin'))) } });
await MeshoptSimplifier.ready;

/** Source mesh index to final material. Meshes not listed are dropped: Apple logo (5), "MacBook Pro" lettering (8),
 *  camera and caps-lock lights (6, 7), invisible lens glass (2), touch bar capture (16). */
const KEEP = {
  lid: { 0: 'bezel', 1: 'plastic', 3: 'screen', 4: 'aluminium' },
  base: { 9: 'aluminium', 10: 'plastic', 11: 'plastic', 12: 'legend', 13: 'plastic', 14: 'bezel', 15: 'legend', 17: 'plastic', 18: 'legend', 19: 'plastic' },
};
/** name: [linear base colour, metalness, roughness] */
const MATERIALS = {
  aluminium: [[0.23, 0.24, 0.26], 1, 0.36],
  plastic: [[0.005, 0.005, 0.006], 0, 0.7],
  bezel: [[0.003, 0.003, 0.003], 0, 0.18],
  legend: [[0.42, 0.42, 0.44], 0, 0.6],
  screen: [[0, 0, 0], 0, 0.3],
  groove: [[0.09, 0.095, 0.105], 1, 0.45],
};

/**
 * The trackpad outline in the source deck is a 0.2 mm groove: under a pixel on screen, it showed up as a dashed line.
 * A flat rounded-rectangle ring, 0.7 mm wide, covers it just above the deck and antialiases as one continuous line.
 */
function trackpadRing() {
  const [halfWidth, back, front, corner, half, y, steps] = [0.0671, 0.0207, 0.1001, 0.0022, 0.00035, 0.01069, 8];
  const loop = (grow) => {
    const r = corner + grow;
    // Corner centres with the angle each arc starts at, walking the outline once.
    return [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sz, quarter]) => {
      const cx = sx * (halfWidth - corner);
      const cz = sz > 0 ? front - corner : back + corner;
      return Array.from({ length: steps + 1 }, (_, i) => {
        const a = ((quarter + i / steps) * Math.PI) / 2;
        return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
      });
    });
  };
  const outer = loop(half);
  const inner = loop(-half);
  const n = outer.length;
  const indices = [];
  // Counter-clockwise seen from above, so the face that shows is the front one.
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    indices.push(i, n + j, j, i, n + i, n + j);
  }
  const buffer = src.getRoot().listBuffers()[0];
  const accessor = (array, type) => src.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  return src
    .createPrimitive()
    .setAttribute('POSITION', accessor(new Float32Array([...outer, ...inner].flat()), 'VEC3'))
    .setAttribute('NORMAL', accessor(new Float32Array(Array.from({ length: 2 * n }, () => [0, 1, 0]).flat()), 'VEC3'))
    .setIndices(accessor(new Uint32Array(indices), 'SCALAR'));
}

/** The speaker grille is ~2000 separate flat dots of up to 20 triangles each: one quad per dot looks the same. */
function flattenDots(prim) {
  const position = prim.getAttribute('POSITION');
  const normal = prim.getAttribute('NORMAL');
  const index = prim.getIndices().getArray();
  const ids = new Map();
  const at = (i) => {
    const key = position.getElement(i, []).map((v) => v.toFixed(5)).join();
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key);
  };
  const parent = [];
  const find = (x) => (parent[x] === undefined || parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => find(at(index[t + k])));
    parent[b] = a;
    parent[find(c)] = a;
  }
  const parts = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const k = find(at(index[t]));
    if (!parts.has(k)) parts.set(k, []);
    parts.get(k).push(index[t], index[t + 1], index[t + 2]);
  }
  const positions = [];
  const normals = [];
  const indices = [];
  const push = (p, n) => positions.push(...p) && normals.push(...n) && positions.length / 3 - 1;
  let dots = 0;
  for (const tris of parts.values()) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const i of tris) position.getElement(i, []).forEach((v, a) => ((min[a] = Math.min(min[a], v)), (max[a] = Math.max(max[a], v))));
    if (max[0] - min[0] < 0.001 && max[2] - min[2] < 0.001 && max[1] - min[1] < 0.0002) {
      dots++;
      const y = max[1];
      const [a, b, c, d] = [[min[0], y, min[2]], [min[0], y, max[2]], [max[0], y, max[2]], [max[0], y, min[2]]].map((p) => push(p, [0, 1, 0]));
      indices.push(a, b, c, a, c, d);
    } else {
      const map = new Map();
      for (const i of tris) {
        if (!map.has(i)) map.set(i, push(position.getElement(i, []), normal.getElement(i, [])));
        indices.push(map.get(i));
      }
    }
  }
  const accessor = (array, type) => src.createAccessor().setType(type).setArray(array).setBuffer(src.getRoot().listBuffers()[0]);
  prim.setAttribute('POSITION', accessor(new Float32Array(positions), 'VEC3'));
  prim.setAttribute('NORMAL', accessor(new Float32Array(normals), 'VEC3'));
  prim.setIndices(accessor(new Uint32Array(indices), 'SCALAR'));
  console.log('dots flattened', dots);
}

const root = src.getRoot();
const meshes = root.listMeshes();
const nodes = root.listNodes();
const lidNode = nodes.find((n) => n.getName() === 'Bevels_2');
const hinge = lidNode.getWorldTranslation();

const doc = new Document();
doc.createBuffer();
const materials = Object.fromEntries(
  Object.entries(MATERIALS).map(([name, [rgb, metal, rough]]) => [
    name,
    doc.createMaterial(name).setBaseColorFactor([...rgb, 1]).setMetallicFactor(metal).setRoughnessFactor(rough).setDoubleSided(true),
  ]),
);
const scene = doc.createScene('notebook');

for (const [group, table] of Object.entries(KEEP)) {
  const offset = group === 'lid' ? hinge : [0, 0, 0];
  const byMaterial = new Map();
  for (const node of nodes) {
    const mesh = node.getMesh();
    const index = mesh ? meshes.indexOf(mesh) : -1;
    const name = table[index];
    if (!name) continue;
    const m = [...node.getWorldMatrix()];
    for (let i = 0; i < 3; i++) m[12 + i] -= offset[i];
    // The screen is coplanar with its glass: lifted a hair towards the viewer (down, while closed).
    if (name === 'screen') m[13] -= 0.0005;
    transformMesh(mesh, m);
    for (const prim of mesh.listPrimitives()) {
      prim.setMaterial(null);
      for (const sem of prim.listSemantics()) {
        const keep = sem === 'POSITION' || sem === 'NORMAL' || (sem === 'TEXCOORD_0' && name === 'screen');
        if (!keep) prim.setAttribute(sem, null);
      }
      if (name !== 'screen') {
        if (index === 10) flattenDots(prim);
        weldPrimitive(prim);
        const tris = prim.getIndices().getCount() / 3;
        // The speaker holes and the keys are by far the heaviest meshes.
        // The deck is left whole: simplifying it bent the front lip and broke the trackpad outline.
        if (tris > 3000 && index !== 9) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0.2, error: 0.004 });
        console.log('mesh', index, tris, '->', prim.getIndices().getCount() / 3, prim.getAttribute('POSITION').getCount());
      }
      byMaterial.set(name, [...(byMaterial.get(name) ?? []), prim]);
    }
  }
  if (group === 'base') byMaterial.set('groove', [trackpadRing()]);
  const out = doc.createMesh(`${group}-mesh`);
  for (const [name, prims] of byMaterial) {
    let joined = prims.length > 1 ? joinPrimitives(prims) : prims[0];
    if (name === 'screen') {
      // The source UVs spill slightly past 0..1; the canvas texture needs them exact.
      const uv = joined.getAttribute('TEXCOORD_0');
      for (let i = 0; i < uv.getCount(); i++) uv.setElement(i, uv.getElement(i, []).map((v) => (v > 0.5 ? 1 : 0)));
    }
    const map = copyToDocument(doc, src, [joined]);
    out.addPrimitive(map.get(joined).setMaterial(materials[name]));
  }
  const pivot = doc.createNode(group).setTranslation(offset);
  pivot.addChild(doc.createNode(`${group}-geometry`).setMesh(out));
  scene.addChild(pivot);
}
// Everything in `doc` goes to one buffer.
const buffer = doc.getRoot().listBuffers()[0];
for (const a of doc.getRoot().listAccessors()) a.setBuffer(buffer);
await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 16 }));
for (const b of doc.getRoot().listBuffers().slice(1)) b.dispose();
doc.getRoot().getAsset().copyright = 'Macbook Pro 13 inch 2020 by timblewee (https://sketchfab.com/timblewee), CC-BY-4.0, modified';
await io.write(out, doc);

for (const mesh of doc.getRoot().listMeshes()) {
  for (const p of mesh.listPrimitives()) {
    console.log(mesh.getName(), p.getMaterial().getName(), 'tris', p.getIndices().getCount() / 3, 'verts', p.getAttribute('POSITION').getCount());
  }
}
console.log('hinge', hinge);
```

Resultado: 398.888 bytes, sem imagens, `KHR_mesh_quantization`.

## Fontes (redesign)

- `apps/web/public/fonts/hanken-grotesk-var-latin.woff2`: Hanken Grotesk variável, subset latin. Licença SIL OFL 1.1. Origem: Google Fonts (fonts.gstatic.com, v12), baixado em 2026-12-08.
- `apps/web/public/fonts/source-serif-4-var-latin.woff2`: Source Serif 4 variável (eixos opsz e wght), subset latin. Licença SIL OFL 1.1. Origem: Google Fonts (fonts.gstatic.com, v15), baixado em 2026-12-08.
- Hospedadas no próprio site: a CSP não tem `font-src`. Fallbacks com métricas ajustadas em `src/design/fonts.css`.
