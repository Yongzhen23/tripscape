// 沙盘的通用部件：白色圆角底座、地形（含岩石侧壁）、水体、建筑（实例化，夜间窗灯）、树木、船、路灯、铭牌
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HALF, WATER, type DioramaConfig, type Exclusion } from './config'
import { makeNoise, mulberry32, pickOne, range, hashStr, type Rng } from './util'
import { sceneState } from './state'

// ---------- 共享 uniform：夜间系数（0 白天 → 1 夜晚）与时间 ----------
export const shared = { uNight: { value: 0 }, uTime: { value: 0 } }

/** 建筑材质：按世界坐标生成窗格（窗格大小与楼高无关），夜间部分窗户亮起暖光 */
export function useBuildingMaterial(glass = '#6f8590', warm = '#ffc979') {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: false })
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = shared.uNight
      sh.uniforms.uGlass = { value: new THREE.Color(glass) }
      sh.uniforms.uWarm = { value: new THREE.Color(warm) }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nvarying float vSeed;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          mat4 tsIm = mat4(1.0);
          #ifdef USE_INSTANCING
            tsIm = instanceMatrix;
            vSeed = float(gl_InstanceID);
          #else
            vSeed = 0.0;
          #endif
          vWPos = (modelMatrix * tsIm * vec4(transformed, 1.0)).xyz;
          vWNrm = normalize(mat3(modelMatrix * tsIm) * objectNormal);`,
        )
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;\nuniform vec3 uGlass;\nuniform vec3 uWarm;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\nvarying float vSeed;\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }\nfloat winMask = 0.0; float winLit = 0.0;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (abs(vWNrm.y) < 0.4) {
            vec3 t = normalize(vec3(-vWNrm.z, 0.0, vWNrm.x));
            float u = dot(vWPos, t) / 0.055;
            float v = (vWPos.y - 0.02) / 0.068;
            vec2 cell = floor(vec2(u, v));
            vec2 f = fract(vec2(u, v));
            float inWin = step(0.28, f.x) * step(f.x, 0.72) * step(0.3, f.y) * step(f.y, 0.78);
            winMask = inWin;
            winLit = step(0.42, h21(cell + vSeed * 3.17));
            diffuseColor.rgb = mix(diffuseColor.rgb, uGlass, winMask * 0.55);
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += uWarm * winMask * winLit * uNight * 1.6;`,
        )
    }
    return m
  }, [glass, warm])
}

/** 发光材质（路灯、地标夜景灯）：白天普通颜色，夜间自发光 */
export function useGlowMaterial(color: string, glow: string, strength = 2.2) {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: new THREE.Color(glow), emissiveIntensity: 0 })
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = shared.uNight
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance = emissive * uNight * ${strength.toFixed(2)};`)
    }
    return m
  }, [color, glow, strength])
}

// ---------- 底座 ----------
export function Base() {
  return (
    <group>
      <RoundedBox args={[HALF * 2 + 0.7, 0.9, HALF * 2 + 0.7]} radius={0.28} smoothness={4} position={[0, -0.45, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#f1efe9" roughness={0.55} />
      </RoundedBox>
      {/* 底座顶面的细凹槽，像模型展台的压边 */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[HALF * 2 + 0.36, HALF * 2 + 0.36]} />
        <meshStandardMaterial color="#e7e4dc" roughness={0.7} />
      </mesh>
    </group>
  )
}

/** 底座正面铭牌：中文名 + 英文名（Canvas 纹理，本地字体，不请求外部资源） */
export function Plaque({ name, en }: { name: string; en: string }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 2048
    c.height = 200
    const g = c.getContext('2d')!
    g.fillStyle = '#f1efe9'
    g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = '#3c403d'
    g.textBaseline = 'middle'
    g.font = '500 104px "Noto Serif SC", "Source Han Serif SC", serif'
    g.fillText(name, 60, 104)
    const w = g.measureText(name).width
    g.font = '500 54px "Barlow Condensed", sans-serif'
    g.fillStyle = '#7a7f7b'
    const enText = en.toUpperCase().split('').join(String.fromCharCode(8202))
    g.fillText(enText, 60 + w + 44, 110)
    g.fillText('TRIPSCAPE', c.width - 60 - g.measureText('TRIPSCAPE').width, 110)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [name, en])
  return (
    <mesh position={[0, -0.45, HALF + 0.352]}>
      <planeGeometry args={[6.4, 0.625]} />
      <meshStandardMaterial map={tex} roughness={0.7} transparent />
    </mesh>
  )
}

// ---------- 地形 ----------
/** 岩层：按高度分成水平条带（少量噪声让边界不呆板） */
function strata(cliff: string[], y: number, n: number) {
  const k = Math.floor(y * 3.2 + n * 0.12 + 10) % cliff.length
  return cliff[k]
}

export function Terrain({ cfg, segments }: { cfg: DioramaConfig; segments: number }) {
  const geo = useMemo(() => {
    const N = segments
    const noise = makeNoise(hashStr(cfg.slug) + 7)
    const top = new THREE.PlaneGeometry(HALF * 2, HALF * 2, N, N)
    top.rotateX(-Math.PI / 2)
    const pos0 = top.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos0.count; i++) pos0.setY(i, cfg.height(pos0.getX(i), pos0.getZ(i)))
    // 逐面着色（非索引几何）：每个三角面按面心高度与坡度取一个颜色，得到清晰的低多边形岩层
    const flat = top.toNonIndexed()
    top.dispose()
    const pos = flat.attributes.position as THREE.BufferAttribute
    const colors = new Float32Array(pos.count * 3)
    const col = new THREE.Color()
    const c1 = new THREE.Color(cfg.colors.land)
    const c2 = new THREE.Color(cfg.colors.land2)
    const sea = new THREE.Color(cfg.colors.seabed)
    const snow = new THREE.Color('#f4f3ef')
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), nrm = new THREE.Vector3()
    for (let f = 0; f < pos.count; f += 3) {
      va.fromBufferAttribute(pos, f)
      vb.fromBufferAttribute(pos, f + 1)
      vc.fromBufferAttribute(pos, f + 2)
      const x = (va.x + vb.x + vc.x) / 3, y = (va.y + vb.y + vc.y) / 3, z = (va.z + vb.z + vc.z) / 3
      nrm.subVectors(vc, vb).cross(vb.clone().sub(va)).normalize()
      const steep = 1 - Math.abs(nrm.y)
      const nn = noise(x * 2.2, z * 2.2)
      if (y < WATER - 0.03) col.copy(sea).multiplyScalar(0.92 + 0.08 * nn)
      else if (y < WATER + 0.045 && steep < 0.5 && cfg.isWater !== undefined && cfg.slug !== 'beijing') col.set('#e2d3ae').multiplyScalar(0.96 + 0.06 * nn)
      else if (steep > 0.55) col.set(strata(cfg.colors.cliff, y, nn)).multiplyScalar(0.95 + 0.08 * nn)
      else {
        col.copy(c1).lerp(c2, 0.5 + 0.5 * noise(x * 0.9 + 4, z * 0.9))
        if (cfg.snow && y > 1.55) col.lerp(snow, Math.min(1, (y - 1.55) * 2.5))
        else if (steep > 0.3) col.lerp(new THREE.Color(strata(cfg.colors.cliff, y, nn)), (steep - 0.3) / 0.25)
        col.multiplyScalar(0.97 + 0.05 * nn)
      }
      for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (f + k) * 3)
    }
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    flat.computeVertexNormals()
    const e = (HALF * 2) / N
    void e

    // 侧壁：四边从地形边缘向下到底座顶面，按高度分层着色（像切开的地层）
    const rows = 10
    const sidePos: number[] = []
    const sideCol: number[] = []
    const idx: number[] = []
    let base = 0
    const edges: [number, number, number, number][] = [
      [-HALF, HALF, HALF, HALF],
      [HALF, HALF, HALF, -HALF],
      [HALF, -HALF, -HALF, -HALF],
      [-HALF, -HALF, -HALF, HALF],
    ]
    for (const [x0, z0, x1, z1] of edges) {
      for (let i = 0; i <= N; i++) {
        const t = i / N
        const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t
        const h = cfg.height(x, z)
        for (let r = 0; r <= rows; r++) {
          const y = (h * r) / rows
          const jitter = r > 0 && r < rows ? noise(x * 3 + r, z * 3) * 0.03 : 0
          const nx = x0 === x1 ? Math.sign(x0) * jitter : 0
          const nz = z0 === z1 ? Math.sign(z0) * jitter : 0
          sidePos.push(x + nx, y, z + nz)
          const nn = noise(x * 2 + 9, y * 4)
          col.set(y > WATER - 0.02 || h > WATER ? strata(cfg.colors.cliff, y, nn) : cfg.colors.seabed)
          col.multiplyScalar(0.88 + 0.1 * nn - (1 - y / Math.max(h, 0.01)) * 0.08)
          sideCol.push(col.r, col.g, col.b)
        }
      }
      for (let i = 0; i < N; i++)
        for (let r = 0; r < rows; r++) {
          const a = base + i * (rows + 1) + r
          const b = a + rows + 1
          idx.push(a, b, a + 1, b, b + 1, a + 1)
        }
      base += (N + 1) * (rows + 1)
    }
    const side = new THREE.BufferGeometry()
    side.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3))
    side.setAttribute('color', new THREE.Float32BufferAttribute(sideCol, 3))
    side.setIndex(idx)
    const sideFlat = side.toNonIndexed()
    const sp = sideFlat.attributes.position as THREE.BufferAttribute
    const sc = new Float32Array(sp.count * 3)
    for (let f = 0; f < sp.count; f += 3) {
      const y = (sp.getY(f) + sp.getY(f + 1) + sp.getY(f + 2)) / 3
      const x = (sp.getX(f) + sp.getX(f + 1) + sp.getX(f + 2)) / 3
      const z = (sp.getZ(f) + sp.getZ(f + 1) + sp.getZ(f + 2)) / 3
      const nn = noise(x * 2 + 9, y * 4)
      const h = cfg.height(Math.max(-HALF, Math.min(HALF, x)), Math.max(-HALF, Math.min(HALF, z)))
      col.set(h > WATER - 0.02 ? strata(cfg.colors.cliff, y, nn) : cfg.colors.seabed)
      col.multiplyScalar(0.86 + 0.1 * nn + Math.min(1, y / Math.max(h, 0.01)) * 0.06)
      for (let k = 0; k < 3; k++) sc.set([col.r, col.g, col.b], (f + k) * 3)
    }
    sideFlat.setAttribute('color', new THREE.BufferAttribute(sc, 3))
    sideFlat.computeVertexNormals()
    side.dispose()
    return { top: flat, side: sideFlat }
  }, [cfg, segments])
  return (
    <group>
      <mesh geometry={geo.top} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} />
      </mesh>
      <mesh geometry={geo.side} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ---------- 水体：浅水到深水的颜色渐变（按地形深度）、岸边泡沫、轻微波动 ----------
export function Water({ cfg, animate }: { cfg: DioramaConfig; animate: boolean }) {
  // 把“水面到地形的深度”烘焙成 128×128 纹理，供着色器取样
  const depthTex = useMemo(() => {
    const N = 128
    const data = new Uint8Array(N * N * 4)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = -HALF + ((i + 0.5) / N) * HALF * 2
        const z = -HALF + ((j + 0.5) / N) * HALF * 2
        const d = Math.min(1, Math.max(0, (WATER - cfg.height(x, z)) / 0.4))
        const o = (j * N + i) * 4
        data[o] = Math.round(d * 255)
        data[o + 3] = 255
      }
    const t = new THREE.DataTexture(data, N, N)
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }, [cfg])
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.14,
      metalness: 0,
      transparent: true,
      opacity: 0.9,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      flatShading: true,
    })
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = shared.uTime
      sh.uniforms.uNight = shared.uNight
      sh.uniforms.uDepth = { value: depthTex }
      sh.uniforms.uShallow = { value: new THREE.Color(cfg.colors.water).lerp(new THREE.Color('#9fd3cf'), 0.55) }
      sh.uniforms.uDeep = { value: new THREE.Color(cfg.colors.waterDeep) }
      sh.uniforms.uMid = { value: new THREE.Color(cfg.colors.water) }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec2 vWUv;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vWUv = uv;
          transformed.z += (sin(position.x * 3.1 + uTime * 0.9) * 0.01 + sin(position.y * 2.3 - uTime * 0.7) * 0.008);`,
        )
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uNight;\nuniform sampler2D uDepth;\nuniform vec3 uShallow;\nuniform vec3 uMid;\nuniform vec3 uDeep;\nvarying vec2 vWUv;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float dep = texture2D(uDepth, vec2(vWUv.x, 1.0 - vWUv.y)).r;
          vec3 wc = mix(uShallow, uMid, smoothstep(0.0, 0.25, dep));
          wc = mix(wc, uDeep, smoothstep(0.3, 0.9, dep));
          float ripple = sin(vWUv.x * 140.0 + uTime * 1.6) * sin(vWUv.y * 120.0 - uTime * 1.2);
          float foam = (1.0 - smoothstep(0.0, 0.07 + ripple * 0.02, dep)) * step(0.001, dep);
          wc = mix(wc, vec3(0.97, 0.98, 0.97), foam * 0.85 * (1.0 - uNight * 0.6));
          diffuseColor.rgb = wc;
          diffuseColor.a = mix(0.72, 0.95, smoothstep(0.0, 0.5, dep)) + foam * 0.1;`,
        )
    }
    return m
  }, [cfg.colors.water, cfg.colors.waterDeep, depthTex])
  const side = useMemo(() => new THREE.MeshStandardMaterial({ color: cfg.colors.waterDeep, roughness: 0.2, transparent: true, opacity: 0.78, depthWrite: false }), [cfg.colors.waterDeep])
  useFrame((_, dt) => {
    if (animate) shared.uTime.value += dt
  })
  const s = HALF * 2 - 0.004
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER, 0]} material={mat} receiveShadow renderOrder={2}>
        <planeGeometry args={[s, s, 64, 64]} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} rotation={[0, (k * Math.PI) / 2, 0]} position={[Math.sin((k * Math.PI) / 2) * (s / 2), WATER / 2, Math.cos((k * Math.PI) / 2) * (s / 2)]} material={side} renderOrder={1}>
          <planeGeometry args={[s, WATER]} />
        </mesh>
      ))}
    </group>
  )
}

// ---------- 建筑 ----------
export interface Lot {
  x: number
  z: number
  y: number
  w: number
  d: number
  h: number
  rot: number
  wall: string
  roof: string
  roofKind: 'pitched' | 'flat' | 'dome'
}

const excluded = (x: number, z: number, ex: Exclusion[]) => ex.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < e.r * e.r)

/** 在地形上挑选建筑用地：陆地、坡度小、避开地标；离城市中心越近越密、越高 */
export function planLots(cfg: DioramaConfig, scale: number): Lot[] {
  const r = mulberry32(hashStr(cfg.slug) + 11)
  const noise = makeNoise(hashStr(cfg.slug) + 3)
  const lots: Lot[] = []
  if (cfg.density <= 0) return lots
  const step = 0.3 / Math.sqrt(scale)
  const ca = Math.cos(cfg.gridAngle), sa = Math.sin(cfg.gridAngle)
  for (let gx = -HALF + 0.3; gx < HALF - 0.2; gx += step)
    for (let gz = -HALF + 0.3; gz < HALF - 0.2; gz += step) {
      // 网格按城市方向旋转，形成街区
      const x = gx * ca - gz * sa + range(r, -0.03, 0.03)
      const z = gx * sa + gz * ca + range(r, -0.03, 0.03)
      if (Math.abs(x) > HALF - 0.25 || Math.abs(z) > HALF - 0.25) continue
      // 街道：每隔几格留空
      const cellX = Math.round(gx / step), cellZ = Math.round(gz / step)
      if (cellX % 4 === 0 || cellZ % 5 === 0) continue
      const y = cfg.height(x, z)
      if (y < WATER + 0.08) continue
      const e = 0.12
      const slope = Math.abs(cfg.height(x + e, z) - cfg.height(x - e, z)) + Math.abs(cfg.height(x, z + e) - cfg.height(x, z - e))
      if (slope > 0.09) continue
      if (y > 1.3 && cfg.mountains) continue
      if (excluded(x, z, cfg.exclusions)) continue
      const dc = Math.hypot(x - cfg.center.x, z - cfg.center.z)
      const p = cfg.density * (0.92 - dc * 0.085) + noise(x * 0.8, z * 0.8) * 0.25
      if (r() > p) continue
      const tower = cfg.towers > 0 && dc < 2.4 && r() < cfg.towers * (1 - dc / 2.4) * 0.6
      const w = tower ? range(r, 0.16, 0.26) : range(r, 0.13, 0.24)
      const d = tower ? range(r, 0.16, 0.26) : range(r, 0.12, 0.22)
      const h = tower ? range(r, 0.6, 1.6) * (0.6 + 0.4 * cfg.towers) : range(r, 0.1, 0.26)
      const flat = tower || cfg.roofStyle === 'flat' || (cfg.roofStyle === 'mixed' && r() < 0.45)
      lots.push({
        x, z, y, w, d, h,
        rot: cfg.gridAngle,
        wall: tower ? pickOne(r, ['#cfd6d8', '#b9c4c8', '#dfe2e0', '#a9b6bb']) : pickOne(r, cfg.walls),
        roof: pickOne(r, cfg.roofs),
        roofKind: flat ? 'flat' : 'pitched',
      })
    }
  return lots
}

const tmpM = new THREE.Matrix4()
const tmpQ = new THREE.Quaternion()
const tmpS = new THREE.Vector3()
const tmpP = new THREE.Vector3()
const tmpC = new THREE.Color()
const Y = new THREE.Vector3(0, 1, 0)

export function Buildings({ lots, shadows }: { lots: Lot[]; shadows: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null)
  const roof = useRef<THREE.InstancedMesh>(null)
  const flatRoof = useRef<THREE.InstancedMesh>(null)
  const mat = useBuildingMaterial()
  const pitched = lots.filter((l) => l.roofKind === 'pitched')
  const flats = lots.filter((l) => l.roofKind === 'flat')
  useLayoutEffect(() => {
    lots.forEach((l, i) => {
      tmpQ.setFromAxisAngle(Y, l.rot)
      tmpP.set(l.x, l.y - 0.04 + (l.h + 0.04) / 2, l.z)
      tmpS.set(l.w, l.h + 0.04, l.d)
      body.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS))
      body.current!.setColorAt(i, tmpC.set(l.wall))
    })
    pitched.forEach((l, i) => {
      tmpQ.setFromAxisAngle(Y, l.rot + Math.PI / 4)
      const rh = Math.min(l.w, l.d) * 0.55
      tmpP.set(l.x, l.y + l.h + rh / 2, l.z)
      tmpS.set(l.w * 0.74, rh, l.d * 0.74)
      roof.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS))
      roof.current!.setColorAt(i, tmpC.set(l.roof))
    })
    flats.forEach((l, i) => {
      tmpQ.setFromAxisAngle(Y, l.rot)
      tmpP.set(l.x, l.y + l.h + 0.008, l.z)
      tmpS.set(l.w * 0.82, 0.016, l.d * 0.82)
      flatRoof.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS))
      flatRoof.current!.setColorAt(i, tmpC.set(l.wall).multiplyScalar(0.9))
    })
    for (const m of [body.current, roof.current, flatRoof.current]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [lots, pitched, flats])
  if (!lots.length) return null
  return (
    <group>
      <instancedMesh ref={body} args={[undefined, mat, lots.length]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      {pitched.length > 0 && (
        <instancedMesh ref={roof} args={[undefined, undefined, pitched.length]} castShadow={shadows} receiveShadow>
          <coneGeometry args={[0.7071, 1, 4]} />
          <meshStandardMaterial roughness={0.8} flatShading />
        </instancedMesh>
      )}
      {flats.length > 0 && (
        <instancedMesh ref={flatRoof} args={[undefined, undefined, flats.length]} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.9} />
        </instancedMesh>
      )}
    </group>
  )
}

// ---------- 树木 ----------
export interface TreeSpot {
  x: number
  y: number
  z: number
  s: number
  color: string
}
export function planTrees(cfg: DioramaConfig, lots: Lot[], scale: number): TreeSpot[] {
  const r = mulberry32(hashStr(cfg.slug) + 29)
  const noise = makeNoise(hashStr(cfg.slug) + 5)
  const out: TreeSpot[] = []
  const tries = Math.round(900 * cfg.trees.density * scale)
  for (let i = 0; i < tries; i++) {
    const x = range(r, -HALF + 0.15, HALF - 0.15)
    const z = range(r, -HALF + 0.15, HALF - 0.15)
    const y = cfg.height(x, z)
    if (y < WATER + 0.05) continue
    if (cfg.snow && y > 1.5) continue
    const e = 0.1
    const slope = Math.abs(cfg.height(x + e, z) - cfg.height(x - e, z)) + Math.abs(cfg.height(x, z + e) - cfg.height(x, z - e))
    if (slope > 0.5) continue
    if (noise(x * 0.7, z * 0.7) < -0.05 && r() < 0.7) continue
    if (excluded(x, z, cfg.exclusions)) continue
    if (lots.some((l) => Math.abs(l.x - x) < l.w * 0.7 + 0.05 && Math.abs(l.z - z) < l.d * 0.7 + 0.05)) continue
    out.push({ x, y, z, s: range(r, 0.7, 1.25), color: pickOne(r, cfg.trees.colors) })
  }
  return out
}

export function Trees({ spots, kind, shadows }: { spots: TreeSpot[]; kind: DioramaConfig['trees']['kind']; shadows: boolean }) {
  const crown = useRef<THREE.InstancedMesh>(null)
  const trunk = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach((t, i) => {
      const s = t.s
      tmpQ.setFromAxisAngle(Y, (i * 2.399) % (Math.PI * 2))
      if (kind === 'conifer') {
        tmpP.set(t.x, t.y + 0.04 * s + 0.11 * s, t.z)
        tmpS.set(0.09 * s, 0.24 * s, 0.09 * s)
      } else if (kind === 'palm') {
        tmpP.set(t.x, t.y + 0.2 * s, t.z)
        tmpS.set(0.13 * s, 0.035 * s, 0.13 * s)
      } else if (kind === 'pine') {
        tmpP.set(t.x, t.y + 0.17 * s, t.z)
        tmpS.set(0.12 * s, 0.045 * s, 0.12 * s)
      } else {
        tmpP.set(t.x, t.y + 0.09 * s, t.z)
        tmpS.set(0.075 * s, 0.07 * s, 0.075 * s)
      }
      crown.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS))
      crown.current!.setColorAt(i, tmpC.set(t.color))
      const th = kind === 'palm' ? 0.2 : kind === 'pine' ? 0.16 : 0.06
      tmpP.set(t.x, t.y + (th * s) / 2, t.z)
      tmpS.set(1, th * s, 1)
      trunk.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS))
    })
    for (const m of [crown.current, trunk.current]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [spots, kind])
  if (!spots.length) return null
  return (
    <group>
      <instancedMesh ref={crown} args={[undefined, undefined, spots.length]} castShadow={shadows}>
        {kind === 'conifer' ? <coneGeometry args={[1, 1, 6]} /> : kind === 'palm' ? <coneGeometry args={[1, 1, 7, 1, true]} /> : kind === 'pine' ? <sphereGeometry args={[1, 7, 4]} /> : <icosahedronGeometry args={[1, 0]} />}
        <meshStandardMaterial roughness={0.9} flatShading side={kind === 'palm' ? THREE.DoubleSide : THREE.FrontSide} />
      </instancedMesh>
      <instancedMesh ref={trunk} args={[undefined, undefined, spots.length]}>
        <cylinderGeometry args={[0.008, 0.012, 1, 5]} />
        <meshStandardMaterial color="#6d5a48" roughness={1} />
      </instancedMesh>
    </group>
  )
}

// ---------- 船 ----------
export function Boats({ cfg, count, animate }: { cfg: DioramaConfig; count: number; animate: boolean }) {
  const spots = useMemo(() => {
    const r: Rng = mulberry32(hashStr(cfg.slug) + 41)
    const out: { x: number; z: number; rot: number; sail: boolean; s: number }[] = []
    for (let i = 0; i < 400 && out.length < count; i++) {
      const x = range(r, -HALF + 0.6, HALF - 0.6)
      const z = range(r, -HALF + 0.6, HALF - 0.6)
      // 离岸有一定距离的水面
      if (![0, 0.35, -0.35].every((o) => cfg.height(x + o, z + o) < WATER - 0.08 && cfg.height(x - o, z + o) < WATER - 0.08)) continue
      if (out.some((b) => Math.hypot(b.x - x, b.z - z) < 0.9)) continue
      out.push({ x, z, rot: range(r, 0, Math.PI * 2), sail: r() < 0.6, s: range(r, 0.8, 1.2) })
    }
    return out
  }, [cfg, count])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    if (!animate) return
    refs.current.forEach((g, i) => {
      if (!g) return
      g.position.y = WATER + 0.01 + Math.sin(clock.elapsedTime * 1.3 + i) * 0.008
      g.rotation.z = Math.sin(clock.elapsedTime * 1.1 + i * 2) * 0.04
    })
  })
  const hullMat = useGlowMaterial('#f5f2ea', '#ffd27f', 0.5)
  return (
    <group>
      {spots.map((b, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} position={[b.x, WATER + 0.01, b.z]} rotation={[0, b.rot, 0]} scale={b.s}>
          <mesh castShadow material={hullMat} scale={[0.3, 0.05, 0.09]}>
            <boxGeometry />
          </mesh>
          <mesh position={[0.1, 0.03, 0]} scale={[0.04, 0.025, 0.06]} castShadow>
            <boxGeometry />
            <meshStandardMaterial color="#8b6a4f" />
          </mesh>
          {b.sail && (
            <>
              <mesh position={[-0.02, 0.2, 0]} castShadow>
                <cylinderGeometry args={[0.004, 0.004, 0.36, 4]} />
                <meshStandardMaterial color="#6d5a48" />
              </mesh>
              <mesh position={[0.045, 0.2, 0]} rotation={[0, 0, 0]} castShadow>
                <coneGeometry args={[0.07, 0.3, 3]} />
                <meshStandardMaterial color="#fbfaf6" roughness={0.7} flatShading />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  )
}

/** 路灯：沿建筑群随机放置的小发光点，夜间亮起 */
export function Lamps({ lots, max = 70 }: { lots: Lot[]; max?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const pts = useMemo(() => lots.filter((_, i) => i % 3 === 0).slice(0, max), [lots, max])
  const mat = useGlowMaterial('#d9d4c8', '#ffcf7a', 3)
  useLayoutEffect(() => {
    pts.forEach((l, i) => {
      tmpP.set(l.x + l.w * 0.8, l.y + 0.05, l.z + l.d * 0.8)
      ref.current!.setMatrixAt(i, tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(0.018, 0.018, 0.018)))
    })
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true
      ref.current.computeBoundingSphere()
    }
  }, [pts])
  if (!pts.length) return null
  return (
    <instancedMesh ref={ref} args={[undefined, mat, pts.length]}>
      <sphereGeometry args={[1, 6, 4]} />
    </instancedMesh>
  )
}

export { sceneState }
