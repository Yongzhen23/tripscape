// 重点城市的程序化地标（全部由基本几何体建模，不使用外部模型文件）：
// 圣托里尼（白房蓝顶、风车、卡美尼火山岛）、北京（故宫、景山、天坛）、罗马（斗兽场、圣彼得大教堂、台伯河桥）、
// 巴黎（埃菲尔铁塔、凯旋门、塞纳河桥）、悉尼（歌剧院、海港大桥）、新加坡（滨海湾金沙、擎天树）。
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { HALF, LAND, WATER, type DioramaConfig } from './config'
import { useBuildingMaterial, useGlowMaterial, shared } from './parts'
import { hashStr, mulberry32, range } from './util'

type V3 = [number, number, number]
const Y = new THREE.Vector3(0, 1, 0)

function B({ p, s, c, r = 0, cast = true, mat, rough = 0.8 }: { p: V3; s: V3; c?: string; r?: number; cast?: boolean; mat?: THREE.Material; rough?: number }) {
  return (
    <mesh position={p} scale={s} rotation={[0, r, 0]} castShadow={cast} receiveShadow material={mat}>
      <boxGeometry />
      {!mat && <meshStandardMaterial color={c} roughness={rough} />}
    </mesh>
  )
}
function Cyl({ p, r, h, c, seg = 24, top, mat }: { p: V3; r: number; h: number; c?: string; seg?: number; top?: number; mat?: THREE.Material }) {
  return (
    <mesh position={p} castShadow receiveShadow material={mat}>
      <cylinderGeometry args={[top ?? r, r, h, seg]} />
      {!mat && <meshStandardMaterial color={c} roughness={0.75} />}
    </mesh>
  )
}
/** 四坡屋顶（四棱锥按长宽拉伸） */
function Roof({ p, w, d, h, c, r = 0, mat }: { p: V3; w: number; d: number; h: number; c?: string; r?: number; mat?: THREE.Material }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, r + Math.PI / 4, 0]} scale={[w * 0.7071, h, d * 0.7071]} castShadow receiveShadow material={mat}>
      <coneGeometry args={[1, 1, 4]} />
      {!mat && <meshStandardMaterial color={c} roughness={0.7} flatShading />}
    </mesh>
  )
}
function Dome({ p, r, c, sy = 1 }: { p: V3; r: number; c: string; sy?: number }) {
  return (
    <mesh position={p} scale={[r, r * sy, r]} castShadow>
      <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={c} roughness={0.5} />
    </mesh>
  )
}
const ground = (cfg: DioramaConfig, x: number, z: number) => Math.max(cfg.height(x, z), WATER)

/** 跨水桥：在给定 x 处沿 z 方向寻找水面并架桥（或给定方向） */
function Bridges({ cfg, xs, color = '#cdbf9f', width = 0.14 }: { cfg: DioramaConfig; xs: number[]; color?: string; width?: number }) {
  const spans = useMemo(() => {
    const out: { x: number; z0: number; z1: number }[] = []
    for (const x of xs) {
      let z0: number | null = null
      for (let z = -HALF + 0.1; z < HALF - 0.1; z += 0.02) {
        const w = cfg.height(x, z) < WATER
        if (w && z0 === null) z0 = z
        if (!w && z0 !== null) {
          out.push({ x, z0: z0 - 0.1, z1: z + 0.1 })
          z0 = null
        }
      }
    }
    return out
  }, [cfg, xs])
  return (
    <group>
      {spans.map((s, i) => (
        <group key={i}>
          <B p={[s.x, LAND - 0.02, (s.z0 + s.z1) / 2]} s={[width, 0.05, s.z1 - s.z0]} c={color} />
          <B p={[s.x, LAND - 0.1, (s.z0 + s.z1) / 2]} s={[width * 0.6, 0.14, 0.06]} c={color} />
        </group>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------- 圣托里尼
function Santorini({ cfg }: { cfg: DioramaConfig }) {
  const wall = useBuildingMaterial('#5a7fa8', '#ffc979')
  const houses = useMemo(() => {
    const r = mulberry32(hashStr('santorini-houses'))
    const cx = -0.6, cz = 1.9, R = 3.7
    const out: { x: number; z: number; y: number; base: number; w: number; d: number; h: number; rot: number; dome: boolean; vault: boolean }[] = []
    for (let a = -3.2; a < 1.75; a += 0.03) {
      for (let k = -2; k < 6; k++) {
        if (r() < 0.22) continue
        const rr = R + 0.32 - k * 0.12 + range(r, -0.04, 0.04) + (k < 0 ? -k * 0.22 + r() * 0.2 : 0)
        const x = cx + Math.cos(a) * rr
        const z = cz + Math.sin(a) * rr
        if (Math.abs(x) > HALF - 0.2 || Math.abs(z) > HALF - 0.2) continue
        const g = cfg.height(x, z)
        if (g < 1.0) continue
        const topH = cfg.height(cx + Math.cos(a) * (R + 0.45), cz + Math.sin(a) * (R + 0.45))
        const y = k <= 0 ? g : Math.max(g, topH - k * 0.17)
        if (k > 0 && y - g > 0.3) continue
        out.push({ x, z, y, base: g, w: range(r, 0.1, 0.17), d: range(r, 0.09, 0.15), h: range(r, 0.07, 0.13), rot: -a + range(r, -0.15, 0.15), dome: r() < 0.09, vault: r() < 0.18 })
      }
    }
    return out
  }, [cfg])
  const body = useRef<THREE.InstancedMesh>(null)
  const plinth = useRef<THREE.InstancedMesh>(null)
  const vaults = houses.filter((h) => h.vault && !h.dome)
  const domes = houses.filter((h) => h.dome)
  const vRef = useRef<THREE.InstancedMesh>(null)
  const dRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3()
    houses.forEach((h, i) => {
      q.setFromAxisAngle(Y, h.rot)
      body.current!.setMatrixAt(i, m.compose(p.set(h.x, h.y + h.h / 2, h.z), q, s.set(h.w, h.h, h.d)))
      const ph = Math.max(0.01, h.y - h.base + 0.04)
      plinth.current!.setMatrixAt(i, m.compose(p.set(h.x, h.y - ph / 2, h.z), q, s.set(h.w * 1.08, ph, h.d * 1.08)))
    })
    vaults.forEach((h, i) => {
      q.setFromAxisAngle(Y, h.rot)
      vRef.current!.setMatrixAt(i, m.compose(p.set(h.x, h.y + h.h, h.z), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)), s.set(h.d * 0.45, h.w * 0.98, h.d * 0.45)))
    })
    domes.forEach((h, i) => {
      dRef.current!.setMatrixAt(i, m.compose(p.set(h.x, h.y + h.h, h.z), q.identity(), s.set(Math.min(h.w, h.d) * 0.48, Math.min(h.w, h.d) * 0.55, Math.min(h.w, h.d) * 0.48)))
    })
    for (const mm of [body.current, plinth.current, vRef.current, dRef.current]) {
      if (!mm) continue
      mm.instanceMatrix.needsUpdate = true
      mm.computeBoundingSphere()
    }
  }, [houses, vaults, domes])
  const sails = useRef<THREE.Group[]>([])
  useFrame((_, dt) => sails.current.forEach((g, i) => g && (g.rotation.z += dt * (0.5 + i * 0.1))))
  const mills = [1.45, 1.6, -3.1].map((a) => {
    const x = -0.6 + Math.cos(a) * 4.3, z = 1.9 + Math.sin(a) * 4.3
    return { x, z, y: cfg.height(x, z), a }
  }).filter((m) => Math.abs(m.x) < HALF - 0.2 && Math.abs(m.z) < HALF - 0.2 && m.y > 1)
  const church = (() => {
    const a = -0.9, x = -0.6 + Math.cos(a) * 4.05, z = 1.9 + Math.sin(a) * 4.05
    return { x, z, y: cfg.height(x, z), a }
  })()
  return (
    <group>
      <instancedMesh ref={plinth} args={[undefined, undefined, houses.length]} receiveShadow castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#f3efe6" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={body} args={[undefined, wall, houses.length]} castShadow receiveShadow>
        <boxGeometry />
      </instancedMesh>
      {vaults.length > 0 && (
        <instancedMesh ref={vRef} args={[undefined, undefined, vaults.length]} castShadow>
          <cylinderGeometry args={[1, 1, 1, 12, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#fbfaf6" roughness={0.8} />
        </instancedMesh>
      )}
      {domes.length > 0 && (
        <instancedMesh ref={dRef} args={[undefined, undefined, domes.length]} castShadow>
          <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2f5aa8" roughness={0.45} />
        </instancedMesh>
      )}
      {/* 蓝顶教堂与钟楼 */}
      <group position={[church.x, church.y, church.z]} rotation={[0, -church.a, 0]}>
        <B p={[0, 0.11, 0]} s={[0.26, 0.22, 0.22]} c="#fbfaf6" />
        <Cyl p={[0, 0.25, 0]} r={0.09} h={0.06} c="#fbfaf6" />
        <Dome p={[0, 0.28, 0]} r={0.1} c="#2f5aa8" sy={1.1} />
        <B p={[0.17, 0.2, 0.05]} s={[0.08, 0.4, 0.08]} c="#fbfaf6" />
        <Dome p={[0.17, 0.4, 0.05]} r={0.045} c="#2f5aa8" />
      </group>
      {mills.map((m, i) => (
        <group key={i} position={[m.x, m.y, m.z]} rotation={[0, -m.a + Math.PI / 2, 0]}>
          <Cyl p={[0, 0.16, 0]} r={0.075} top={0.065} h={0.32} c="#fbfaf6" seg={14} />
          <mesh position={[0, 0.37, 0]} castShadow>
            <coneGeometry args={[0.085, 0.12, 14]} />
            <meshStandardMaterial color="#8a6a4e" roughness={0.9} />
          </mesh>
          <group position={[0, 0.3, 0.09]} ref={(g) => g && (sails.current[i] = g)}>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <mesh key={k} rotation={[0, 0, (k * Math.PI) / 3]} position={[0, 0, 0]}>
                <boxGeometry args={[0.006, 0.42, 0.006]} />
                <meshStandardMaterial color="#5a4a3c" />
              </mesh>
            ))}
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <mesh key={`s${k}`} rotation={[0, 0, (k * Math.PI) / 3]} position={[0, 0, 0.002]}>
                <planeGeometry args={[0.05, 0.19]} />
                <meshStandardMaterial color="#f4f1e8" side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------- 北京
function Hall({ p, w, d, h, roof = '#d9a43a', wall = '#9a3324', terrace = 0, double = true, r = 0 }: { p: V3; w: number; d: number; h: number; roof?: string; wall?: string; terrace?: number; double?: boolean; r?: number }) {
  const [x, y, z] = p
  return (
    <group position={[x, y, z]} rotation={[0, r, 0]}>
      {Array.from({ length: terrace }).map((_, i) => (
        <B key={i} p={[0, 0.025 + i * 0.05, 0]} s={[w + 0.3 - i * 0.1, 0.05, d + 0.3 - i * 0.1]} c="#efece4" />
      ))}
      <B p={[0, terrace * 0.05 + h / 2, 0]} s={[w, h, d]} c={wall} />
      {double && <Roof p={[0, terrace * 0.05 + h * 0.62, 0]} w={w + 0.12} d={d + 0.12} h={0.07} c={roof} />}
      <Roof p={[0, terrace * 0.05 + h, 0]} w={w + 0.08} d={d + 0.08} h={Math.min(w, d) * 0.42} c={roof} />
    </group>
  )
}
function Beijing({ cfg }: { cfg: DioramaConfig }) {
  const cx = -0.6, cz = -0.4
  const W = 3.1, D = 4.0
  const g = LAND
  const red = '#8f2f23'
  const side = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number }[] = []
    for (let i = 0; i < 6; i++)
      for (const sx of [-1, 1]) out.push({ x: cx + sx * (0.95 + (i % 2) * 0.25), z: cz - 1.5 + i * 0.6, w: 0.32, d: 0.22 })
    return out
  }, [])
  const tH = { x: 2.7, z: 2.9 }
  return (
    <group>
      {/* 宫墙与角楼 */}
      <B p={[cx, g + 0.08, cz - D / 2]} s={[W, 0.16, 0.07]} c={red} />
      <B p={[cx, g + 0.08, cz + D / 2]} s={[W, 0.16, 0.07]} c={red} />
      <B p={[cx - W / 2, g + 0.08, cz]} s={[0.07, 0.16, D]} c={red} />
      <B p={[cx + W / 2, g + 0.08, cz]} s={[0.07, 0.16, D]} c={red} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <Hall key={i} p={[cx + (sx * W) / 2, g + 0.16, cz + (sz * D) / 2]} w={0.18} d={0.18} h={0.08} double />
      ))}
      {/* 午门（南）与神武门（北） */}
      <Hall p={[cx, g, cz + D / 2]} w={0.9} d={0.22} h={0.24} double />
      <B p={[cx - 0.42, g + 0.12, cz + D / 2 + 0.25]} s={[0.16, 0.24, 0.5]} c={red} />
      <B p={[cx + 0.42, g + 0.12, cz + D / 2 + 0.25]} s={[0.16, 0.24, 0.5]} c={red} />
      <Hall p={[cx, g + 0.08, cz - D / 2]} w={0.5} d={0.18} h={0.12} />
      {/* 中轴三大殿：白色须弥座台基 */}
      <Hall p={[cx, g, cz + 0.2]} w={0.92} d={0.42} h={0.2} terrace={3} />
      <Hall p={[cx, g, cz - 0.55]} w={0.4} d={0.4} h={0.14} terrace={3} double={false} />
      <Hall p={[cx, g, cz - 1.1]} w={0.75} d={0.34} h={0.17} terrace={2} />
      <Hall p={[cx, g, cz + 1.2]} w={0.6} d={0.22} h={0.15} terrace={1} />
      {side.map((s, i) => (
        <Hall key={`s${i}`} p={[s.x, g, s.z]} w={s.w} d={s.d} h={0.1} double={false} />
      ))}
      {/* 中轴御道 */}
      <B p={[cx, g + 0.005, cz + 0.7]} s={[0.14, 0.01, 2.6]} c="#e9e5da" cast={false} />
      {/* 景山万春亭 */}
      <group position={[cx, ground(cfg, cx, -3.4), -3.4]}>
        <Cyl p={[0, 0.07, 0]} r={0.09} h={0.14} c={red} seg={8} />
        <Roof p={[0, 0.14, 0]} w={0.24} d={0.24} h={0.12} c="#d9a43a" />
      </group>
      {/* 天坛祈年殿：三层圆台 + 三重蓝色攒尖顶 */}
      <group position={[tH.x, g, tH.z]}>
        <Cyl p={[0, 0.025, 0]} r={0.8} h={0.05} c="#f1eee7" seg={40} />
        <Cyl p={[0, 0.075, 0]} r={0.66} h={0.05} c="#f4f2ec" seg={40} />
        <Cyl p={[0, 0.125, 0]} r={0.52} h={0.05} c="#f7f5f0" seg={40} />
        <Cyl p={[0, 0.23, 0]} r={0.28} h={0.16} c="#9a3324" seg={24} />
        <mesh position={[0, 0.36, 0]} castShadow>
          <coneGeometry args={[0.4, 0.12, 24]} />
          <meshStandardMaterial color="#2c4f8c" roughness={0.5} />
        </mesh>
        <Cyl p={[0, 0.45, 0]} r={0.22} h={0.08} c="#9a3324" seg={24} />
        <mesh position={[0, 0.54, 0]} castShadow>
          <coneGeometry args={[0.32, 0.12, 24]} />
          <meshStandardMaterial color="#2c4f8c" roughness={0.5} />
        </mesh>
        <Cyl p={[0, 0.62, 0]} r={0.16} h={0.07} c="#9a3324" seg={24} />
        <mesh position={[0, 0.73, 0]} castShadow>
          <coneGeometry args={[0.24, 0.17, 24]} />
          <meshStandardMaterial color="#2c4f8c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.84, 0]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshStandardMaterial color="#d9a43a" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- 罗马
function useColosseumMaterial() {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#d8c6a2', roughness: 0.85, side: THREE.DoubleSide })
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = uv;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tiers = 4.0;
        float row = floor(vU.y * tiers);
        vec2 f = vec2(fract(vU.x * 80.0), fract(vU.y * tiers));
        float arch = 0.0;
        if (row < 3.0) {
          vec2 c = vec2(0.5, 0.62);
          float body = step(0.22, f.x) * step(f.x, 0.78) * step(0.08, f.y) * step(f.y, 0.62);
          float top = step(length((f - c) * vec2(1.0, 1.3)), 0.28) * step(0.62, f.y);
          arch = max(body, top);
        } else {
          arch = step(0.42, f.x) * step(f.x, 0.58) * step(0.4, f.y) * step(f.y, 0.62);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.2, 0.17), arch * 0.85);`,
      )
    }
    return m
  }, [])
}
function Rome({ cfg }: { cfg: DioramaConfig }) {
  const mat = useColosseumMaterial()
  const outer = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 96, 4, true)
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i))
      // 外环一侧坍塌（真实斗兽场的南侧外墙缺失）
      if (pos.getY(i) > 0.2 && a > 0.4 && a < 2.2) pos.setY(i, 0.5 - 0.25 * (1 - Math.abs(a - 1.3) / 0.9))
    }
    geo.computeVertexNormals()
    return geo
  }, [])
  const C = { x: 2.3, z: 2.2 }
  const g = ground(cfg, C.x, C.z)
  const S = { x: -2.7, z: -2.3 }
  const gs = ground(cfg, S.x, S.z)
  const cols = useMemo(() => {
    const out: V3[] = []
    for (const sgn of [-1, 1])
      for (let a = 0.35; a < 2.6; a += 0.16) out.push([S.x + 0.75 + Math.sin(a) * 0.55, 0, S.z + sgn * (0.1 + (1 - Math.cos(a)) * 0.25)])
    return out
  }, [S.x, S.z])
  return (
    <group>
      {/* 斗兽场 */}
      <group position={[C.x, g, C.z]}>
        <mesh geometry={outer} material={mat} scale={[0.78, 0.4, 0.62]} position={[0, 0.2, 0]} castShadow receiveShadow />
        <mesh scale={[0.6, 0.3, 0.45]} position={[0, 0.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1, 1, 1, 64, 1, true]} />
          <meshStandardMaterial color="#c9b591" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {/* 看台斜面 */}
        <mesh scale={[0.78, 1, 0.62]} position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[0.6 / 0.78, 0.98, 64]} />
          <meshStandardMaterial color="#cbb894" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh scale={[0.42, 1, 0.3]} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1, 48]} />
          <meshStandardMaterial color="#b9a27c" roughness={1} />
        </mesh>
        {[-0.24, -0.12, 0, 0.12, 0.24].map((x) => (
          <B key={x} p={[x, 0.05, 0]} s={[0.015, 0.05, 0.5]} c="#9d8a69" />
        ))}
      </group>
      {/* 圣彼得大教堂与广场柱廊 */}
      <group>
        <B p={[S.x - 0.15, gs + 0.17, S.z]} s={[0.95, 0.34, 0.5]} c="#e8dcc2" />
        <B p={[S.x - 0.15, gs + 0.2, S.z]} s={[0.5, 0.4, 0.85]} c="#e4d7bb" />
        <B p={[S.x + 0.36, gs + 0.2, S.z]} s={[0.06, 0.4, 0.62]} c="#efe5cf" />
        <Cyl p={[S.x - 0.2, gs + 0.48, S.z]} r={0.2} h={0.16} c="#e8dcc2" seg={24} />
        <Dome p={[S.x - 0.2, gs + 0.56, S.z]} r={0.21} c="#a9b3b6" sy={1.25} />
        <Cyl p={[S.x - 0.2, gs + 0.87, S.z]} r={0.04} h={0.1} c="#e8dcc2" seg={10} />
        {cols.map((c, i) => (
          <Cyl key={i} p={[c[0], gs + 0.06, c[2]]} r={0.022} h={0.12} c="#eee5d1" seg={6} />
        ))}
        <mesh position={[S.x + 0.72, gs + 0.004, S.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.55, 0.4, 1]} receiveShadow>
          <circleGeometry args={[1, 40]} />
          <meshStandardMaterial color="#e3dccb" roughness={1} />
        </mesh>
      </group>
      <Bridges cfg={cfg} xs={[-3.6, -1.6, 0.2, 1.9, 3.7]} color="#d2c19c" />
    </group>
  )
}

// ---------------------------------------------------------------- 巴黎
function Paris({ cfg }: { cfg: DioramaConfig }) {
  const iron = useGlowMaterial('#7a6248', '#ffb347', 1.4)
  const E = { x: -2.4, z: 1.7 }
  const g = ground(cfg, E.x, E.z)
  const H = 2.1
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
  const A = { x: 2.2, z: -2.6 }
  const ga = ground(cfg, A.x, A.z)
  const lattice = useMemo(() => {
    // 中段与上段：四棱台，略向内凹
    const prof: THREE.Vector2[] = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const y = 0.42 + t * (H - 0.42)
      prof.push(new THREE.Vector2(0.27 * Math.pow(1 - t, 1.9) + 0.016, y))
    }
    return new THREE.LatheGeometry(prof, 4)
  }, [])
  return (
    <group>
      <group position={[E.x, g, E.z]} rotation={[0, Math.PI / 4, 0]}>
        {legs.map(([sx, sz], i) => (
          <mesh key={i} position={[sx * 0.26, 0.22, sz * 0.26]} rotation={[sz * 0.5, 0, -sx * 0.5]} material={iron} castShadow>
            <boxGeometry args={[0.1, 0.55, 0.1]} />
          </mesh>
        ))}
        {/* 拱 */}
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[0, 0.12, 0]} rotation={[0, (k * Math.PI) / 2, 0]} material={iron}>
            <torusGeometry args={[0.3, 0.016, 6, 24, Math.PI]} />
          </mesh>
        ))}
        <mesh position={[0, 0.44, 0]} material={iron} castShadow>
          <boxGeometry args={[0.46, 0.05, 0.46]} />
        </mesh>
        <mesh geometry={lattice} material={iron} rotation={[0, Math.PI / 4, 0]} castShadow />
        <mesh position={[0, 0.95, 0]} material={iron}>
          <boxGeometry args={[0.2, 0.035, 0.2]} />
        </mesh>
        <mesh position={[0, H + 0.08, 0]} material={iron}>
          <cylinderGeometry args={[0.006, 0.01, 0.16, 6]} />
        </mesh>
      </group>
      {/* 战神广场草坪 */}
      <mesh position={[E.x + 0.9, g + 0.004, E.z + 0.9]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} receiveShadow>
        <planeGeometry args={[0.45, 1.6]} />
        <meshStandardMaterial color="#8fa86f" roughness={1} />
      </mesh>
      {/* 凯旋门与星形广场 */}
      <mesh position={[A.x, ga + 0.004, A.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0.3, 0.52, 40]} />
        <meshStandardMaterial color="#cfcac0" roughness={1} />
      </mesh>
      <group position={[A.x, ga, A.z]}>
        <B p={[-0.1, 0.14, 0]} s={[0.09, 0.28, 0.13]} c="#e6dcc6" />
        <B p={[0.1, 0.14, 0]} s={[0.09, 0.28, 0.13]} c="#e6dcc6" />
        <B p={[0, 0.31, 0]} s={[0.3, 0.1, 0.13]} c="#e6dcc6" />
      </group>
      <Bridges cfg={cfg} xs={[-4.1, -3.2, -1.3, -0.2, 1.0, 2.3, 3.6]} color="#d6ccb3" width={0.12} />
    </group>
  )
}

// ---------------------------------------------------------------- 悉尼
function Shell({ p, s, r, tilt }: { p: V3; s: V3; r: number; tilt: number }) {
  return (
    <mesh position={p} rotation={[tilt, r, 0]} scale={s} castShadow receiveShadow>
      <sphereGeometry args={[1, 20, 10, 0, Math.PI, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#f6f3ea" roughness={0.35} side={THREE.DoubleSide} />
    </mesh>
  )
}
function Sydney({ cfg }: { cfg: DioramaConfig }) {
  const O = { x: 0.9, z: -1.05 }
  const go = Math.max(ground(cfg, O.x, O.z), LAND)
  const steel = '#7c8487'
  const bx = -1.9, zS = -2.0, zN = 1.55
  const deckY = LAND + 0.22
  const arch = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, deckY - 0.18, zS + 0.35), new THREE.Vector3(0, deckY + 1.15, (zS + zN) / 2), new THREE.Vector3(0, deckY - 0.18, zN - 0.35))
    return { geo: new THREE.TubeGeometry(curve, 48, 0.03, 6, false), curve }
  }, [deckY])
  const hangers = useMemo(() => {
    const out: { z: number; y: number }[] = []
    for (let i = 1; i < 14; i++) {
      const p = arch.curve.getPoint(i / 14)
      if (p.y > deckY + 0.04) out.push({ z: p.z, y: p.y })
    }
    return out
  }, [arch, deckY])
  // 两组主壳 + 餐厅小壳（白色帆形屋顶）
  const shells: { dz: number; dx: number; sc: number; dir: number }[] = [
    { dx: -0.16, dz: 0.3, sc: 1, dir: 1 }, { dx: -0.16, dz: 0.03, sc: 0.85, dir: -1 }, { dx: -0.16, dz: -0.2, sc: 0.65, dir: 1 },
    { dx: 0.18, dz: 0.24, sc: 0.85, dir: 1 }, { dx: 0.18, dz: 0.0, sc: 0.72, dir: -1 }, { dx: 0.18, dz: -0.2, sc: 0.55, dir: 1 },
    { dx: 0.0, dz: -0.55, sc: 0.45, dir: 1 },
  ]
  return (
    <group>
      <group position={[O.x, go, O.z]} rotation={[0, 0.25, 0]}>
        <B p={[0, 0.04, -0.05]} s={[0.7, 0.08, 1.15]} c="#cdb48e" />
        {shells.map((s, i) => (
          <Shell key={i} p={[s.dx, 0.08, s.dz]} s={[0.15 * s.sc, 0.42 * s.sc, 0.27 * s.sc]} r={s.dir > 0 ? 0 : Math.PI} tilt={0} />
        ))}
      </group>
      {/* 海港大桥 */}
      <group position={[bx, 0, 0]}>
        {[-0.1, 0.1].map((dx) => (
          <mesh key={dx} geometry={arch.geo} position={[dx, 0, 0]} castShadow>
            <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
          </mesh>
        ))}
        <B p={[0, deckY, (zS + zN) / 2]} s={[0.26, 0.04, zN - zS]} c="#6f7679" />
        {hangers.map((h, i) => (
          <group key={i}>
            <B p={[-0.1, (h.y + deckY) / 2, h.z]} s={[0.008, h.y - deckY, 0.008]} c={steel} cast={false} />
            <B p={[0.1, (h.y + deckY) / 2, h.z]} s={[0.008, h.y - deckY, 0.008]} c={steel} cast={false} />
          </group>
        ))}
        {[zS + 0.32, zN - 0.32].map((z) => (
          <group key={z}>
            <B p={[-0.12, deckY + 0.05, z]} s={[0.1, 0.5, 0.14]} c="#c9b896" />
            <B p={[0.12, deckY + 0.05, z]} s={[0.1, 0.5, 0.14]} c="#c9b896" />
          </group>
        ))}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- 新加坡
function Singapore({ cfg }: { cfg: DioramaConfig }) {
  const glass = useBuildingMaterial('#6d8a95', '#ffd38a')
  const glow = useGlowMaterial('#2f4f4a', '#7fd6c2', 1.6)
  const M = { x: 2.55, z: 1.3 }
  const g = ground(cfg, M.x, M.z)
  const trees = useMemo(() => {
    const r = mulberry32(hashStr('supertrees'))
    return Array.from({ length: 9 }, () => ({ x: 3.3 + range(r, -0.7, 0.7), z: 3.5 + range(r, -0.6, 0.6), h: range(r, 0.35, 0.75) }))
  }, [])
  return (
    <group>
      {/* 滨海湾金沙：三座塔楼 + 顶部空中花园 */}
      <group position={[M.x, g, M.z]}>
        {[-0.45, 0, 0.45].map((dz) => (
          <group key={dz} position={[0, 0, dz]}>
            <mesh position={[-0.06, 0.7, 0]} rotation={[0, 0, 0.05]} material={glass} castShadow receiveShadow>
              <boxGeometry args={[0.1, 1.4, 0.3]} />
            </mesh>
            <mesh position={[0.08, 0.68, 0]} rotation={[0, 0, -0.07]} material={glass} castShadow receiveShadow>
              <boxGeometry args={[0.1, 1.36, 0.3]} />
            </mesh>
          </group>
        ))}
        <B p={[0, 1.44, -0.12]} s={[0.24, 0.05, 1.6]} c="#e8ece9" />
        <B p={[0, 1.48, -0.12]} s={[0.18, 0.03, 1.5]} c="#7da66f" />
        <B p={[-0.35, 0.08, 0]} s={[0.4, 0.16, 1.3]} c="#dfe3e1" />
      </group>
      {/* 滨海湾花园擎天树 */}
      {trees.map((t, i) => {
        const y = ground(cfg, t.x, t.z)
        return (
          <group key={i} position={[t.x, y, t.z]}>
            <mesh position={[0, t.h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.04, t.h, 8]} />
              <meshStandardMaterial color="#5b6b5c" roughness={0.8} />
            </mesh>
            <mesh position={[0, t.h + 0.04, 0]} rotation={[Math.PI, 0, 0]} material={glow} castShadow>
              <coneGeometry args={[0.15, 0.12, 10, 1, true]} />
            </mesh>
          </group>
        )
      })}
      {/* 花穹与云雾林温室 */}
      {[
        [3.95, 2.55, 0.32],
        [3.95, 3.25, 0.26],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x, ground(cfg, x, z), z]} scale={[r, r * 0.55, r * 1.3]} castShadow>
          <sphereGeometry args={[1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#cfe0e3" roughness={0.15} transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------- 东京 / 京都：五重塔（木构、深色瓦、相轮）
function Pagoda({ cfg }: { cfg: DioramaConfig }) {
  const P = cfg.slug === 'kyoto' ? { x: -1.2, z: 0.6 } : { x: -2.6, z: -1.6 }
  const g = ground(cfg, P.x, P.z)
  const tiers = [0, 1, 2, 3, 4]
  return (
    <group position={[P.x, g, P.z]}>
      <B p={[0, 0.03, 0]} s={[0.5, 0.06, 0.5]} c="#d8d2c4" />
      {tiers.map((i) => {
        const w = 0.3 - i * 0.035
        const y = 0.06 + i * 0.17
        return (
          <group key={i}>
            <B p={[0, y + 0.06, 0]} s={[w, 0.12, w]} c="#a8432f" />
            <Roof p={[0, y + 0.12, 0]} w={w + 0.2} d={w + 0.2} h={0.07} c="#3d4245" />
          </group>
        )
      })}
      <Cyl p={[0, 0.06 + 5 * 0.17 + 0.12, 0]} r={0.012} h={0.26} c="#b08d4a" seg={6} />
      <B p={[0.55, 0.06, 0.25]} s={[0.4, 0.12, 0.28]} c="#a8432f" />
      <Roof p={[0.55, 0.12, 0.25]} w={0.56} d={0.42} h={0.12} c="#3d4245" />
    </group>
  )
}

export function Landmark({ cfg }: { cfg: DioramaConfig }) {
  if (cfg.slug === 'tokyo' || cfg.slug === 'kyoto') return <Pagoda cfg={cfg} />
  const map: Record<string, (p: { cfg: DioramaConfig }) => ReactNode> = { santorini: Santorini, beijing: Beijing, rome: Rome, paris: Paris, sydney: Sydney, singapore: Singapore }
  const C = cfg.landmark ? map[cfg.landmark] : null
  void shared
  return C ? <C cfg={cfg} /> : null
}

