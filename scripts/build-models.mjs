// npm run models —— 把 scripts/models/src/ 下的 CC0 风格化模型（Kenney Nature Kit / Pirate Kit / Holiday Kit）
// 预处理成一个压缩后的 public/models/tripscape-kit.glb：
//   1. 展平节点变换，按材质把每个模型拆成两个部件：foliage（树叶/草，前端可按城市着色）与 base（其余部分，顶点色）；
//   2. 把材质颜色与 colormap 贴图颜色“烘焙”为顶点色（COLOR_0），去掉贴图、切线等无用数据；
//   3. 统一尺寸：高度归一为 1、底面中心在原点（原始宽高比保存在 node.extras.size）；
//   4. weld + reorder + quantize + EXT_meshopt_compression（meshoptimizer）压缩。
// 来源与许可见 scripts/models/src/LICENSE-kenney-*.txt 与 README“3D 模型署名”。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readdir, mkdir, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import sharp from 'sharp'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { weld, reorder, quantize, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'scripts/models/src')
const OUT = path.join(ROOT, 'public/models/tripscape-kit.glb')
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

const FOLIAGE = /leaf|leafs|grass|foliage/i
const toSRGB = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

async function loadTex(dir) {
  const f = path.join(dir, 'Textures/colormap.png')
  if (!existsSync(f)) return null
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}

function mul(m, v) {
  const [x, y, z] = v
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]
}
function mulN(m, v) {
  const [x, y, z] = v
  const r = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z]
  const l = Math.hypot(...r) || 1
  return r.map((c) => c / l)
}

/** 读取一个模型，返回 { foliage, base }，每部分为 { pos, nrm, col }（非索引三角形，线性空间颜色） */
async function bake(file, tex) {
  const doc = await io.read(file)
  const parts = { foliage: { pos: [], nrm: [], col: [] }, base: { pos: [], nrm: [], col: [] } }
  for (const scene of doc.getRoot().listScenes())
    scene.traverse((node) => {
      const mesh = node.getMesh()
      if (!mesh) return
      const M = node.getWorldMatrix()
      for (const prim of mesh.listPrimitives()) {
        const mat = prim.getMaterial()
        const bc = mat ? mat.getBaseColorFactor() : [1, 1, 1, 1]
        const hasTex = !!mat?.getBaseColorTexture() && tex
        const P = prim.getAttribute('POSITION')
        const N = prim.getAttribute('NORMAL')
        const UV = prim.getAttribute('TEXCOORD_0')
        const C = prim.getAttribute('COLOR_0')
        const idx = prim.getIndices()
        const count = idx ? idx.getCount() : P.getCount()
        const target = FOLIAGE.test(mat?.getName() ?? '') ? parts.foliage : parts.base
        const a = [], n = [], u = [], cc = []
        for (let i = 0; i < count; i++) {
          const k = idx ? idx.getScalar(i) : i
          target.pos.push(...mul(M, P.getElement(k, a)))
          target.nrm.push(...(N ? mulN(M, N.getElement(k, n)) : [0, 1, 0]))
          let col = [bc[0], bc[1], bc[2]]
          if (hasTex && UV) {
            const [s, t] = UV.getElement(k, u)
            const x = Math.min(tex.w - 1, Math.max(0, Math.floor(s * tex.w)))
            const y = Math.min(tex.h - 1, Math.max(0, Math.floor(t * tex.h)))
            const o = (y * tex.w + x) * 4
            col = [toLinear(tex.data[o] / 255) * bc[0], toLinear(tex.data[o + 1] / 255) * bc[1], toLinear(tex.data[o + 2] / 255) * bc[2]]
          }
          if (C) {
            const vc = C.getElement(k, cc)
            col = [col[0] * vc[0], col[1] * vc[1], col[2] * vc[2]]
          }
          target.col.push(...col)
        }
      }
    })
  return parts
}

function normalize(parts) {
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (const p of Object.values(parts))
    for (let i = 0; i < p.pos.length; i += 3)
      for (let j = 0; j < 3; j++) {
        min[j] = Math.min(min[j], p.pos[i + j])
        max[j] = Math.max(max[j], p.pos[i + j])
      }
  const h = max[1] - min[1] || 1
  const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2
  for (const p of Object.values(parts))
    for (let i = 0; i < p.pos.length; i += 3) {
      p.pos[i] = (p.pos[i] - cx) / h
      p.pos[i + 1] = (p.pos[i + 1] - min[1]) / h
      p.pos[i + 2] = (p.pos[i + 2] - cz) / h
    }
  return { w: (max[0] - min[0]) / h, d: (max[2] - min[2]) / h, h }
}

const out = new Document()
const buffer = out.createBuffer()
const material = out.createMaterial('kit').setRoughnessFactor(0.85).setMetallicFactor(0)
const scene = out.createScene('kit')
const kits = (await readdir(SRC, { withFileTypes: true })).filter((d) => d.isDirectory())
let n = 0
for (const kit of kits) {
  const dir = path.join(SRC, kit.name)
  const tex = await loadTex(dir)
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.glb')).sort()) {
    const name = `${kit.name}/${f.replace(/\.glb$/, '')}`
    const parts = await bake(path.join(dir, f), tex)
    const size = normalize(parts)
    const node = out.createNode(name).setExtras({ size, kit: kit.name, file: f })
    for (const [role, p] of Object.entries(parts)) {
      if (!p.pos.length) continue
      const prim = out
        .createPrimitive()
        .setMaterial(material)
        .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(p.pos)).setBuffer(buffer))
        .setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(new Float32Array(p.nrm)).setBuffer(buffer))
        .setAttribute('COLOR_0', out.createAccessor().setType('VEC3').setArray(new Float32Array(p.col)).setBuffer(buffer))
      const child = out.createNode(`${name}#${role}`).setMesh(out.createMesh(`${name}#${role}`).addPrimitive(prim))
      node.addChild(child)
    }
    scene.addChild(node)
    n++
  }
}
await out.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
out.createExtension(EXTMeshoptCompression).setRequired(true)
await mkdir(path.dirname(OUT), { recursive: true })
await io.write(OUT, out)
console.log(`${n} 个模型 → ${path.relative(ROOT, OUT)}（${((await stat(OUT)).size / 1024).toFixed(0)} KB）`)
void toSRGB
