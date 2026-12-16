// Cloudflare Pages Functions：/api/assistant（G4 AI 助手）
// 提供商由环境变量 AI_PROVIDER 选择：gemini（默认，免费层，需 Secret GEMINI_API_KEY）| deepseek（需 Secret DEEPSEEK_API_KEY）| workers-ai | anthropic。
// 密钥只从 Pages 项目的环境变量 / Secrets（本地为 .dev.vars）读取。
// 可选绑定 KV 命名空间 RATE_LIMIT，用于跨实例的每 IP 每小时限流（未绑定时使用实例内存兜底）。
import { handleAssistant, type AssistantEnv } from '../../src/server/assistant-core'

interface PagesContext {
  request: Request
  env: AssistantEnv
}

export const onRequest = async ({ request, env }: PagesContext): Promise<Response> =>
  handleAssistant(request, env, request.headers.get('CF-Connecting-IP') || 'unknown')
