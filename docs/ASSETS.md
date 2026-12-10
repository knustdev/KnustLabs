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

## Fontes (redesign)

- `apps/web/public/fonts/hanken-grotesk-var-latin.woff2`: Hanken Grotesk variável, subset latin. Licença SIL OFL 1.1. Origem: Google Fonts (fonts.gstatic.com, v12), baixado em 2026-12-08.
- `apps/web/public/fonts/source-serif-4-var-latin.woff2`: Source Serif 4 variável (eixos opsz e wght), subset latin. Licença SIL OFL 1.1. Origem: Google Fonts (fonts.gstatic.com, v15), baixado em 2026-12-08.
- Hospedadas no próprio site: a CSP não tem `font-src`. Fallbacks com métricas ajustadas em `src/design/fonts.css`.
