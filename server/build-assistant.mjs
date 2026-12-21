// 使用 Vite 内置的 rolldown 将 src/server/assistant-core.ts 打包为单文件 Node ESM，
// 供生产环境 /opt/tripscape-api/account-server.mjs 零依赖直接加载。
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { rolldown } from 'rolldown'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT_DIR = path.join(ROOT, 'dist-server')
const OUT_FILE = path.join(OUT_DIR, 'assistant-core.mjs')

await mkdir(OUT_DIR, { recursive: true })

const bundle = await rolldown({
  input: path.join(ROOT, 'src/server/assistant-core.ts'),
  platform: 'node',
})

await bundle.write({
  file: OUT_FILE,
  format: 'esm',
  inlineDynamicImports: true,
  minify: true,
})

await bundle.close()
console.log(`Built ${OUT_FILE}`)
