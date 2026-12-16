// 地球仪背景布景：银河星空 + 太阳、水星、金星、月球、火星、木星、土星、天王星、海王星。只求构图，不按真实比例与距离。
// 天体按默认镜头的画面坐标摆放在地球周围的空白处（左上月球与土星、左下木星与金星、右上火星、右下海王星），避开左侧标题与筛选；
// 太阳在镜头身后偏左上，所以默认视角里地球大半被照亮；拖到背面能看到太阳、水星与天王星。
// 自动慢转表示地球自转：天空（星空、天体、太阳方向）随镜头一起绕地轴转，构图保持不变；用户拖拽时背景随视角自然变化。
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { glowTexture } from './earthMaterials'

export type BodyId = 'sun' | 'mercury' | 'venus' | 'moon' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'

const T = '/textures/solar/'
export const BODY_INFO: Record<BodyId, { zh: string; en: string; tex: string; texLow?: string; spin: number; tilt?: number }> = {
  sun: { zh: '太阳', en: 'Sun', tex: 'sun-2k.jpg', spin: 0.01 },
  mercury: { zh: '水星', en: 'Mercury', tex: 'mercury-2k.jpg', spin: 0.02 },
  venus: { zh: '金星', en: 'Venus', tex: 'venus-2k.jpg', spin: -0.012 },
  moon: { zh: '月球', en: 'Moon', tex: 'moon-2k.jpg', texLow: 'moon-1k.jpg', spin: 0.008 },
  mars: { zh: '火星', en: 'Mars', tex: 'mars-2k.jpg', spin: 0.04, tilt: 0.44 },
  jupiter: { zh: '木星', en: 'Jupiter', tex: 'jupiter-2k.jpg', spin: 0.07, tilt: 0.05 },
  saturn: { zh: '土星', en: 'Saturn', tex: 'saturn-2k.jpg', spin: 0.06 },
  uranus: { zh: '天王星', en: 'Uranus', tex: 'uranus-2k.jpg', spin: 0.03, tilt: 1.71 },
  neptune: { zh: '海王星', en: 'Neptune', tex: 'neptune-2k.jpg', spin: 0.035, tilt: 0.49 },
}
export const BODY_IDS = Object.keys(BODY_INFO) as BodyId[]

export interface Placed {
  pos: THREE.Vector3
  r: number
  /** 土星光环朝向 */
  quat?: THREE.Quaternion
}
export interface SolarLayout {
  sunDir: THREE.Vector3
  bodies: Record<BodyId, Placed>
  /** 银河贴图朝向：银道面斜穿默认画面的左上方 */
  starQuat: THREE.Quaternion
}

/** 天空绕地轴的转角（自动慢转时与镜头同步增加） */
export type SkyRef = RefObject<{ angle: number }>

const Y = new THREE.Vector3(0, 1, 0)
const TAN_HALF_FOV = Math.tan((16 * Math.PI) / 180)

/** 天体在当前天空转角下的世界坐标 */
export function bodyWorld(p: Placed, angle: number, out = new THREE.Vector3()) {
  return out.copy(p.pos).applyAxisAngle(Y, angle)
}

/**
 * 按画面位置摆放天体。fx/fy 为画布宽高比例（0–1，可超出画面＝转动后才看到），dist 为离镜头的距离，
 * rf 为半径占画布高度的比例。shift 与 ViewShift 一致：地球在画面中右移 shift 个画宽。
 */
export function layoutSolar(camPos: THREE.Vector3, aspect: number, shift: number): SolarLayout {
  const d = camPos.clone().normalize()
  const forward = d.clone().negate()
  const up = Y.clone().addScaledVector(d, -d.y).normalize()
  const right = new THREE.Vector3().crossVectors(forward, up).normalize()
  const wide = aspect > 1.15
  const s = wide ? shift : 0
  const place = (fx: number, fy: number, dist: number, rf: number): Placed => {
    const nx = (fx - 0.5 - s) * 2
    const ny = (0.5 - fy) * 2
    const pos = camPos
      .clone()
      .addScaledVector(forward, dist)
      .addScaledVector(right, nx * TAN_HALF_FOV * aspect * dist)
      .addScaledVector(up, ny * TAN_HALF_FOV * dist)
    return { pos, r: rf * 2 * TAN_HALF_FOV * dist }
  }
  const sunDir = d.clone().multiplyScalar(0.72).addScaledVector(right, -0.5).addScaledVector(up, 0.45).normalize()
  const sunPos = sunDir.clone().multiplyScalar(160)
  // 宽屏：地球在右侧（画面 x≈0.67，半径约 0.46 画高），左侧 0.05–0.36 × 0.34–0.68 是标题与筛选
  const bodies = (
    wide
      ? {
          moon: place(0.335, 0.2, 16, 0.068),
          saturn: place(0.15, 0.17, 60, 0.03),
          jupiter: place(0.13, 0.84, 70, 0.05),
          venus: place(0.37, 0.9, 34, 0.02),
          mars: place(0.935, 0.14, 45, 0.024),
          neptune: place(0.955, 0.86, 120, 0.018),
          uranus: place(1.7, 0.3, 110, 0.02),
        }
      : {
          moon: place(0.12, 0.1, 16, 0.06),
          saturn: place(0.87, 0.1, 60, 0.03),
          jupiter: place(0.1, 0.9, 70, 0.045),
          mars: place(0.9, 0.9, 45, 0.025),
          venus: place(1.6, 0.6, 34, 0.02),
          neptune: place(-0.7, 0.62, 120, 0.018),
          uranus: place(2.2, 0.3, 110, 0.02),
        }
  ) as Record<Exclude<BodyId, 'sun' | 'mercury'>, Placed>
  const all = {
    ...bodies,
    sun: { pos: sunPos, r: 7 },
    mercury: { pos: sunPos.clone().multiplyScalar(0.7).addScaledVector(right, -14).addScaledVector(up, -4), r: 0.8 },
  } as Record<BodyId, Placed>
  // 土星光环：从默认镜头看约 30° 的开口，再侧倾一点
  const toCam = camPos.clone().sub(all.saturn.pos).normalize()
  const n = up.clone().multiplyScalar(Math.cos(0.52)).addScaledVector(toCam, Math.sin(0.52)).normalize()
  n.applyAxisAngle(toCam, -0.38)
  all.saturn.quat = new THREE.Quaternion().setFromUnitVectors(Y, n)

  // 银河：贴图的银道面在球的赤道（局部 y=0），银心在局部 +x。
  // 让银道面经过画面左上方并向右下斜穿，银心落在左上方附近（多在地球背后与左上空白处露出）。
  // 银心约在画面 (0.22, 0.15)，银河带向右下经标题上方、从地球背后穿过
  const core = forward.clone().addScaledVector(up, 0.2).addScaledVector(right, -0.45).normalize()
  const tilt = (-28 * Math.PI) / 180
  const along = right.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt))
  const plane = new THREE.Vector3().crossVectors(core, along).normalize()
  const x = core.clone().addScaledVector(plane, -core.dot(plane)).normalize()
  const z = new THREE.Vector3().crossVectors(x, plane)
  const starQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, plane, z))
  return { sunDir, bodies: all, starQuat }
}

/** 聚焦某天体时的镜头位置：从迎光一侧斜看，土星退远一些以容下光环 */
export function viewFor(id: BodyId, pos: THREE.Vector3, r: number, from: THREE.Vector3, sunPos: THREE.Vector3) {
  const toCam = from.clone().sub(pos).normalize()
  const dir = id === 'sun' ? toCam : toCam.addScaledVector(sunPos.clone().sub(pos).normalize(), 0.9).normalize()
  const k = id === 'saturn' ? 9.5 : id === 'sun' ? 6 : 4.4
  return pos.clone().addScaledVector(dir, r * k)
}

/** 非阻塞贴图：延时加载，不触发 Suspense；卸载时释放 */
export function useLazyTexture(url: string | null, srgb = true, delay = 0, aniso = 4) {
  const gl = useThree((s) => s.gl)
  const [tex, setTex] = useState<{ url: string; t: THREE.Texture } | null>(null)
  useEffect(() => {
    if (!url) return
    let alive = true
    let loaded: THREE.Texture | null = null
    const timer = window.setTimeout(() => {
      new THREE.TextureLoader().load(url, (t) => {
        if (!alive) return t.dispose()
        if (srgb) t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = Math.min(aniso, gl.capabilities.getMaxAnisotropy())
        loaded = t
        setTex({ url, t })
      })
    }, delay)
    return () => {
      alive = false
      window.clearTimeout(timer)
      loaded?.dispose()
    }
  }, [url, srgb, delay, aniso, gl])
  return tex && tex.url === url ? tex.t : null
}

/** 银河星空：大球内壁 + 少量星点，跟随镜头（视作无穷远），不受光照，不参与点击 */
function Starfield({ hi, base, sky }: { hi: boolean; base: THREE.Quaternion; sky: SkyRef }) {
  const lo = useLazyTexture(T + 'stars-milky-way-2k.jpg', true, 0)
  const full = useLazyTexture(hi ? T + 'stars-milky-way-4k.jpg' : null, true, 1500)
  const map = full ?? lo
  const group = useRef<THREE.Group>(null)
  const points = useMemo(() => {
    const n = hi ? 1400 : 600
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    // 固定种子，避免每次进入页面星点不同
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1
      const a = rnd() * Math.PI * 2
      const r = Math.sqrt(1 - u * u) * 380
      pos.set([r * Math.cos(a), u * 380, r * Math.sin(a)], i * 3)
      const b = 0.35 + rnd() ** 3 * 0.65
      const warm = rnd()
      col.set([b * (0.9 + warm * 0.1), b * 0.95, b * (1.05 - warm * 0.15)], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [hi])
  useEffect(() => () => points.dispose(), [points])
  useFrame(({ camera }) => {
    const g = group.current
    if (!g) return
    g.position.copy(camera.position)
    g.rotation.y = sky.current.angle
  })
  // 银河亮度克制：贴图本身偏暗，略提亮并偏冷，文字区仍以深色为主
  const tint = useMemo(() => new THREE.Color(1.15, 1.18, 1.3), [])
  return (
    <group ref={group}>
      {map && (
        <mesh quaternion={base} renderOrder={-10}>
          <sphereGeometry args={[400, 64, 32]} />
          <meshBasicMaterial map={map} side={THREE.BackSide} depthWrite={false} toneMapped={false} fog={false} color={tint} />
        </mesh>
      )}
      <points geometry={points} renderOrder={-9}>
        <pointsMaterial size={hi ? 1.7 : 1.4} sizeAttenuation={false} vertexColors transparent opacity={0.9} depthWrite={false} toneMapped={false} fog={false} />
      </points>
    </group>
  )
}

interface BodyProps {
  id: BodyId
  p: Placed
  hi: boolean
  delay: number
  spin: boolean
  onPick: (id: BodyId, e: ThreeEvent<MouseEvent>) => void
  onHover: (id: BodyId | null) => void
}

/** 土星光环：RingGeometry 的 UV 按半径重映射到 1 维 alpha 条带 */
function SaturnRing({ r, map }: { r: number; map: THREE.Texture }) {
  const geo = useMemo(() => {
    const inner = r * 1.24
    const outer = r * 2.27
    const g = new THREE.RingGeometry(inner, outer, 160, 1)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const rad = Math.hypot(pos.getX(i), pos.getY(i))
      uv.setXY(i, (rad - inner) / (outer - inner), 0.5)
    }
    g.rotateX(-Math.PI / 2)
    return g
  }, [r])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <mesh geometry={geo} renderOrder={1}>
      <meshLambertMaterial map={map} side={THREE.DoubleSide} transparent depthWrite={false} />
    </mesh>
  )
}

/** 拾取球最小屏幕半径（CSS 像素） */
const MIN_PICK_PX = 24

function Body({ id, p, hi, delay, spin, onPick, onHover }: BodyProps) {
  const info = BODY_INFO[id]
  const map = useLazyTexture(T + (!hi && info.texLow ? info.texLow : info.tex), true, delay)
  const ring = useLazyTexture(id === 'saturn' ? T + 'saturn-ring-2k.png' : null, true, delay + 200)
  const mesh = useRef<THREE.Mesh>(null)
  const pick = useRef<THREE.Mesh>(null)
  const wp = useMemo(() => new THREE.Vector3(), [])
  const baseR = p.r * (id === 'saturn' ? 2.3 : 1.15)
  useFrame(({ camera, size }, dt) => {
    if (spin && mesh.current) mesh.current.rotation.y += dt * info.spin
    // 拾取球按屏幕尺寸保证至少 24px 半径；地球更近，射线检测仍先命中地球
    const h = pick.current
    if (h) {
      h.getWorldPosition(wp)
      const px = (camera.position.distanceTo(wp) * 2 * TAN_HALF_FOV) / Math.max(1, size.height)
      h.scale.setScalar(Math.max(baseR, MIN_PICK_PX * px))
    }
  })
  const seg = hi ? 64 : 40
  return (
    <group position={p.pos} {...(p.quat ? { quaternion: p.quat } : {})}>
      {map && (
        <group rotation={[0, 0, info.tilt ?? 0]}>
          <mesh ref={mesh}>
            <sphereGeometry args={[p.r, seg, seg / 2]} />
            {id === 'sun' ? (
              <meshBasicMaterial map={map} color={new THREE.Color(1.6, 1.35, 1.05)} toneMapped={false} />
            ) : (
              <meshLambertMaterial map={map} />
            )}
          </mesh>
        </group>
      )}
      {map && ring && <SaturnRing r={p.r} map={ring} />}
      {map && id === 'sun' && (
        <>
          <sprite scale={p.r * 7} renderOrder={2}>
            <spriteMaterial map={glowTexture()} color="#ffcf86" blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} transparent />
          </sprite>
          <sprite scale={p.r * 20} renderOrder={2}>
            <spriteMaterial map={glowTexture()} color="#ff9a3c" opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} transparent />
          </sprite>
        </>
      )}
      {/* 不可见的拾取球（半径 1，逐帧按屏幕尺寸缩放） */}
      <mesh
        ref={pick}
        visible={!!map}
        onClick={(e) => {
          if (!map || e.delta > 6) return
          e.stopPropagation()
          onPick(id, e)
        }}
        onPointerOver={(e) => {
          if (!map) return
          e.stopPropagation()
          if (e.pointerType !== 'touch') onHover(id)
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

/** 背景太阳系。地球就绪后才挂载（同一 Suspense 内、地球之后），贴图再错开加载 */
export function SolarBackdrop({ layout, hi, spin, sky, onPick, onHover }: {
  layout: SolarLayout
  hi: boolean
  spin: boolean
  sky: SkyRef
  onPick: (id: BodyId, e: ThreeEvent<MouseEvent>) => void
  onHover: (id: BodyId | null) => void
}) {
  // 先加载默认画面里看得到的，再加载转到背面才看到的
  const order: BodyId[] = ['moon', 'saturn', 'jupiter', 'mars', 'venus', 'neptune', 'sun', 'mercury', 'uranus']
  const group = useRef<THREE.Group>(null)
  useFrame(() => {
    if (group.current) group.current.rotation.y = sky.current.angle
  })
  return (
    <>
      <Starfield hi={hi} base={layout.starQuat} sky={sky} />
      <group ref={group}>
        <pointLight position={layout.bodies.sun.pos} intensity={3.3} decay={0} />
        <ambientLight intensity={0.35} />
        {order.map((id, i) => (
          <Body key={id} id={id} p={layout.bodies[id]} hi={hi} delay={(hi ? 500 : 1500) + i * (hi ? 160 : 400)} spin={spin} onPick={onPick} onHover={onHover} />
        ))}
      </group>
    </>
  )
}
