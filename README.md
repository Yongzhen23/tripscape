# 此程 Tripscape

> **English summary.** Tripscape (此程) is a neutral, ad-free website for discovering travel destinations and looking up information about them. It is the team project of Group 5 in *Information Architecture Design and Practice* (Department of Information Management, Peking University). The site implements the group's information architecture: an 11-page numbered sitemap, global components G1–G6, a controlled vocabulary (preferred terms vs. variants), variant-aware search, faceted browsing and three key task flows. It is a static Vite + React + TypeScript app (port 3500). All content comes from the group's 60 source items (R0001–R0060), each with a source and license. Modules with no source data are hidden, never filled in with invented data. The UI is in Simplified Chinese.

此程 Tripscape 是一个中立、无广告的旅行目的地发现与信息查阅网站，收录 5 个城市目的地（北京、罗马、悉尼、巴黎、新加坡）和 15 处景点，共 60 项素材（R0001–R0060），每条资料都注明来源与使用许可。网站不提供商业推广和预订交易，景点的预约购票只链接到官方页面；收藏、对比和推荐条件都保存在浏览器本地，不设登录。

![首页（桌面端）](docs/screenshots/home-desktop.webp)

## 课程背景

北京大学信息管理系《信息架构设计与实践》**第五小组**课程大作业。网站把小组前三次作业的成果落地为可用的网站：

| 作业 | 内容 | 在网站中的体现 |
|---|---|---|
| 作业 1 | 用户调研与功能：用户画像、使用情境与过程、功能图 | 两类用户（已有目标 / 尚未确定去处）对应“直接搜索”和“帮我找目的地”两条入口；对比、收藏、反馈等功能 |
| 作业 2 | 内容清单（C001–C048）、内容元数据总表、标记表（114 个优选术语）与标记体系说明 | `src/data/` 的结构化内容与 R 编号；`src/data/vocabulary.ts` 受控词表；全站标签与搜索变体映射 |
| 作业 3 | 网站地图、页面与区块编号、页面设计与视觉规范、导航流程、内容映射表 | 11 个编号页面与路由、G1–G6 公共组件、42 个页面区块（`data-block`）、三条任务流程、每个区块读取的素材 |

> 小组的原始课程资料（作业文档、素材原文与原图、线框原型等）**没有上传到本仓库**，只在组员本地保存于 `docs/materials/`。仓库中的 `src/data/` 与 `public/images/` 已是整理、生成好的结果，运行和构建网站不需要这些资料。

## 信息架构如何落地

### 网站地图：11 个编号页面 ↔ 路由

页面层级为两级，与网站地图一致。P2.1、P3.1 各用一个模板按对象生成页面实例；推荐、浏览、搜索、收藏和对比都链接到同一个详情页。

| 编号 | 页面 | 路由 | 组件 |
|---|---|---|---|
| P0 | 首页 | `/` | `src/pages/Home.tsx` |
| P1 | 帮我找目的地 | `/find` | `src/pages/Find.tsx` |
| P1.1 | 推荐结果 | `/find/results` | `src/pages/FindResults.tsx` |
| P2 | 浏览目的地 | `/destinations?country=&theme=` | `src/pages/Destinations.tsx` |
| P2.1 | 目的地详情（5 个实例） | `/destinations/:slug`（beijing、rome、sydney、paris、singapore） | `src/pages/DestinationDetail.tsx` |
| P3 | 浏览景点 | `/attractions?type=&theme=&country=` | `src/pages/Attractions.tsx` |
| P3.1 | 景点详情（15 个实例） | `/attractions/:slug`（mutianyu、colosseum、taj-mahal、machu-picchu、sydney-opera-house、palace-museum、qin-mausoleum、jiuzhaigou、huangshan、versailles、angkor-wat、petra、grand-canyon、iguazu-argentina、table-mountain） | `src/pages/AttractionDetail.tsx` |
| P4 | 搜索结果 | `/search?q=` | `src/pages/Search.tsx` |
| P5 | 目的地对比 | `/compare` | `src/pages/Compare.tsx` |
| P6 | 我的收藏 | `/favorites?view=&type=` | `src/pages/Favorites.tsx` |
| P7 | 关于此程 | `/about`（`#scope` `#sources` `#ia` `#credits`） | `src/pages/About.tsx` |
| — | 404 | 其他地址 | `src/pages/NotFound.tsx` |

筛选条件和检索词都写在网址参数里，从详情页返回时会保留。

### 导航系统：G1–G6 公共组件

| 编号 | 名称 | 实现 | 说明 |
|---|---|---|---|
| G1 | 全局顶部导航栏 | `components/Header.tsx` | 全部页面；Logo 回首页；当前栏目高亮；“我的收藏”有收藏时显示实时计数（为 0 时不显示徽标）；P4 不占主导航；窄屏折叠为全屏菜单 |
| G2 | 全局搜索框（按钮“直接搜索”） | `components/SearchBox.tsx` | 页头（手机端点放大镜展开）、首页入口卡、P4、404 |
| G3 | 底部悬浮对比栏 | `components/CompareBar.tsx` | 只在 P1.1、P2、P2.1、P4、P6 显示；P5 用 P5-B1 管理对比对象 |
| G4 | AI 助手侧边面板（演示版） | `components/AssistantDrawer.tsx` + `lib/assistant.ts` | P1、P2.1、P3.1；无后端、不调用外部模型，按站内素材规则化回答并附来源 |
| G5 | 反馈弹窗 | `components/FeedbackDialog.tsx` | 由 P1.1-B3、P2.1-B10、P3.1-B8 打开；五级满意度 + 资料纠错 |
| G6 | 全局页脚 | `components/Footer.tsx` | 全部页面；重申不提供商业推广与预订交易 |

另外两项导航规则（`lib/nav.ts`）：

- **返回与面包屑分开**：详情页的“返回”回到实际进入它的页面（推荐结果、搜索结果、对比、收藏……），并保留筛选、检索词和滚动位置；面包屑表示结构位置（首页 › 浏览目的地 › 北京）。
- **地理关联双向链接**：景点不挂在城市之下；P2.1-B5“景点与游览体验”与 P3.1-B7“所属目的地”互相链接，只链接已存在的页面。

### 标签系统：标记表优选术语

- 导航、按钮、筛选字段、模块标题一律使用标记表的**优选术语**：帮我找目的地、直接搜索、加入对比、查看对比、收藏、修改条件、提交反馈、清空条件；旅行预算 / 旅行天数 / 出行月份 / 兴趣标签；信息来源 / 更新时间 / 使用许可。
- 景点名称统一用优选术语（如“故宫博物院”“秦始皇帝陵博物院”“吴哥窟”“伊瓜苏国家公园（阿根廷）”），别称和外文名作为**变体**保存在 `src/data/attractions.ts` 的 `variants`，只用于搜索匹配。
- **维度分离**：父子关系只在同一维度内建立。“景观类型”（自然景观 › 山岳景观…；人文景观 › 古代建筑 › 宫殿建筑…）与“旅行主题”（自然风光、历史文化、美食、城市漫步、户外体验、休闲度假）分开存储、分开筛选，界面上也用不同样式（景观类型为描边标签，旅行主题为薄荷底标签）。同样区分：“出行月份”（用户填写）≠“适宜月份”（目的地资料），“旅行预算”（用户填写）≠“参考费用”（网站资料）。
- **范围不同的词不作变体**：如“长城”与“慕田峪长城”、“吴哥考古公园”与“吴哥窟”、“伊瓜苏瀑布”与“伊瓜苏国家公园（阿根廷）”。这些词记录在 `vocabulary.ts › notVariantNotes`，搜索时给出说明。

### 搜索系统

`src/lib/search.ts`，结果页 P4：

1. **变体 → 优选术语**：检索词命中标记表变体时转换为优选术语，并在 P4-B1 提示，例如输入“紫禁城”提示“已匹配为 故宫博物院”，输入“Colosseum”匹配“罗马斗兽场”。
2. **分组结果**：按“目的地”（P4-B2）和“景点”（P4-B3）两组列出，每条结果注明命中依据（变体映射、名称、国家/地区、景观类型、特色美食、正文提及）。名称命中排在正文提及之前。
3. **无结果态**：两组都为空时，在 P4-B3 内显示无结果状态，给出改词建议（全部为站内已收录的术语）以及“帮我找目的地”和浏览列表入口，不跳转新页面。可以用 `/search?q=冰岛` 查看。

![搜索变体映射：“紫禁城”匹配为“故宫博物院”](docs/screenshots/search-variant.webp)

### 组织与筛选

| 浏览页 | 主维度 | 辅助维度 |
|---|---|---|
| P2 浏览目的地 | 国家/地区 | 旅行主题 |
| P3 浏览景点 | **景观类型**（四个主类：自然景观、古代建筑、遗址遗迹、现代建筑，及各自子类，按标记表层级） | 旅行主题、国家/地区 |

每组筛选显示命中数量，可以重置；三种维度分开存放，不混在同一个标签列表里。

### 三个关键任务流程

| 任务 | 页面路径 | 实现要点 |
|---|---|---|
| 指定地点查询 | P0 → G2 → P4 → P2.1 / P3.1 | 变体映射、分组结果；从详情页“返回”回到原 P4 并保留关键词；官方入口卡（P3.1-B6）标明站外链接 |
| 条件发现目的地 | P0 → P1 → P1.1 → P2.1 | P1-B2 条件存于 sessionStorage，“修改条件”返回时保留；`lib/recommend.ts` 只用有数据的字段匹配，每条推荐依据附素材原文；资料缺失写明“暂未参与筛选”，不当作不符合条件 |
| 候选目的地对比 | P1.1 / P2 / P2.1 / P4 / P6 → G3 → P5 → P2.1 | 加入对比只更新 G3，不立即跳转；P5 最多 3 个同层级目的地，用相同字段并排对比，缺少的数据显示“未收录”；少于 2 项时显示“对比项不足” |

![目的地对比（P5）](docs/screenshots/compare.webp)

### 区块编号 data-block 对照

组件上都用 `data-block="…"` 标出区块编号。页面上不显示编号，可以在浏览器开发者工具里搜索 `data-block` 对照检查。

| 区块 | 实现 |
|---|---|
| P0-B1 定位简介与四大入口 | `Home.tsx`（帮我找目的地 / 浏览目的地 / 浏览景点 / 直接搜索） |
| P0-B2 可暂停图片轮播 | `components/Carousel.tsx`（暂停/播放、上一张/下一张、方向键、悬停或聚焦时暂停、图下署名；prefers-reduced-motion 时默认不自动播放） |
| P0-B3 / B4 精选目的地 / 代表景点 | `Home.tsx` + `components/Cards.tsx`（`DestinationCard` / `AttractionCard`） |
| P1-B1 / B2 / B3 | `Find.tsx`：三步说明 / 条件表单 / AI 助手入口卡（2:1 布局） |
| P1.1-B1 / B2 / B3 | `FindResults.tsx`：条件回显 +“修改条件” / 候选卡与推荐依据（含推荐无结果状态） / 独立反馈条 |
| P2-B1 / B2 | `Destinations.tsx`：国家/地区 + 旅行主题筛选 / 卡片列表 |
| P2.1-B1 | `DestinationDetail.tsx`：返回来源 + 面包屑 + 名称/主题 + 收藏/加入对比/AI 助手 |
| P2.1-B2 | `components/Toc.tsx`：只列出有内容的模块；桌面端左侧吸顶，手机端顶部横向吸顶 |
| P2.1-B3 / B5 / B6 / B8 / B10 | 基础信息 / 关联景点 / 美食（可单独收藏，锚点 `#food-R00xx`）/ 交通与住宿 / 信息来源（`components/SourceTable.tsx`） |
| P2.1-B4 / B7 / B9 | 视觉素材 / 旅行费用与预算 / 旅行实用信息与安全：素材里没有内容，整块不渲染、不进目录 |
| P3-B1 / B2 | `Attractions.tsx`：景观类型主分类 + 旅行主题、国家/地区辅助筛选 / 卡片列表 |
| P3.1-B1 … B8 | `AttractionDetail.tsx`：标题操作区 / 大图 + 署名 / 概况 / 参观指南 / 参考费用 / 官方入口卡 / 地址与所属目的地 / 信息来源与反馈 |
| P4-B1 / B2 / B3 | `Search.tsx`：检索词回显、结果数、二次搜索、变体映射提示 / 目的地组 / 景点组与无结果状态 |
| P5-B1 / B2 | `Compare.tsx`：管理对比对象 + 费用口径（人数 × 天数）/ 并排对比表（手机端按字段分组） |
| P6-B1 / B2 | `Favorites.tsx`：本机保存说明 + 两种视图 / 收藏列表（美食直达 P2.1-B6；含空收藏状态） |
| P7-B1 / B2 / B3 | `About.tsx`：定位与非商业声明 / 收录范围 / 来源核实、更新时间、图片许可；另附网站地图与图片署名清单 |

页面状态都在原页面内处理：

| 状态 | 位置 | 如何查看 |
|---|---|---|
| 无搜索结果 | P4-B3 | `/search?q=冰岛` |
| 空收藏 | P6-B2 | 清空收藏后打开 `/favorites` |
| 对比项不足 | P5-B2 | 对比栏少于 2 项时打开 `/compare` |
| 推荐无结果 | P1.1-B2 | 只选兴趣标签“户外体验”后提交 |
| 加载失败 | 各页面主体区（`components/LoadError.tsx`） | 任意地址后加 `?state=load-error` |
| 图片加载失败 | 图片原位置（`components/Photo.tsx`） | — |

| 目的地详情（P2.1） | 景点详情（P3.1） |
|---|---|
| ![目的地详情：罗马](docs/screenshots/destination-detail.webp) | ![景点详情：故宫博物院](docs/screenshots/attraction-detail.webp) |

<img src="docs/screenshots/mobile-destination.webp" alt="手机端（390px）目的地详情：北京" width="300">

## 技术栈

- Vite + React + TypeScript
- React Router（BrowserRouter，页面按路由分包加载）
- Tailwind CSS v4（品牌色：主色 #0F6A52，强调色 #F28524）
- lucide-react 图标；Inter 字体随项目本地打包
- 静态站点 + 一个服务端接口 `/api/assistant`（Cloudflare Pages Functions；本地由 Vite 中间件提供同一套逻辑）；收藏、对比栏、推荐条件和反馈存在 localStorage / sessionStorage

## 安装与运行

需要 Node.js 20 及以上，端口固定为 **3500**。

```bash
npm install
npm run dev       # 开发服务器 http://localhost:3500
npm run build     # 类型检查 + 生产构建，输出到 dist/
npm run preview   # 预览 dist/，http://localhost:3500
```

`public/_redirects`（`/* /index.html 200`）供静态托管时让前端路由生效。

### 内容生成脚本（需要本地课程资料）

下面两个脚本从 `docs/materials/` 读取原始资料，而这些资料**不在仓库中**。只有组员在本地放好资料后才能运行；生成结果已提交在仓库里，日常开发和构建不需要运行它们。

| 脚本 | 输入 | 输出（已在仓库中） |
|---|---|---|
| `npm run images`（`scripts/build-images.mjs`） | `docs/materials/素材/图片/*.jpg`、`17_网站地图.png` | `public/images/*.webp` |
| `node scripts/gen-sources.mjs` | `docs/materials/11_素材交接清单.csv`、`05_内容映射表.txt` | `src/data/sources.ts` |

缺少资料时，脚本会提示原因并退出，不会覆盖已有结果。

## 第三轮：开放数据扩展与 AI 助手（阶段 A）

### 数据爬虫（scripts/data/）

```bash
npm run data:fetch            # = data:fetch:core + data:fetch:practical（有缓存，可增量重跑）
npm run data:fetch:core       # Wikidata / Wikipedia / Wikivoyage 摘要 / Commons 图片 / Open-Meteo / World Bank
npm run data:fetch:practical  # 补充 1：Wikivoyage 章节解析、Wikidata 机场车站、OSM 住宿点
npm run data:build            # 离线转换 → src/data/generated/*.json、public/images/gen/*.webp、docs/DATA_REPORT.md
```

- 种子列表 `scripts/data/seeds.json`（城市与景点，可只写 enwiki 标题，脚本解析 QID 并写回）。新增城市：加一条种子 → `data:fetch` → `data:build`，路由 `/destinations/:slug`、`/attractions/:slug` 自动生成，P2/P3 列表分批加载。
- 缓存在 `scripts/data/.cache/`（不入库）。所有请求：单次 45 秒超时（含读取响应体，SPARQL 90 秒）、指数退避重试、`Retry-After` 最多等 60 秒、按主机限速（Wikimedia ≥ 1 秒、Overpass 2 秒）、并发 ≤ 2、带联系方式的 User-Agent。日志时间为运行机器本地时间并标注时区。上一轮卡在缩略图下载，原因是读取响应体不在超时保护内、且 `Retry-After` 没有上限；已修复。
- Overpass 公共实例不稳定：按 `OVERPASS_ENDPOINTS` 依次换镜像，失败或返回错误备注的响应不缓存，重跑即可补齐。
- 图片：Commons 缩略图压成 webp（1280 / 640 宽）本地托管于 `public/images/gen/`，只用 CC0 / CC BY / CC BY-SA / 公有领域许可。
- 数量、字段覆盖率、推导规则、来源与检索日期：见 [docs/DATA_REPORT.md](docs/DATA_REPORT.md)（脚本生成）。

| 来源 | 用途 | 许可 |
|---|---|---|
| Wikidata | 坐标、国家、人口、官网、别名、类型（→ 景观类型）、世界遗产、机场（P931 + IATA）、火车站 | CC0 1.0 |
| 维基百科（中文优先） | 简介摘要（英文来源标“英文来源”，不翻译） | CC BY-SA 4.0 |
| 维基导游 Wikivoyage（中文优先、英文补充） | 旅行指南摘要；抵达 / 市内交通 / 住宿 / 饮食 / 购物章节与 listing 原文价格 | CC BY-SA 4.0 |
| Wikimedia Commons | 图片（逐张署名） | 各图许可 |
| Open-Meteo（ERA5） | 月均温与降水 → 适宜月份（规则推导） | CC BY 4.0 |
| World Bank（PA.NUS.PPP ÷ PA.NUS.FCRF；原 PA.NUS.PPPC.RF 已归档） | 价格水平比 → 参考费用估算；官方汇率 → 原文价格换算人民币 | CC BY 4.0 |
| OpenStreetMap（Overpass API） | 城市中心住宿点（无价格） | ODbL 1.0，© OpenStreetMap contributors |

新区块：**P2.1-B7 旅行费用与预算**（参考费用估算 + Wikivoyage 住宿/餐饮价格分档 + 原文提到的每日花费）、**P2.1-B8 交通与住宿信息**（小组素材优先；抵达方式、机场与火车站、市内交通、住宿说明与 OSM 住宿点、购物）。P5 对比表新增“住宿价格分档（N 晚）”，“交通与住宿”行加入机场、抵达方式、OSM 住宿点数。P1.1 推荐依据新增“住宿分档”：显示每人每天预算可覆盖到哪一档、各档价格与 Wikivoyage 来源。“经济 / 舒适 / 高端”每人每天总预算没有找到可再发布的开放数据，显示“未收录”。

景观类型扩展词条（对标记表的扩展）：城堡建筑、剧院与演出场馆、摩天楼与塔、桥梁、宗教建筑、博物馆与美术馆（主类“文博场馆”）、纪念地标 / 广场与街区 / 市场 / 公园与园林 / 动物园与水族馆（主类“城市空间”）。

### AI 助手（G4，`/api/assistant`）

核心逻辑在 `src/server/`（`assistant-core.ts` 限流 / 校验 / 引用，`providers.ts` 提供商适配，`retrieval.ts` BM25 检索），由 `functions/api/assistant.ts`（Cloudflare Pages Functions）与 `server/vite-plugin.ts`（本地 3500）共用。

| `AI_PROVIDER` | 需要 | 默认模型（可覆盖） | 免费额度 |
|---|---|---|---|
| `workers-ai`（默认） | Pages 的 AI 绑定（`wrangler.toml` 中 `[ai] binding = "AI"`）；本地 Node 开发可改用 `WORKERS_AI_ACCOUNT_ID` + `WORKERS_AI_API_TOKEN`（REST） | `@cf/google/gemma-4-26b-a4b-it`（`WORKERS_AI_MODEL`；候选 `@cf/openai/gpt-oss-20b`）——**暂定，未实测**，见 [AI_MODEL_TEST.md](docs/dev-notes/AI_MODEL_TEST.md) | 每天 10,000 neurons |
| `gemini` | `GEMINI_API_KEY` | `gemini-3.8-flash`（`GEMINI_MODEL`），Interactions API，`thinking_level: low` | 文档未写明该模型是否在免费层，见 Google AI Studio 定价页 |
| `anthropic` | `ANTHROPIC_API_KEY` | `claude-haiku-5-5`（`ANTHROPIC_MODEL`），effort low、关闭 thinking | 按量付费 |

- 共同约束：检索上下文 ≈ 4k tokens（当前页面对象优先）、`max_tokens` 600、问题 ≤ 500 字、每 IP 每小时 20 个问题（超出返回 429 与中文提示；Cloudflare 用 `CF-Connecting-IP`）。限流默认用实例内存 Map，多实例下不严格；绑定 KV `RATE_LIMIT` 后跨实例生效。
- 密钥只从环境变量读取：本地写在 `.dev.vars` 或 `.env.local`（均已 .gitignore），部署时写在 Pages 项目的环境变量 / Secrets。
- 未配置（无密钥 / 无绑定）：接口返回 `status: "not_configured"`（POST 为 503），前端面板显示“AI 未配置……以下为离线演示回答”，继续使用离线规则化回答。
- 测试：`npm run test:assistant`（默认请求 http://localhost:3500；`-- --url http://127.0.0.1:3501 --provider workers-ai` 测 wrangler pages dev）。已配置时实际问 2 个问题并打印回答与引用；未配置时验证返回“未配置”。
- 本仓库不执行任何部署。

## 目录结构

```
src/
  pages/         11 个编号页面 + 404
  components/    公共组件（G1–G6）、卡片、轮播、目录、来源表、图片等
  data/          内容数据：destinations / attractions / photos / vocabulary（手工整理，保留 R 编号），sources（脚本生成）
  lib/           搜索、推荐、AI 助手规则、导航辅助、本机存储
public/
  images/        已压缩的景观照片（webp，1600 宽 + 800 宽）与网站地图
scripts/         build-images.mjs、gen-sources.mjs（需要本地课程资料）
docs/
  CONTENT_NOTES.md   内容整理说明：字段来源、缺失数据与处理方式
  screenshots/       README 截图
  dev-notes/         开发记录（第一轮开发要求、第二轮修改要求）
```

## 内容来源与真实性

> 本节描述小组整理的 60 项素材（group-authored）。第三轮新增的开放数据（适宜月份、参考费用估算、交通与住宿等）见上文“第三轮”与 DATA_REPORT；合并时小组内容优先显示。

- 小组内容来自整理的 60 项素材（R0001–R0060）。详情页的“信息来源与更新”逐项列出素材编号、提供机构、来源链接、更新时间和使用许可。
- **不编造素材里没有的数据**。按小组原则，没有内容的模块直接隐藏：
  - 目的地的适宜月份、参考费用、视觉素材、住宿、实用信息与安全素材里都没有，P2.1-B4 / B7 / B9 不显示；对比表中显示“未收录”；推荐时旅行预算、天数和出行月份暂不参与筛选，并在推荐依据里说明。
  - 景点的开放时间、票价、地址与地图定位没有具体内容，页面写“以官方页面为准”并链接官方入口。
  - 所有素材都没有标注来源更新日期，页面显示“来源未标注”，不用小组的查阅日期代替。
  - 巴黎、新加坡没有图片素材，使用品牌色排版封面；北京、罗马、悉尼的封面借用关联景点照片，并在图下说明。
- 字段来源和每一项判断的完整记录见 [docs/CONTENT_NOTES.md](docs/CONTENT_NOTES.md)。

### 图片许可

15 张景观照片来自 **Wikimedia Commons**，分别使用 CC BY 2.0 / 2.5 / 4.0 与 CC BY-SA 2.0 / 2.5 / 3.0 / 4.0 许可。每张图下方都按“作品名 · 作者 · Wikimedia Commons · 许可（链接）”标注，完整署名清单见网站“关于此程 › 图片署名”（`/about#credits`）。图片经过缩放和格式转换（webp），没有其他修改。网站没有使用生成图片或来源不明的图片。README 中的截图为本网站界面截图。
