// 加载 public/models/tripscape-kit.glb（Kenney CC0 模型，经 scripts/build-models.mjs 烘焙顶点色并 meshopt 压缩），
// 按模型分组用 InstancedMesh 绘制：base 部件用顶点色，foliage（叶片/草）部件按实例着色。
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Placed } from './flora'

export const KIT_URL = '/models/tripscape-kit.glb'

export interface KitModel {
  base?: THREE.BufferGeometry
  foliage?: THREE.BufferGeometry
  size: { w: number; d: number; h: number }
}

export function useKit(): Record<string, KitModel> {
  // 第二个参数 false：不使用 Draco（避免从外部 CDN 加载解码器）；第三个参数 true：meshopt 解码器随 three-stdlib 打包
  const gltf = useGLTF(KIT_URL, false, true)
  return useMemo(() => {
    const out: Record<string, KitModel> = {}
    gltf.scene.children.forEach((node) => {
      const m: KitModel = { size: (node.userData?.size as KitModel['size']) ?? { w: 1, d: 1, h: 1 } }
      node.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        if (o.name.endsWith('#foliage')) m.foliage = mesh.geometry
        else m.base = mesh.geometry
      })
      const ud = node.userData as { kit?: string; file?: string }
      // GLTFLoader 会去掉节点名中的“/”，所以用 extras（userData）里的 kit 与文件名作为键
      const key = ud.kit && ud.file ? `${ud.kit}/${ud.file.replace(/\.glb$/, '')}` : node.name
      out[key] = m
    })
    return out
  }, [gltf])
}
useGLTF.preload(KIT_URL, false, true)

const baseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, flatShading: true })
const leafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, flatShading: true })
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpC = new THREE.Color()
const Y = new THREE.Vector3(0, 1, 0)

function Group({ model, items, shadows }: { model: KitModel; items: Placed[]; shadows: boolean }) {
  const base = useRef<THREE.InstancedMesh>(null)
  const leaf = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    items.forEach((it, i) => {
      tmpQ.setFromAxisAngle(Y, it.rot)
      tmpS.set(it.h * it.sx, it.h, it.h * it.sx)
      tmpP.set(it.x, it.y, it.z)
      tmpM.compose(tmpP, tmpQ, tmpS)
      base.current?.setMatrixAt(i, tmpM)
      if (leaf.current) {
        leaf.current.setMatrixAt(i, tmpM)
        leaf.current.setColorAt(i, tmpC.set(it.leaf ?? '#6c9658'))
      }
    })
    for (const m of [base.current, leaf.current]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [items])
  return (
    <>
      {model.base && <instancedMesh ref={base} args={[model.base, baseMat, items.length]} castShadow={shadows} receiveShadow />}
      {model.foliage && <instancedMesh ref={leaf} args={[model.foliage, leafMat, items.length]} castShadow={shadows} receiveShadow />}
    </>
  )
}

/** 按模型分组的实例化场景物件 */
export function KitScatter({ items, shadows = true }: { items: Placed[]; shadows?: boolean }) {
  const kit = useKit()
  const groups = useMemo(() => {
    const g = new Map<string, Placed[]>()
    for (const it of items) if (kit[it.model]) g.set(it.model, [...(g.get(it.model) ?? []), it])
    return [...g.entries()]
  }, [items, kit])
  return (
    <group>
      {groups.map(([name, list]) => (
        <Group key={name} model={kit[name]} items={list} shadows={shadows} />
      ))}
    </group>
  )
}

/** 船：少量实例，逐帧轻微起伏 */
export function KitBoats({ items, animate }: { items: Placed[]; animate: boolean }) {
  const kit = useKit()
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    if (!animate) return
    refs.current.forEach((g, i) => {
      if (!g) return
      g.position.y = items[i].y + Math.sin(clock.elapsedTime * 1.2 + i) * 0.008
      g.rotation.z = Math.sin(clock.elapsedTime * 0.9 + i * 2) * 0.035
    })
  })
  return (
    <group>
      {items.map((b, i) => {
        const m = kit[b.model]
        if (!m?.base) return null
        return (
          <group key={i} ref={(el) => (refs.current[i] = el)} position={[b.x, b.y, b.z]} rotation={[0, b.rot, 0]} scale={b.h}>
            <mesh geometry={m.base} material={baseMat} castShadow />
            {m.foliage && <mesh geometry={m.foliage} material={leafMat} castShadow />}
          </group>
        )
      })}
    </group>
  )
}
