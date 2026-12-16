// 地球仪着色器：真彩地表（日夜过渡、海面高光、地形起伏、云影、蓝色边缘）、云层、外层大气辉光。
// 颜色贴图（日间、夜灯）为 sRGB，数据贴图（地形、高光、云）保持线性；输出统一经 colorspace_fragment 转换。
import * as THREE from 'three'

const black = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  t.needsUpdate = true
  return t
}

const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPosW = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

/** 地表：sunDir 为世界坐标下指向太阳的单位向量；cloudOffset 让云影与云层同步转动 */
export function makeEarthMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      dayMap: { value: null as THREE.Texture | null },
      nightMap: { value: black() },
      specMap: { value: black() },
      bumpMap: { value: black() },
      cloudMap: { value: black() },
      sunDir: { value: new THREE.Vector3(1, 0, 0) },
      cloudOffset: { value: 0 },
      bumpScale: { value: 0.016 },
      nightAmt: { value: 0 },
      cloudShadow: { value: 0 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform sampler2D specMap;
      uniform sampler2D bumpMap;
      uniform sampler2D cloudMap;
      uniform vec3 sunDir;
      uniform float cloudOffset;
      uniform float bumpScale;
      uniform float nightAmt;
      uniform float cloudShadow;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;

      // 屏幕空间导数求凹凸法线（与 three.js bumpmap 同一做法）
      vec3 bumpNormal(vec3 N) {
        vec2 dx = dFdx(vUv);
        vec2 dy = dFdy(vUv);
        float h = texture2D(bumpMap, vUv).r;
        vec2 dH = bumpScale * vec2(texture2D(bumpMap, vUv + dx).r - h, texture2D(bumpMap, vUv + dy).r - h);
        vec3 sx = dFdx(vPosW);
        vec3 sy = dFdy(vPosW);
        vec3 r1 = cross(sy, N);
        vec3 r2 = cross(N, sx);
        float det = dot(sx, r1);
        vec3 grad = sign(det) * (dH.x * r1 + dH.y * r2);
        return normalize(abs(det) * N - grad);
      }

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 L = normalize(sunDir);
        vec3 Nb = bumpNormal(N);

        vec3 day = texture2D(dayMap, vUv).rgb;
        float dayMix = smoothstep(-0.22, 0.3, dot(N, L));
        float lit = clamp(dot(Nb, L), 0.0, 1.0);
        vec3 dayCol = day * (0.24 + 1.02 * lit);
        // 背光面保留约两成日间颜色，夜灯以暖色叠加
        vec3 nightCol = day * 0.2 + texture2D(nightMap, vUv).rgb * vec3(1.0, 0.8, 0.52) * nightAmt;
        vec3 col = mix(nightCol, dayCol, dayMix);

        float cloud = texture2D(cloudMap, vUv - vec2(cloudOffset, 0.0)).r;
        col *= 1.0 - cloudShadow * cloud * dayMix;

        // 海面高光：specular 贴图里海洋为白
        float sea = texture2D(specMap, vUv).r;
        vec3 H = normalize(L + V);
        float NH = max(dot(N, H), 0.0);
        col += vec3(0.82, 0.9, 1.0) * sea * (pow(NH, 80.0) * 0.6 + pow(NH, 10.0) * 0.07) * dayMix;

        // 大气：视线掠过的边缘偏蓝
        // 内侧 fresnel：紧贴边缘的一圈明亮浅蓝，向内很快淡出
        float rim = 1.0 - max(dot(N, V), 0.0);
        float fres = pow(rim, 3.2);
        vec3 atm = vec3(0.36, 0.64, 1.0);
        float sunSide = 0.3 + 0.7 * dayMix;
        col = mix(col, atm * (0.4 + 0.85 * dayMix), fres * 0.88);
        col += atm * pow(rim, 7.0) * 0.75 * sunSide;

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}

/** 云层：灰度云图当 alpha，迎光面白、背光面暗 */
export function makeCloudMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      map: { value: null as THREE.Texture | null },
      sunDir: { value: new THREE.Vector3(1, 0, 0) },
      opacity: { value: 0.92 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 sunDir;
      uniform float opacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 L = normalize(sunDir);
        vec3 V = normalize(cameraPosition - vPosW);
        float a = texture2D(map, vUv).r;
        float nl = dot(N, L);
        float d = smoothstep(-0.25, 0.35, nl);
        vec3 c = vec3(1.0) * (0.09 + 0.95 * d * (0.35 + 0.65 * clamp(nl, 0.0, 1.0)));
        // 贴近边缘时云略淡，让蓝色大气透出来
        float edge = 1.0 - 0.55 * pow(1.0 - max(dot(N, V), 0.0), 3.0);
        gl_FragColor = vec4(c, a * opacity * edge);
        #include <colorspace_fragment>
      }
    `,
  })
}

/** 外层辉光：按视线与地心的最近距离（以地球半径计）衰减，叠加混合；迎光一侧更亮 */
export function makeGlowMaterial(shell: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      sunDir: { value: new THREE.Vector3(1, 0, 0) },
      color: { value: new THREE.Color(0.36, 0.64, 1.0) },
      shell: { value: shell },
      strength: { value: 1.35 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPosW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 sunDir;
      uniform vec3 color;
      uniform float shell;
      uniform float strength;
      varying vec3 vPosW;
      void main() {
        vec3 dir = normalize(vPosW - cameraPosition);
        float along = dot(-cameraPosition, dir);
        vec3 closest = cameraPosition + dir * along;
        float b = length(closest);
        // 薄而锐利：贴着地球边缘最亮，向外指数衰减；边缘内侧（球面细分造成的缝隙）按最亮处理，避免出现虚线
        float x = max(b - 1.0, 0.0) / (shell - 1.0);
        float glow = exp(-x * 5.0) * (1.0 - smoothstep(0.6, 1.0, x));
        float s = dot(normalize(closest), normalize(sunDir));
        float tint = 0.3 + 0.7 * smoothstep(-0.45, 0.55, s);
        gl_FragColor = vec4(color * glow * tint * strength, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}

/** 柔光圆点贴图：实心白点 + 半透明光晕（城市标记、太阳光晕共用做法） */
let dotTex: THREE.CanvasTexture | null = null
export function markerTexture() {
  if (dotTex) return dotTex
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const halo = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  halo.addColorStop(0, 'rgba(255,255,255,0.7)')
  halo.addColorStop(0.28, 'rgba(255,255,255,0.42)')
  halo.addColorStop(0.55, 'rgba(255,255,255,0.2)')
  halo.addColorStop(0.8, 'rgba(255,255,255,0.07)')
  halo.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = halo
  g.fillRect(0, 0, s, s)
  g.shadowColor = 'rgba(255,255,255,1)'
  g.shadowBlur = s * 0.08
  g.beginPath()
  g.arc(s / 2, s / 2, s * 0.13, 0, Math.PI * 2)
  g.fillStyle = '#ffffff'
  g.fill()
  dotTex = new THREE.CanvasTexture(c)
  dotTex.colorSpace = THREE.SRGBColorSpace
  return dotTex
}

let glowTex: THREE.CanvasTexture | null = null
export function glowTexture() {
  if (glowTex) return glowTex
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.18, 'rgba(255,255,255,0.55)')
  r.addColorStop(0.45, 'rgba(255,255,255,0.14)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, s, s)
  glowTex = new THREE.CanvasTexture(c)
  glowTex.colorSpace = THREE.SRGBColorSpace
  return glowTex
}
