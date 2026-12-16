// P8 地球仪：react-three-fiber 场景。
// 地球：真彩日间贴图（桌面 8k/4k，手机 2k，先 2k 再渐进替换）、独立缓慢转动的半透明云层、地形起伏（bump）、
// 海面高光（specular 贴图）、背光面夜灯、蓝色边缘与外层辉光（自定义着色器，见 earthMaterials.ts）。
// 太阳方向即背景太阳的方向，默认视角里地球大半被照亮。城市为柔光白点，选中加细白圈。
// 背景：银河星空球 + 太阳、水星、金星、月球、火星、木星、土星（光环）、天王星、海王星（solar.tsx，只求构图，不按真实比例）。
// 自动慢转时天空随镜头同步转动（等于地球在星空前自转），构图不变；用户拖拽时背景随视角变化。
// 每个天体有按屏幕尺寸保证 ≥24px 半径的不可见拾取球。地址带 ?debug=1 时暴露 window.__globeDebug（见文件末尾）。
// 点击天体：镜头平滑飞过去放大，「回到地球」/ Esc / 再点一次 / 点空白处返回；飞行与聚焦期间暂停地球交互。
// 地球交互不变：TrackballControls 无极角限制 360° 拖拽、滚轮 / 双指缩放、自动慢转（交互后暂停，12 秒无操作且未选中时恢复），
// 点击陆地按经纬度识别国家（1:110m 多边形）并高亮轮廓。射线检测地球优先，星空不可点击。
// 贴图：Solar System Scope（CC BY 4.0，经 Wikimedia Commons）；地形为 NASA Visible Earth（公共领域）。详见 /textures/solar/credits.txt。
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Suspense, createRef, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { TrackballControls } from 'three/addons/controls/TrackballControls.js'
import { latLonToVec3 } from '../../lib/geo'
import { makeCloudMaterial, makeEarthMaterial, makeGlowMaterial, markerTexture } from './earthMaterials'
import { BODY_IDS, BODY_INFO, SolarBackdrop, bodyWorld, layoutSolar, useLazyTexture, viewFor, type BodyId, type SkyRef, type SolarLayout } from './solar'

export type { BodyId } from './solar'

export interface GlobeCountry {
  a3: string
  zh: string
  en: string
  rings: [number, number][][]
}

/** 球面上一点 → 经纬度（latLonToVec3 的逆运算） */
function vecToLatLon(v: THREE.Vector3) {
  const n = v.clone().normalize()
  const lat = 90 - (Math.acos(Math.max(-1, Math.min(1, n.y))) * 180) / Math.PI
  let lon = (Math.atan2(n.z, -n.x) * 180) / Math.PI - 180
  if (lon < -180) lon += 360
  return { lat, lon }
}
function inRing(lon: number, lat: number, ring: [number, number][]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
export function countryAt(list: GlobeCountry[], lat: number, lon: number): GlobeCountry | null {
  // 国家可能由多个多边形组成；1:110m 数据未区分外环与洞，按“落在奇数个环内”判断
  for (const c of list) {
    let n = 0
    for (const r of c.rings) if (inRing(lon, lat, r)) n++
    if (n % 2 === 1) return c
  }
  return null
}

const T = '/textures/solar/'
const R_CLOUD = 1.008
const R_OUTLINE = 1.011
const R_MARKER = 1.012
const R_GLOW = 1.06

/** 选中国家的轮廓：深色衬底 + 品牌橙，在真彩贴图上也清楚（drei Line，像素宽度） */
function CountryOutline({ country }: { country: GlobeCountry }) {
  const lines = useMemo(
    () =>
      country.rings
        .filter((r) => r.length > 3)
        .map((r) => {
          const pts: THREE.Vector3[] = []
          for (let i = 0; i < r.length; i++) {
            const [lon, lat] = r[i]
            const [nlon, nlat] = r[(i + 1) % r.length]
            // 长边细分，贴合球面
            const steps = Math.max(1, Math.ceil(Math.hypot(nlon - lon, nlat - lat) / 2))
            for (let k = 0; k < steps; k++) {
              const t = k / steps
              pts.push(new THREE.Vector3(...latLonToVec3(lat + (nlat - lat) * t, lon + (nlon - lon) * t, R_OUTLINE)))
            }
          }
          pts.push(pts[0])
          return pts
        }),
    [country],
  )
  return (
    <group renderOrder={3}>
      {lines.map((pts, i) => (
        <group key={i}>
          <Line points={pts} color="#06121f" lineWidth={4.6} transparent opacity={0.5} depthTest depthWrite={false} />
          <Line points={pts} color="#F28524" lineWidth={2.2} transparent opacity={1} depthTest depthWrite={false} />
        </group>
      ))}
    </group>
  )
}

export interface GlobeCity {
  slug: string
  name: string
  lat: number
  lon: number
  visible: boolean
}

const UP = new THREE.Vector3(0, 1, 0)

/** 把地球在画面中横向平移（shift 为画面宽度的比例），画布保持全出血，不会出现裁切边 */
function ViewShift({ shift }: { shift: number }) {
  const { camera, size } = useThree()
  const cur = useRef(shift)
  useFrame((_, dt) => {
    cur.current += (shift - cur.current) * Math.min(1, dt * 4)
    const cam = camera as THREE.PerspectiveCamera
    cam.setViewOffset(size.width, size.height, -cur.current * size.width, 0, size.width, size.height)
  })
  return null
}

/** 8k 日间贴图只给高分屏、显存与纹理尺寸都够的桌面；其余桌面用 4k */
function pickDayTexture(gl: THREE.WebGLRenderer) {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const px = window.screen.width * Math.min(2, window.devicePixelRatio || 1)
  return gl.capabilities.maxTextureSize >= 8192 && mem >= 8 && px >= 2400 ? 'earth-day-8k.webp' : 'earth-day-4k.webp'
}

function Earth({ hi, rich, sunDir, sky, spin, onPick }: {
  hi: boolean
  rich: boolean
  sunDir: THREE.Vector3
  sky: SkyRef
  spin: boolean
  onPick: (e: ThreeEvent<MouseEvent>) => void
}) {
  const gl = useThree((s) => s.gl)
  // 首屏只等 2k 日间 + 高光 + 地形（约 410 KB），其余贴图渐进
  const [day, spec, bump] = useLoader(THREE.TextureLoader, [T + 'earth-day-2k.webp', T + 'earth-specular-2k.jpg', T + 'earth-bump-2k.jpg'])
  if (day.colorSpace !== THREE.SRGBColorSpace) {
    day.colorSpace = THREE.SRGBColorSpace
    day.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    day.needsUpdate = true
  }
  const dayHi = useLazyTexture(hi ? T + pickDayTexture(gl) : null, true, 350, 8)
  const bumpHi = useLazyTexture(hi ? T + 'earth-bump-4k.jpg' : null, false, 900)
  const clouds = useLazyTexture(T + (hi ? 'earth-clouds-4k.jpg' : 'earth-clouds-2k.jpg'), false, 150)
  const night = useLazyTexture(rich ? T + 'earth-night-2k.jpg' : null, true, 1200)

  const mat = useMemo(makeEarthMaterial, [])
  const cloudMat = useMemo(makeCloudMaterial, [])
  const glowMat = useMemo(() => makeGlowMaterial(R_GLOW), [])
  useEffect(() => () => [mat, cloudMat, glowMat].forEach((m) => m.dispose()), [mat, cloudMat, glowMat])
  useEffect(() => {
    const u = mat.uniforms
    u.dayMap.value = dayHi ?? day
    u.specMap.value = spec
    u.bumpMap.value = bumpHi ?? bump
    if (clouds) {
      u.cloudMap.value = clouds
      u.cloudShadow.value = 0.32
      cloudMat.uniforms.map.value = clouds
    }
    if (night) {
      u.nightMap.value = night
      u.nightAmt.value = 1.25
    }
  }, [mat, cloudMat, day, dayHi, spec, bump, bumpHi, clouds, night])

  const cloudMesh = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    // 太阳方向随天空一起绕地轴转（自动慢转时迎光面始终朝向观者）
    for (const m of [mat, cloudMat, glowMat]) m.uniforms.sunDir.value.copy(sunDir).applyAxisAngle(UP, sky.current.angle)
    const c = cloudMesh.current
    if (!c) return
    // 云层比镜头自动慢转更慢地独立转动
    if (spin) c.rotation.y += dt * 0.0055
    mat.uniforms.cloudOffset.value = c.rotation.y / (Math.PI * 2)
  })
  const noRay = useCallback(() => null, [])
  return (
    <>
      <mesh onClick={onPick} material={mat}>
        <sphereGeometry args={hi ? [1, 160, 112] : [1, 96, 64]} />
      </mesh>
      <mesh ref={cloudMesh} material={cloudMat} visible={!!clouds} raycast={noRay} renderOrder={1}>
        <sphereGeometry args={hi ? [R_CLOUD, 128, 80] : [R_CLOUD, 80, 48]} />
      </mesh>
      <mesh material={glowMat} raycast={noRay} renderOrder={4}>
        <sphereGeometry args={[R_GLOW, 128, 96]} />
      </mesh>
    </>
  )
}

function Marker({ c, label, selected, hovered, still, onPick, onHover }: {
  c: GlobeCity
  label: RefObject<HTMLSpanElement | null>
  selected: boolean
  hovered: boolean
  still: boolean
  onPick: () => void
  onHover: (on: boolean) => void
}) {
  const pos = useMemo(() => new THREE.Vector3(...latLonToVec3(c.lat, c.lon, R_MARKER)), [c.lat, c.lon])
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()), [pos])
  const pulse = useRef<THREE.Mesh>(null)
  const projected = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock, camera, size }) => {
    // 标签归页面管理，画布只投影坐标，切换路由时无需再卸载独立的 React 根节点。
    if (label.current) {
      label.current.hidden = pos.dot(camera.position) <= 1
      if (!label.current.hidden) {
        projected.copy(pos).project(camera)
        const x = (1 + projected.x) * size.width / 2 + 14
        const y = (1 - projected.y) * size.height / 2
        label.current.style.transform = `translate3d(${x}px, calc(${y}px - 50%), 0)`
      }
    }
    if (pulse.current) {
      const k = still ? 0.35 : (clock.elapsedTime * 0.6) % 1
      pulse.current.scale.setScalar(1 + k * 1.2)
      ;(pulse.current.material as THREE.MeshBasicMaterial).opacity = selected ? 0.55 * (1 - k) : 0
    }
  })
  const big = selected || hovered
  return (
    <group position={pos} quaternion={quat} renderOrder={5}>
      <mesh renderOrder={5}>
        <planeGeometry args={big ? [0.095, 0.095] : [0.078, 0.078]} />
        <meshBasicMaterial map={markerTexture()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {selected && (
        <mesh renderOrder={5}>
          <ringGeometry args={[0.052, 0.0555, 64]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh ref={pulse} renderOrder={5}>
        <ringGeometry args={[0.056, 0.059, 64]} />
        <meshBasicMaterial color="#F28524" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* 点击热区：比可见标记大，手机上也好点 */}
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta <= 6) onPick()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (e.pointerType !== 'touch') onHover(true)
        }}
        onPointerOut={() => onHover(false)}
      >
        <circleGeometry args={[0.048, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

interface Trip {
  from: THREE.Vector3
  ctrl: THREE.Vector3
  to: THREE.Vector3
  fromLook: THREE.Vector3
  toLook: THREE.Vector3
  fromUp: THREE.Vector3
  toUp: THREE.Vector3
  t: number
  dur: number
  dest: BodyId | null
}

/** 两点之间的弧线：中点离地心太近时把控制点推远，避免穿过地球 */
function arcControl(from: THREE.Vector3, to: THREE.Vector3) {
  const mid = from.clone().add(to).multiplyScalar(0.5)
  const m = mid.length()
  let dir = mid.clone()
  if (m < 1e-3) dir = new THREE.Vector3().crossVectors(to.clone().sub(from), UP)
  if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0)
  dir.normalize()
  return dir.multiplyScalar(Math.max(m, 7))
}

function Rig({
  cities,
  selected,
  autoRotate,
  onUserInteract,
  reducedMotion,
  body,
  layout,
  sky,
  paused,
  onHome,
}: {
  cities: GlobeCity[]
  selected: string | null
  autoRotate: boolean
  onUserInteract: () => void
  reducedMotion: boolean
  body: BodyId | null
  layout: SolarLayout
  sky: SkyRef
  /** 调试钩子用：暂停自动慢转 */
  paused: RefObject<boolean>
  onHome: () => void
}) {
  const controls = useRef<TrackballControls | null>(null)
  const camera = useThree((s) => s.camera)
  const canvas = useThree((s) => s.gl.domElement)
  const fly = useRef<{ from: THREE.Vector3; to: THREE.Vector3; fromD: number; toD: number; t: number } | null>(null)
  // 天体之旅：mode 为 earth 时由 TrackballControls 操作；其余时候镜头归 trip 控制
  const mode = useRef<'earth' | 'away'>('earth')
  const trip = useRef<Trip | null>(null)
  const look = useRef(new THREE.Vector3())
  const home = useRef<{ pos: THREE.Vector3; up: THREE.Vector3 } | null>(null)

  useEffect(() => {
    // 使用指针事件，让手机轻点仍能触发城市和国家的 click。
    const c = new TrackballControls(camera, canvas)
    c.noPan = true
    c.rotateSpeed = 2.2
    c.zoomSpeed = 0.8
    c.staticMoving = reducedMotion
    c.dynamicDampingFactor = 0.12
    c.minDistance = 1.45
    c.maxDistance = 4.8
    c.enabled = mode.current === 'earth'
    controls.current = c
    const start = () => {
      fly.current = null
      onUserInteract()
    }
    c.addEventListener('start', start)
    // 贴图加载期间画布可能被 Suspense 隐藏，显示后再量取拖动范围。
    const resize = new ResizeObserver(() => c.handleResize())
    resize.observe(canvas)
    return () => {
      resize.disconnect()
      c.removeEventListener('start', start)
      c.dispose()
      controls.current = null
    }
  }, [camera, canvas, onUserInteract, reducedMotion])

  // 飞向天体 / 回到地球
  useEffect(() => {
    if (!body && mode.current === 'earth') return
    if (mode.current === 'earth') {
      home.current = { pos: camera.position.clone(), up: camera.up.clone() }
      look.current.set(0, 0, 0)
      fly.current = null
    }
    mode.current = 'away'
    if (controls.current) controls.current.enabled = false
    let to: THREE.Vector3, toLook: THREE.Vector3, toUp: THREE.Vector3
    if (body) {
      const b = layout.bodies[body]
      const pos = bodyWorld(b, sky.current.angle)
      to = viewFor(body, pos, b.r, camera.position, bodyWorld(layout.bodies.sun, sky.current.angle))
      toLook = pos
      toUp = UP.clone()
    } else {
      to = home.current?.pos.clone() ?? camera.position.clone().setLength(3.9)
      toLook = new THREE.Vector3()
      toUp = home.current?.up.clone() ?? UP.clone()
    }
    const from = camera.position.clone()
    trip.current = {
      from,
      ctrl: arcControl(from, to),
      to,
      fromLook: look.current.clone(),
      toLook,
      fromUp: camera.up.clone(),
      toUp,
      t: 0,
      // 减少动态效果：下一帧直接到位
      dur: reducedMotion ? 1e-4 : body ? 1.9 : 1.6,
      dest: body,
    }
  }, [body, layout, camera, reducedMotion, sky])

  useEffect(() => {
    fly.current = null
    const c = cities.find((x) => x.slug === selected)
    if (!c) return
    const to = new THREE.Vector3(...latLonToVec3(c.lat, c.lon)).normalize()
    // 正在回地球：直接把终点改成该城市上方
    if (mode.current === 'away') {
      const tr = trip.current
      if (tr && tr.dest === null) {
        tr.to = to.multiplyScalar(THREE.MathUtils.clamp(tr.to.length(), 3.1, 3.6))
        tr.ctrl = arcControl(tr.from, tr.to)
        tr.toUp = UP.clone()
      }
      return
    }
    const from = camera.position.clone().normalize()
    const fromD = camera.position.length()
    const toD = THREE.MathUtils.clamp(fromD, 3.1, 3.6)
    if (reducedMotion) {
      camera.position.copy(to.multiplyScalar(toD))
      camera.lookAt(0, 0, 0)
      controls.current?.update()
      return
    }
    fly.current = { from, to, fromD, toD, t: 0 }
  }, [selected, cities, camera, reducedMotion])
  const axis = useMemo(() => new THREE.Vector3(), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    if (mode.current === 'away') {
      const tr = trip.current
      if (!tr) return
      if (tr.t < 1) {
        tr.t = Math.min(1, tr.t + dt / tr.dur)
        const t = tr.t
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
        // 二次贝塞尔
        const a = (1 - e) ** 2, b = 2 * (1 - e) * e, c = e * e
        camera.position.copy(tr.from).multiplyScalar(a).addScaledVector(tr.ctrl, b).addScaledVector(tr.to, c)
        if (camera.position.length() < 1.6) camera.position.setLength(1.6)
        // 视线比位置先一步转向目的地
        const el = Math.min(1, t * 1.35)
        const ee = el < 0.5 ? 2 * el * el : 1 - (-2 * el + 2) ** 2 / 2
        look.current.lerpVectors(tr.fromLook, tr.toLook, ee)
        camera.up.lerpVectors(tr.fromUp, tr.toUp, ee).normalize()
      }
      camera.lookAt(look.current)
      if (tr.t >= 1 && tr.dest === null) {
        // 回到地球：交还给 TrackballControls
        trip.current = null
        home.current = null
        mode.current = 'earth'
        look.current.set(0, 0, 0)
        if (controls.current) controls.current.enabled = true
        onHome()
      }
      return
    }
    controls.current?.update()
    const f = fly.current
    if (!f) {
      // 自动慢转：绕地球自转轴转动镜头；天空同步转动，相当于地球在固定的星空前自转
      if (autoRotate && !reducedMotion && !paused.current) {
        axis.set(0, 1, 0)
        camera.position.applyAxisAngle(axis, dt * 0.06)
        camera.lookAt(0, 0, 0)
        sky.current.angle += dt * 0.06
      }
      return
    }
    f.t = Math.min(1, f.t + dt / 0.9)
    const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2
    // 用球面插值避免穿过球心
    const q = new THREE.Quaternion().setFromUnitVectors(f.from, f.to)
    const qe = new THREE.Quaternion().slerp(q, e)
    tmp.copy(f.from).applyQuaternion(qe)
    camera.position.copy(tmp.multiplyScalar(f.fromD + (f.toD - f.fromD) * e))
    // 飞行中逐步把“上方向”转回正北，避免 trackball 旋转后画面倒置
    camera.up.lerp(UP, 0.12).normalize()
    camera.lookAt(0, 0, 0)
    if (f.t >= 1) fly.current = null
  }, -1)

  return null
}

/** 画布内的场景：天体布局按首次挂载时的镜头与画布比例算一次，之后固定在世界坐标里 */
function Scene(props: {
  cities: GlobeCity[]
  markers: { city: GlobeCity; label: RefObject<HTMLSpanElement | null> }[]
  selected: string | null
  hover: string | null
  setHover: (fn: (h: string | null) => string | null) => void
  setHoverBody: (id: BodyId | null) => void
  reducedMotion: boolean
  hi: boolean
  rich: boolean
  shift: number
  countries: GlobeCountry[]
  outline: GlobeCountry | null | undefined
  body: BodyId | null
  away: boolean
  auto: boolean
  interact: () => void
  onSelect: (slug: string | null) => void
  onCountry?: (a3: string | null, at: { lat: number; lon: number }) => void
  onBody: (id: BodyId | null) => void
  onHome: () => void
  backdrop: boolean
}) {
  const { camera, size } = useThree()
  const [layout] = useState(() => layoutSolar(camera.position.clone(), size.width / Math.max(1, size.height), props.shift))
  const { body, away, onBody, interact } = props
  const spin = !props.reducedMotion
  const sky = useRef({ angle: 0 })
  const paused = useRef(false)
  return (
    <>
      <ViewShift shift={body || away ? 0 : props.shift} />
      {/* 地球贴图就绪前只显示深空底色；太阳系布景放在地球之后，等地球出现再开始加载 */}
      <Suspense fallback={null}>
      <Earth
        hi={props.hi}
        rich={props.rich}
        sunDir={layout.sunDir}
        sky={sky}
        spin={spin}
        onPick={(e) => {
          // 拖拽后的松手不算点击
          if (e.delta > 6) return
          e.stopPropagation()
          if (away) return onBody(null)
          interact()
          const at = vecToLatLon(e.point)
          props.onCountry?.(countryAt(props.countries, at.lat, at.lon)?.a3 ?? null, at)
        }}
      />
      {props.outline && <CountryOutline country={props.outline} />}
      {props.markers.map(({ city: c, label }) => (
        <Marker
          key={c.slug}
          c={c}
          label={label}
          selected={props.selected === c.slug}
          hovered={!away && props.hover === c.slug}
          still={props.reducedMotion}
          onPick={() => {
            if (away) return onBody(null)
            interact()
            props.onSelect(c.slug)
          }}
          onHover={(on) => props.setHover((h) => (on && !away ? c.slug : h === c.slug ? null : h))}
        />
      ))}
      {props.backdrop && (
        <SolarBackdrop
          layout={layout}
          hi={props.hi}
          spin={spin}
          sky={sky}
          onPick={(id) => onBody(body === id ? null : id)}
          onHover={props.setHoverBody}
        />
      )}
      </Suspense>
      <Rig
        cities={props.cities}
        selected={props.selected}
        autoRotate={props.auto && !props.selected}
        onUserInteract={interact}
        reducedMotion={props.reducedMotion}
        body={body}
        layout={layout}
        sky={sky}
        paused={paused}
        onHome={props.onHome}
      />
      {DEBUG && <DebugHook layout={layout} sky={sky} paused={paused} />}
    </>
  )
}

/** 只在地址带 ?debug=1 时启用的自动化测试钩子 */
const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1'

declare global {
  interface Window {
    __globeDebug?: {
      bodies(): { id: BodyId; name: string; x: number; y: number; visible: boolean }[]
      earthPoint(lat: number, lon: number): { x: number; y: number; visible: boolean }
      pauseAutoRotate(): void
    }
  }
}

function DebugHook({ layout, sky, paused }: { layout: SolarLayout; sky: SkyRef; paused: RefObject<boolean> }) {
  const camera = useThree((s) => s.camera)
  const canvas = useThree((s) => s.gl.domElement)
  useEffect(() => {
    // 世界坐标 → 视口 CSS 像素（投影矩阵已含 ViewShift 的 setViewOffset）
    const toScreen = (p: THREE.Vector3) => {
      const rect = canvas.getBoundingClientRect()
      const v = p.clone().project(camera)
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height, front: v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 }
    }
    // 视线到该点途中是否被地球（单位球）挡住
    const hiddenByEarth = (p: THREE.Vector3) => {
      const ray = new THREE.Ray(camera.position.clone(), p.clone().sub(camera.position).normalize())
      const hit = ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3())
      return !!hit && hit.distanceTo(camera.position) < p.distanceTo(camera.position) - 1e-3
    }
    window.__globeDebug = {
      bodies: () =>
        BODY_IDS.map((id) => {
          const p = bodyWorld(layout.bodies[id], sky.current.angle)
          const s = toScreen(p)
          return { id, name: `${BODY_INFO[id].zh} ${BODY_INFO[id].en}`, x: Math.round(s.x), y: Math.round(s.y), visible: s.front && !hiddenByEarth(p) }
        }),
      earthPoint: (lat, lon) => {
        const p = new THREE.Vector3(...latLonToVec3(lat, lon, 1))
        const s = toScreen(p)
        // 朝向镜头的半球才算可见
        const facing = p.dot(camera.position.clone().sub(p)) > 0
        return { x: Math.round(s.x), y: Math.round(s.y), visible: s.front && facing }
      },
      pauseAutoRotate: () => {
        paused.current = true
      },
    }
    return () => {
      delete window.__globeDebug
    }
  }, [camera, canvas, layout, sky, paused])
  return null
}

export default function GlobeScene({
  cities,
  selected,
  onSelect,
  reducedMotion,
  hi,
  initialLon = 105,
  shift = 0,
  countries = [],
  country = null,
  onCountry,
  body = null,
  onBody,
  backdrop = true,
}: {
  cities: GlobeCity[]
  selected: string | null
  onSelect: (slug: string | null) => void
  reducedMotion: boolean
  hi: boolean
  initialLon?: number
  shift?: number
  countries?: GlobeCountry[]
  country?: string | null
  onCountry?: (a3: string | null, at: { lat: number; lon: number }) => void
  /** 当前聚焦的天体（null＝地球） */
  body?: BodyId | null
  onBody?: (id: BodyId | null) => void
  backdrop?: boolean
}) {
  const [hover, setHover] = useState<string | null>(null)
  const [hoverBody, setHoverBody] = useState<BodyId | null>(null)
  const [auto, setAuto] = useState(true)
  // 离开地球（飞行、聚焦天体、返回途中）期间暂停地球交互
  const [away, setAway] = useState(false)
  if (body && !away) setAway(true)
  const idle = useRef<number | undefined>(undefined)
  const interact = useCallback(() => {
    setAuto(false)
    window.clearTimeout(idle.current)
    idle.current = window.setTimeout(() => setAuto(true), 12000)
  }, [])
  useEffect(() => () => window.clearTimeout(idle.current), [])
  // 低端设备：手机、核数少的机器用 2k 贴图、关夜灯、降低细分
  const rich = hi && (navigator.hardwareConcurrency ?? 8) > 4
  const camPos = useMemo(() => latLonToVec3(22, initialLon, 3.9), [initialLon])
  const markers = useMemo(() => cities.filter((c) => c.visible).map((city) => ({ city, label: createRef<HTMLSpanElement>() })), [cities])
  const outline = country ? countries.find((c) => c.a3 === country) : null
  const goBody = useCallback((id: BodyId | null) => onBody?.(id), [onBody])
  const onHome = useCallback(() => setAway(false), [])
  const info = body ? BODY_INFO[body] : null
  return (
    <div className="relative size-full overflow-hidden bg-[#02050c]">
      <Canvas
        flat
        style={{ cursor: hover || hoverBody ? 'pointer' : undefined }}
        dpr={[1, hi ? 2 : 1.5]}
        camera={{ position: camPos, fov: 32, near: 0.05, far: 1000 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor('#02050c')}
        onPointerMissed={(e) => {
          if (((e as MouseEvent & { delta?: number }).delta ?? 0) >= 6) return
          if (body || away) goBody(null)
          else onSelect(null)
        }}
        aria-label="可拖拽旋转的真彩地球仪，城市以白色光点标出；背景是星空与可点击的太阳、月球和行星"
        role="img"
      >
        <Scene
          cities={cities}
          markers={markers}
          selected={selected}
          hover={hover}
          setHover={setHover}
          setHoverBody={setHoverBody}
          reducedMotion={reducedMotion}
          hi={hi}
          rich={rich}
          shift={shift}
          countries={countries}
          outline={outline}
          body={body}
          away={away || !!body}
          auto={auto}
          interact={interact}
          onSelect={onSelect}
          onCountry={onCountry}
          onBody={goBody}
          onHome={onHome}
          backdrop={backdrop && !!onBody}
        />
      </Canvas>
      {!away && markers.map(({ city, label }) => (selected === city.slug || hover === city.slug) && (
        <span key={city.slug} ref={label} hidden aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-sm bg-ink/85 px-2 py-1 text-[13px] leading-none whitespace-nowrap text-white backdrop-blur-sm">
          {city.name}
        </span>
      ))}
      {info && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-3 px-4" style={{ animation: 'drawer-in 260ms var(--ease-enter)' }}>
          <p className="text-[13px] tracking-[0.08em] text-white/80" aria-live="polite">
            {info.zh} <span lang="en" className="text-white/55">{info.en}</span>
          </p>
          <button type="button" className="btn btn-light btn-sm" onClick={() => goBody(null)}>
            回到地球
          </button>
        </div>
      )}
    </div>
  )
}
