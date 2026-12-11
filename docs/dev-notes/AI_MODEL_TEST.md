# Workers AI 默认模型测试记录

## 2026-12-11：本地测试受阻（未选定，暂用 Gemma 4）

目标：用 `wrangler pages dev`（端口 3501，AI 绑定走远程推理）对两个免费候选模型各问几个中文问题，选中文效果更好的做默认。

| 候选 | 接口形态（providers.ts） | 状态 |
|---|---|---|
| `@cf/google/gemma-4-26b-a4b-it` | `messages` + `max_tokens` | 未能实测 |
| `@cf/openai/gpt-oss-20b` | Responses 风格 `instructions` + `input` + `reasoning.effort: low` | 未能实测 |

受阻原因（均需要账号所有者在 Cloudflare 后台操作，本次没有代为修改账号）：

1. `wrangler pages dev` 建立远程绑定时报错：`You need to register a workers.dev subdomain before running the dev command in remote mode`。账号 API 也返回 `10007 You do not have a workers.dev subdomain`。
2. 环境里的 `CLOUDFLARE_API_TOKEN` 有效（`/user/tokens/verify` 返回 active），但调用 Workers AI（`/accounts/:id/ai/run/...`、`/ai/models/search`）返回 `10000 Authentication error`，即令牌没有 Workers AI 权限。

已验证的部分：

- 同一个 Pages Function（`functions/api/assistant.ts` → `src/server/assistant-core.ts`）在 `wrangler pages dev` 本地 workerd 中运行正常；没有 AI 绑定时 `GET` 返回 `not_configured`、`POST` 返回 503 + “AI 未配置”（`npm run test:assistant -- --url http://127.0.0.1:3501 --provider workers-ai` 三项通过）。
- 暂定默认 `@cf/google/gemma-4-26b-a4b-it`，理由：走普通 messages 接口，600 个输出 token 全部用于回答；gpt-oss-20b 是推理模型，推理 token 会占用输出上限。**这不是实测结论**，实测后按下面步骤更新。

## 如何完成实测

二选一：

**A. wrangler pages dev（推荐，和线上一致）**

1. 在 Cloudflare 后台打开一次 Workers & Pages 页面，注册 workers.dev 子域名（免费，不部署任何东西）。
2. 在项目根目录：
   ```bash
   npm run build
   npx wrangler@4 pages dev dist --port 3501 --binding WORKERS_AI_MODEL=@cf/google/gemma-4-26b-a4b-it
   npm run test:assistant -- --url http://127.0.0.1:3501 --provider workers-ai
   # 换模型再跑一遍
   npx wrangler@4 pages dev dist --port 3501 --binding WORKERS_AI_MODEL=@cf/openai/gpt-oss-20b
   ```

**B. Vite 中间件 + Workers AI REST（不需要子域名）**

1. 创建一个带 `Workers AI: Read` 权限的 API 令牌。
2. 在 `.dev.vars`（已被 .gitignore 忽略）写入：
   ```
   WORKERS_AI_ACCOUNT_ID=<账户 ID>
   WORKERS_AI_API_TOKEN=<令牌>
   WORKERS_AI_MODEL=@cf/google/gemma-4-26b-a4b-it
   ```
3. `npm run dev`，然后 `npm run test:assistant`；改 `WORKERS_AI_MODEL` 后重启再跑一遍。

比较要点：回答是否全程简体中文、是否只依据资料（问签证/门票时应答“未收录”）、是否标注 [n] 引用、600 token 内是否完整、耗时。选定后修改 `src/server/providers.ts` 的 `WORKERS_AI_DEFAULT_MODEL` 并在本文件追加记录。

## 2026-12-11 · Gemini 免费层（第三轮默认提供商）

- 用 `GET https://generativelanguage.googleapis.com/v1beta/models`（密钥放 `x-goog-api-key` 头）列出可用模型，包含 gemini-3.8-flash、gemini-3.7-flash、gemini-3.5-flash、gemini-3.5-flash-lite、gemini-flash-latest 等。
- 同一中文问题（“北京几月去比较合适？”，maxOutputTokens 600，thinkingLevel low）实测：
  - gemini-3.8-flash：503（This model is currently experiencing high demand），连续多次；
  - gemini-2.5-flash：404（no longer available to new users）；
  - gemini-3.7-flash：200 一次、503 两次；
  - gemini-3.5-flash：200，但思考 token 约 410，600 上限下有截断风险；
  - **gemini-3.5-flash-lite：200**，约 0.7–1.5 秒，几乎不占思考 token，中文回答正常。
- 结论：默认 `GEMINI_MODEL=gemini-3.5-flash-lite`，备用 `GEMINI_FALLBACK_MODELS=gemini-3.7-flash`（主模型 429/5xx 时自动尝试）。
- `npm run test:assistant -- --provider gemini`：两个问题均 HTTP 200、中文、返回结构化引用（北京 → /destinations/beijing；欧洲十月历史古迹 → 巴黎、维也纳、布拉格）。
