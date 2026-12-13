// P8 地球仪：react-three-fiber 场景。深蓝海洋 + 绿色陆地贴图（Natural Earth 渲染，见 scripts/build-maps.mjs），
// 米白城市标记，选中为强调橙。TrackballControls：无极角限制的 360° 拖拽 / 滑动旋转（可绕到两极），滚轮 / 双指缩放；
// 自动慢转（交互后暂停，12 秒无操作且未选中时恢复）。点击陆地：按经纬度识别国家（1:110m 多边形）并高亮轮廓。
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Line, useTexture } from '@react-three/drei'
import { createRef, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { TrackballControls } from 'three/addons/controls/TrackballControls.js'
import { latLonToVec3 } from '../../lib/geo'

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

/** 选中国家的轮廓（drei Line，像素宽度，手机上也清楚） */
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
              pts.push(new THREE.Vector3(...latLonToVec3(lat + (nlat - lat) * t, lon + (nlon - lon) * t, 1.004)))
            }
          }
          pts.push(pts[0])
          return pts
        }),
    [country],
  )
  return (
    <group>
      {lines.map((pts, i) => (
        <Line key={i} points={pts} color="#F28524" lineWidth={2.2} transparent opacity={0.95} depthTest />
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

function Atmosphere() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        uniforms: { c: { value: new THREE.Color('#9cc3e6') } },
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 c; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); gl_FragColor = vec4(c, f*0.35); }`,
      }),
    [],
  )
  return (
    <mesh scale={1.035} material={mat} renderOrder={-1}>
      <sphereGeometry args={[1, 64, 64]} />
    </mesh>
  )
}

function Earth({ hi, onPick }: { hi: boolean; onPick: (e: ThreeEvent<MouseEvent>) => void }) {
  const tex = useTexture(hi ? '/maps/globe-4096.webp' : '/maps/globe-2048.webp')
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    tex.needsUpdate = true
  }, [tex, gl])
  return (
    <mesh onClick={onPick}>
      <sphereGeometry args={[1, 128, 96]} />
      <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.5} roughness={0.95} metalness={0} />
    </mesh>
  )
}

function Marker({ c, label, selected, hovered, onPick, onHover }: {
  c: GlobeCity
  label: RefObject<HTMLSpanElement | null>
  selected: boolean
  hovered: boolean
  onPick: () => void
  onHover: (on: boolean) => void
}) {
  const pos = useMemo(() => new THREE.Vector3(...latLonToVec3(c.lat, c.lon, 1.002)), [c.lat, c.lon])
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()), [pos])
  const ring = useRef<THREE.Mesh>(null)
  const projected = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock, camera, size }) => {
    // 标签归页面管理，画布只投影坐标，切换路由时无需再卸载独立的 React 根节点。
    if (label.current) {
      label.current.hidden = pos.dot(camera.position) <= 1
      if (!label.current.hidden) {
        projected.copy(pos).project(camera)
        const x = (1 + projected.x) * size.width / 2 + 12
        const y = (1 - projected.y) * size.height / 2
        label.current.style.transform = `translate3d(${x}px, calc(${y}px - 50%), 0)`
      }
    }
    if (ring.current) {
      const s = selected ? 1 + ((clock.elapsedTime * 0.8) % 1) * 1.6 : 1
      ring.current.scale.setScalar(s)
      ;(ring.current.material as THREE.MeshBasicMaterial).opacity = selected ? 0.7 * (1 - ((clock.elapsedTime * 0.8) % 1)) : 0
    }
  })
  const color = selected ? '#F28524' : hovered ? '#ffffff' : '#f4efe2'
  return (
    <group position={pos} quaternion={quat}>
      <mesh>
        <circleGeometry args={[selected || hovered ? 0.016 : 0.011, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.0005]}>
        <circleGeometry args={[selected || hovered ? 0.022 : 0.016, 24]} />
        <meshBasicMaterial color="#10283f" toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.02, 0.024, 32]} />
        <meshBasicMaterial color="#F28524" transparent opacity={0} toneMapped={false} depthWrite={false} />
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
        <circleGeometry args={[0.04, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function Rig({
  cities,
  selected,
  autoRotate,
  onUserInteract,
  reducedMotion,
}: {
  cities: GlobeCity[]
  selected: string | null
  autoRotate: boolean
  onUserInteract: () => void
  reducedMotion: boolean
}) {
  const controls = useRef<TrackballControls | null>(null)
  const camera = useThree((s) => s.camera)
  const canvas = useThree((s) => s.gl.domElement)
  const fly = useRef<{ from: THREE.Vector3; to: THREE.Vector3; fromD: number; toD: number; t: number } | null>(null)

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

  useEffect(() => {
    fly.current = null
    const c = cities.find((x) => x.slug === selected)
    if (!c) return
    const to = new THREE.Vector3(...latLonToVec3(c.lat, c.lon)).normalize()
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
  useFrame((_, dt) => {
    controls.current?.update()
    const f = fly.current
    if (!f) {
      // 自动慢转：绕地球自转轴转动镜头
      if (autoRotate && !reducedMotion) {
        axis.set(0, 1, 0)
        camera.position.applyAxisAngle(axis, dt * 0.06)
        camera.lookAt(0, 0, 0)
      }
      return
    }
    f.t = Math.min(1, f.t + dt / 0.9)
    const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2
    // 用球面插值避免穿过球心
    const q = new THREE.Quaternion().setFromUnitVectors(f.from, f.to)
    const qe = new THREE.Quaternion().slerp(q, e)
    const dir = f.from.clone().applyQuaternion(qe)
    camera.position.copy(dir.multiplyScalar(f.fromD + (f.toD - f.fromD) * e))
    // 飞行中逐步把“上方向”转回正北，避免 trackball 旋转后画面倒置
    camera.up.lerp(UP, 0.12).normalize()
    camera.lookAt(0, 0, 0)
    if (f.t >= 1) fly.current = null
  }, -1)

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
}) {
  const [hover, setHover] = useState<string | null>(null)
  const [auto, setAuto] = useState(true)
  const idle = useRef<number | undefined>(undefined)
  const interact = useCallback(() => {
    setAuto(false)
    window.clearTimeout(idle.current)
    idle.current = window.setTimeout(() => setAuto(true), 12000)
  }, [])
  useEffect(() => () => window.clearTimeout(idle.current), [])
  const camPos = useMemo(() => latLonToVec3(22, initialLon, 3.9), [initialLon])
  const markers = useMemo(() => cities.filter((c) => c.visible).map((city) => ({ city, label: createRef<HTMLSpanElement>() })), [cities])
  const outline = country && countries.find((c) => c.a3 === country)
  return (
    <div className="relative size-full overflow-hidden">
      <Canvas
        flat
        style={{ cursor: hover ? 'pointer' : undefined }}
        dpr={[1, hi ? 2 : 1.5]}
        camera={{ position: camPos, fov: 32, near: 0.05, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onPointerMissed={(e) => {
          if (((e as MouseEvent & { delta?: number }).delta ?? 0) < 6) onSelect(null)
        }}
        aria-label="可拖拽旋转的地球仪（深蓝海洋、绿色陆地），城市以米白色圆点标出"
        role="img"
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[-3, 2.5, 4]} intensity={1.6} />
        <ViewShift shift={shift} />
        <Earth
          hi={hi}
          onPick={(e) => {
            // 拖拽后的松手不算点击
            if (e.delta > 6) return
            e.stopPropagation()
            interact()
            const at = vecToLatLon(e.point)
            onCountry?.(countryAt(countries, at.lat, at.lon)?.a3 ?? null, at)
          }}
        />
        {outline && <CountryOutline country={outline} />}
        <Atmosphere />
        {markers.map(({ city: c, label }) => (
          <Marker
            key={c.slug}
            c={c}
            label={label}
            selected={selected === c.slug}
            hovered={hover === c.slug}
            onPick={() => {
              interact()
              onSelect(c.slug)
            }}
            onHover={(on) => setHover((h) => (on ? c.slug : h === c.slug ? null : h))}
          />
        ))}
        <Rig cities={cities} selected={selected} autoRotate={auto && !selected} onUserInteract={interact} reducedMotion={reducedMotion} />
      </Canvas>
      {markers.map(({ city, label }) => (selected === city.slug || hover === city.slug) && (
        <span key={city.slug} ref={label} hidden aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-sm bg-ink px-2 py-1 text-[13px] leading-none whitespace-nowrap text-white">
          {city.name}
        </span>
      ))}
    </div>
  )
}
