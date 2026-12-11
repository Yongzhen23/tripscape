// P2.2 城市 3D 沙盘场景。
// 交互方案（避免与页面滚动冲突）：
//  - 鼠标拖拽 / 触屏单指水平拖动 = 旋转（OrbitControls，俯仰限制在 26°–76°）；触屏竖直滑动留给页面滚动（canvas touch-action: pan-y）。
//  - 普通滚轮 / 触控板双指滚动 = 页面滚动 = 推进时段（白天 → 黄昏 → 夜晚），同时镜头缓慢环绕、降低；canvas 不拦截普通滚轮。
//  - 缩放 = 触控板捏合（浏览器以 ctrl+wheel 发送）/ 触屏双指捏合 / 页面上的 + − 按钮 / 键盘 + −，范围 0.55–1.45 倍。
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { buildConfig, type CityInfo } from './config'
import { Base, Buildings, Lamps, Plaque, Terrain, Water, planLots, shared } from './parts'
import { floraFor, planBoats, planNature } from './flora'
import { KitBoats, KitScatter } from './kit'
import { Landmark } from './landmarks'
import { sceneState, ZOOM_MAX, ZOOM_MIN } from './state'
import { smooth } from './util'

const keys = [0, 0.42, 0.72, 1]
function ramp(t: number, vals: string[]) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1]) i++
  const k = Math.min(1, Math.max(0, (t - keys[i]) / (keys[i + 1] - keys[i])))
  return new THREE.Color(vals[i]).lerp(new THREE.Color(vals[i + 1]), k)
}
function rampN(t: number, vals: number[]) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1]) i++
  const k = Math.min(1, Math.max(0, (t - keys[i]) / (keys[i + 1] - keys[i])))
  return vals[i] + (vals[i + 1] - vals[i]) * k
}
/** 天空渐变（页面背景用）：顶部 / 底部颜色 */
export function skyColors(t: number) {
  return {
    top: '#' + ramp(t, ['#dbe4e8', '#ead2bd', '#4e5a72', '#0d1420']).getHexString(),
    bottom: '#' + ramp(t, ['#f4f1ea', '#f5e1cc', '#857c74', '#19212d']).getHexString(),
  }
}

function Lights({ shadowSize }: { shadowSize: number }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const smT = useRef(sceneState.t)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useFrame((_, dt) => {
    smT.current += (sceneState.t - smT.current) * Math.min(1, dt * 4)
    const t = smT.current
    shared.uNight.value = smooth(0.55, 0.88, t)
    if (sun.current) {
      // 太阳从高处西移、降低；入夜后换成偏冷的月光
      const a = rampN(t, [0.9, 2.1, 2.7, 3.6])
      const el = rampN(t, [1.05, 0.42, 0.18, 0.7])
      sun.current.position.set(Math.cos(a) * 12 * Math.cos(el), 12 * Math.sin(el) + 1, Math.sin(a) * 12 * Math.cos(el) * 0.6 + 4)
      sun.current.color.copy(ramp(t, ['#ffeccf', '#ffb877', '#ff9a62', '#a7bbe0']))
      sun.current.intensity = rampN(t, [3.4, 2.6, 1.1, 0.5])
    }
    if (hemi.current) {
      hemi.current.color.copy(ramp(t, ['#f1f5f6', '#ffe2c7', '#6d7491', '#2a3550']))
      hemi.current.groundColor.copy(ramp(t, ['#b9a68a', '#a88a6e', '#3d3a40', '#12161e']))
      hemi.current.intensity = rampN(t, [0.75, 0.65, 0.5, 0.38])
    }
    if (amb.current) amb.current.intensity = rampN(t, [0.12, 0.12, 0.12, 0.1])
    gl.toneMappingExposure = rampN(t, [1.0, 1.02, 0.98, 1.05])
    scene.environmentIntensity = rampN(t, [0.55, 0.45, 0.2, 0.06])
  })
  return (
    <>
      <ambientLight ref={amb} intensity={0.35} />
      <hemisphereLight ref={hemi} args={['#f1f5f6', '#d2c8b5', 1.05]} />
      <directionalLight
        ref={sun}
        position={[6, 10, 6]}
        intensity={2.7}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
    </>
  )
}

const THETA0 = 0.62
const PHI0 = 0.98

function Rig({ intro, reduced }: { intro: boolean; reduced: boolean }) {
  const controls = useRef<OrbitControlsImpl | null>(null)
  const { camera, gl, size } = useThree()
  const target = useMemo(() => new THREE.Vector3(0, 0.45, 0), [])
  const sph = useMemo(() => new THREE.Spherical(), [])
  const off = useMemo(() => new THREE.Vector3(), [])
  const smT = useRef(sceneState.t)
  const lastT = useRef(sceneState.t)
  const lastReset = useRef(sceneState.reset)
  const resetAnim = useRef<{ t: number; theta: number; phi: number } | null>(null)

  useEffect(() => {
    // 触屏：竖直滑动交给页面滚动，水平拖动旋转、双指缩放由页面处理
    const el = gl.domElement
    const fix = () => (el.style.touchAction = 'pan-y')
    fix()
    const id = window.setTimeout(fix, 50)
    if (intro && !reduced) sceneState.introAt = performance.now()
    return () => window.clearTimeout(id)
  }, [gl, intro, reduced])

  // 竖屏时退远一些，保证整个底座在画面内
  const aspect = size.width / Math.max(1, size.height)
  const baseR = 26.5 / Math.min(1, Math.max(0.5, aspect * 0.9))

  useFrame((_, dt) => {
    const c = controls.current
    smT.current += (sceneState.t - smT.current) * Math.min(1, dt * (reduced ? 60 : 3.5))
    const t = smT.current
    off.copy(camera.position).sub(target)
    sph.setFromVector3(off)
    const dT = t - lastT.current
    lastT.current = t
    if (!reduced) {
      sph.theta += dT * 0.7
      sph.phi += dT * 0.14
    }
    if (sceneState.reset !== lastReset.current) {
      lastReset.current = sceneState.reset
      resetAnim.current = { t: 0, theta: sph.theta, phi: sph.phi }
    }
    if (resetAnim.current) {
      const r = resetAnim.current
      r.t = Math.min(1, r.t + dt / 0.8)
      const e = 1 - (1 - r.t) ** 3
      const wantTheta = THETA0 + t * 0.7
      let d = wantTheta - r.theta
      d = Math.atan2(Math.sin(d), Math.cos(d))
      sph.theta = r.theta + d * e
      sph.phi = r.phi + (PHI0 + t * 0.14 - r.phi) * e
      if (r.t >= 1) resetAnim.current = null
    }
    let introK = 1
    if (sceneState.introAt > 0) {
      const k = Math.min(1, (performance.now() - sceneState.introAt) / 2000)
      introK = 1 - (1 - k) ** 3
      if (k >= 1) sceneState.introAt = -1
    }
    const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, sceneState.zoom))
    const wantR = baseR * (1 - 0.12 * t) * zoom * (1 + (1 - introK) * 2.4)
    sph.radius += (wantR - sph.radius) * (sceneState.introAt > 0 || reduced ? 1 : Math.min(1, dt * 6))
    if (sceneState.introAt > 0) sph.phi = 0.1 + (PHI0 - 0.1) * introK
    sph.phi = Math.min(1.33, Math.max(0.45, sph.phi))
    off.setFromSpherical(sph)
    camera.position.copy(target).add(off)
    camera.lookAt(target)
    c?.update()
  })

  return (
    <OrbitControls
      ref={controls}
      target={target}
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      minPolarAngle={0.45}
      maxPolarAngle={1.33}
      touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
    />
  )
}

export default function DioramaScene({ info, mobile, reduced, intro, onReady }: { info: CityInfo; mobile: boolean; reduced: boolean; intro: boolean; onReady?: () => void }) {
  const cfg = useMemo(() => buildConfig(info), [info])
  const scale = mobile ? 0.6 : 1
  const lots = useMemo(() => planLots(cfg, scale), [cfg, scale])
  const flora = useMemo(() => floraFor(cfg), [cfg])
  const nature = useMemo(() => planNature(cfg, flora, lots, scale), [cfg, flora, lots, scale])
  const boats = useMemo(() => planBoats(cfg, flora), [cfg, flora])
  const theta = THETA0
  const r0 = 25
  const camPos: [number, number, number] = [r0 * Math.sin(PHI0) * Math.sin(theta), r0 * Math.cos(PHI0) + 0.45, r0 * Math.sin(PHI0) * Math.cos(theta)]
  return (
    <Canvas
      shadows
      dpr={[1, mobile ? 1.5 : 1.75]}
      camera={{ position: camPos, fov: 30, near: 0.5, far: 120 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={() => onReady?.()}
      aria-label={`${info.name}的程序化 3D 沙盘模型，可拖动旋转`}
      role="img"
    >
      <Lights shadowSize={mobile ? 1024 : 2048} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={0.8} position={[-6, 2, 4]} rotation={[0, Math.PI / 3, 0]} scale={[8, 3, 1]} color="#f6e7d4" />
        <Lightformer form="rect" intensity={0.6} position={[6, 2, -4]} rotation={[0, -Math.PI / 1.5, 0]} scale={[8, 3, 1]} color="#dfe8f0" />
      </Environment>
      <group>
        <Base />
        <Plaque name={info.name} en={info.nameEn} />
        <Terrain cfg={cfg} segments={mobile ? 110 : 150} />
        <Water cfg={cfg} animate={!reduced} />
        <Buildings lots={lots} shadows={!mobile || lots.length < 500} />
        <Suspense fallback={null}>
          <KitScatter items={nature} shadows={!mobile} />
          {boats.length > 0 && <KitBoats items={boats} animate={!reduced} />}
        </Suspense>
        <Lamps lots={lots} max={mobile ? 40 : 80} />
        <Landmark cfg={cfg} />
      </group>
      <ContactShadows position={[0, -0.92, 0]} scale={18} blur={2.8} far={3} opacity={0.32} frames={1} resolution={512} color="#1a1d1b" />
      <Rig intro={intro} reduced={reduced} />
    </Canvas>
  )
}

export { sceneState }
