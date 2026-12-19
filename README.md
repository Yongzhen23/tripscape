# 此程 Tripscape

> **English summary.** Tripscape (此程) is an ad-free travel guide by Group 5 of *Information Architecture Design and Practice* at Peking University. Explore **59 cities and 302 sights** using faceted search, name variants or the interactive globe (`/globe`). Each sight has a Chinese introduction, highlights, a short illustrated guide and a sourced timeline. Visitor information is checked against official publications. The assistant defaults to the **Google Gemini free tier** (`gemini-3.5-flash-lite`, falling back to `gemini-3.7-flash`), can optionally use DeepSeek, Workers AI or Anthropic, and supports an offline demo. Built with Vite, React and TypeScript. Local port: 3500.

此程 Tripscape 是一个中立、无广告的旅行目的地发现与信息查阅网站。小组最初的 5 个目的地、15 处景点（60 项素材，R0001–R0060）已扩展为 **59 个城市目的地、302 处景点**。可以用地球仪查找城市、比较出行条件，也可以直接阅读景点解读、历史年表和参观指南。资料注明来源、许可与检索日期；缺失字段隐藏或标为“未收录”。网站不提供预订交易；收藏、对比与推荐条件只保存在本机浏览器。

| 首页 | 地球仪（P8） |
|---|---|
| ![首页（桌面）](docs/screenshots/home-desktop.webp) | ![地球仪（桌面）](docs/screenshots/globe-desktop.webp) |
| **目的地详情（P2.1）** | **景点解读（P3.1）** |
| ![罗马目的地详情](docs/screenshots/destination-desktop.webp) | ![罗马斗兽场解读与历史节点](docs/screenshots/attraction-desktop.webp) |

<p>
<img src="docs/screenshots/home-mobile.webp" alt="手机端首页与组合搜索" width="200">
<img src="docs/screenshots/globe-mobile.webp" alt="手机端地球仪与底部抽屉" width="200">
<img src="docs/screenshots/destination-mobile.webp" alt="手机端目的地详情" width="200">
</p>

## 课程背景

北京大学信息管理系《信息架构设计与实践》**第五小组**课程大作业，把小组前三次作业落地为网站：作业 1 的用户调研与功能（两类用户 → “直接搜索”与“帮我找目的地”两条入口；品牌 Logo）、作业 2 的内容清单与标记表（`src/data/vocabulary.ts` 受控词表）、作业 3 的网站地图、页面与区块编号、视觉规范、导航流程与内容映射。

> 小组原始课程资料（作业文档、素材原文与原图、线框原型、设计参考图）**不在仓库中**（`docs/materials/`、`docs/dev-notes/ref/` 已在 .gitignore）。仓库里的 `src/data/`、`public/` 已是整理与生成好的结果。

## 信息架构映射

### 网站地图：编号页面 ↔ 路由

| 编号 | 页面 | 路由 | 组件 |
|---|---|---|---|
| P0 | 首页 | `/` | `pages/Home.tsx` |
| P1 | 帮我找目的地 | `/find` | `pages/Find.tsx` |
| P1.1 | 推荐结果 | `/find/results` | `pages/FindResults.tsx` |
| P2 | 浏览目的地 | `/destinations?continent=&theme=&month=…` | `pages/Destinations.tsx` |
| P2.1 | 目的地详情（59 个实例） | `/destinations/:slug` | `pages/DestinationDetail.tsx` |
| P3 | 浏览景点 | `/attractions?type=&theme=&country=&info=` | `pages/Attractions.tsx` |
| P3.1 | 景点详情（302 个实例） | `/attractions/:slug` | `pages/AttractionDetail.tsx` |
| P4 | 搜索结果 | `/search?q=` | `pages/Search.tsx` |
| P5 | 目的地对比 | `/compare` | `pages/Compare.tsx` |
| P6 | 我的收藏 | `/favorites` | `pages/Favorites.tsx` |
| P7 | 关于此程 | `/about`（`#scope` `#sources` `#ia` `#credits` `#assets`） | `pages/About.tsx` |
| **P8** | **地球仪** | `/globe?continent=&theme=&city=` 或 `/globe?country=` | `pages/Globe.tsx` + `three/globe/GlobeScene.tsx` |

**编号理由。** 地球仪与 P2“浏览目的地”、P3“浏览景点”并列，按地理位置浏览，取下一个一级页面编号 **P8**。点选城市后，可从城市面板直接前往目的地详情（P2.1）或景点详情（P3.1），返回时保留城市和筛选条件。

### 新增与启用的区块

| 区块 | 内容 | 数据来源 |
|---|---|---|
| P0-B1 / B2 | 实景封面与组合搜索。关键词、出行月份、旅行主题可组合；只填月份或主题时直接浏览符合条件的城市。封面默认静止，可切换、播放、暂停和查看署名 | `home.json`、Commons、小组素材 |
| P0-B3…B6 | 精选目的地（每洲 4 座）、代表景点、地球仪入口、资料来源与图片许可 | 首页索引、小组素材、Commons、Natural Earth |
| P2-B1 / P3-B1 | 常用分类直接展示（大洲 / 景观类型），次级条件按需展开，支持逐项移除、命中计数和排序；筛选与加载数量保存在网址里 | 受控词表与城市、景点索引 |
| P4-B1…B3 | 支持变体、分组结果与带条件的二次搜索。适宜月份按城市判断，景点按所属城市筛选，月份不代表景点开放时间 | 受控词表、城市气候、景点与主题 |
| P2.1-B1 | 实景封面：城市名、导语、主题、适宜月份、参考费用、返回来源、面包屑、查看景点 / 收藏 / 加入对比 / AI 助手及封面署名 | 小组素材、Wikipedia、Commons、Open-Meteo、World Bank |
| P2.1-B2 | 横向吸顶目录，只列有内容的模块，随阅读位置高亮 | — |
| P2.1-B3 | 概况、补充简介、旅行指南摘要；事实栏（国家、人口、坐标、官网、旅行主题依据）；气候小图（月均温折线 + 降水柱，两个刻度分开）与适宜月份数表 | 小组素材、Wikipedia / Wikivoyage、Wikidata、Open-Meteo |
| P2.1-B5 | 精选景点横向照片轮播（左右按钮 + 触摸滑动） | Wikidata、Commons |
| P2.1-B6 | 美食与地方文化（小组素材，可单独收藏） | 小组素材 |
| P2.1-B7 | 旅行费用与预算：参考费用（估算，公式与口径）、住宿分档（Wikivoyage 原文价格中位数）、餐饮分档、原文每日花费；“经济/舒适/高端”总预算未找到可再发布的开放数据 → 未收录 | World Bank、Wikivoyage |
| P2.1-B8 | 交通与住宿：小组市内交通素材优先，抵达方式、机场与火车站、市内交通、住宿说明与 OSM 住宿点（不含价格）、购物 | 小组素材、Wikivoyage、Wikidata、OSM |
| P2.1-B10 | 信息来源与更新（逐项来源、许可、检索日期） | 全部 |
| P2.1-B4 / B9 | 视觉素材 / 实用信息与安全：无来源 → 整块隐藏 | — |
| P3.1 | 景点概况、游览看点、解读、历史节点、世界遗产关联、参观指南、官方入口与来源 | 小组素材、Wiki、UNESCO、场馆与管理机构 |
| P8-B1 / B2 | 地球仪、大洲与主题筛选、国家或城市面板（手机为底部抽屉）、按大洲分组的城市列表 | Natural Earth、P2.1 目的地资料 |

公共组件：G1 顶部导航、G2 搜索、G3 对比栏、G4 AI 助手、G5 反馈弹窗、G6 页脚。

## 地球仪与景点阅读

**地球仪。** 使用 three.js、@react-three/fiber 和 @react-three/drei。地球为真彩日间贴图（桌面 8k/4k，手机 2k，先显示 2k 再换高清），另有缓慢转动的半透明云层、地形起伏、海面高光、背光面夜灯和蓝色大气辉光（自定义着色器），光照方向与背景里的太阳一致。背景是银河星空和太阳、水星、金星、月球、火星、木星、土星（带光环）、天王星、海王星，只求构图，不按真实比例；点一下天体，镜头会飞过去放大，用“回到地球”、Esc、再点一次或点空白处返回。贴图来自 Solar System Scope（CC BY 4.0，经 Wikimedia Commons）和 NASA Visible Earth（公共领域），见 `public/textures/solar/credits.txt`；国家轮廓来自 Natural Earth。拖动可 360° 旋转，滚轮或双指缩放；点选国家查看城市和景点，点选城市查看适宜月份、参考费用、照片及详情链接。支持减少动态效果（飞行改为直接切换，自转与云层停止）；WebGL 2 不可用时可用相同筛选条件浏览城市列表。

**阅读景点。** `/attractions?info=story` 直接展开中文解读，每次加载 18 处。可叠加历史节点（`info=story,milestones`）、世界遗产关联（`heritage`）和参观资料。详情页提供百科原文节选、修订版链接与核对日期。

**查找具体资料。** 试搜“罗马斗兽场的遮阳篷”“颐和园 1888 年发生了什么”“北京有哪些博物馆有母婴室”。搜索、详情页和助手共用景点资料；列表只计实际核对过的字段，具体条件见各条记录。

## 视觉与排版系统

- **排版**：标题用思源宋体（Noto Serif SC）与 Playfair Display，正文用思源黑体（Noto Sans SC）与 Manrope。字体自托管，按 unicode-range 分片。中文标题优先，地名保留外文名；页面与区块编号见路由注释、`data-block` 与“关于此程”。
- **字号**：`src/index.css` 定义 `.t-display` 44–84px、`.t-h1` 32–46px、`.t-h2` 25–34px、`.t-h3` 18–21px、正文 16px、辅助文字 13–14px。版心最大 1240px。
- **导航**：白色吸顶导航栏，右侧提供搜索、我的收藏与 AI 助手。窄屏使用折叠菜单；搜索、助手、反馈和图片署名使用原生对话框，支持 Esc 关闭和焦点恢复。
- **配色**：白色与 `#F6FAF8` 为背景；深青绿 `#0F6A52` 表示主要操作与当前选择，暖橙 `#F28524` 强调收藏、对比和官方入口。圆角 9–18px，动效遵循 `prefers-reduced-motion`。
- **Logo**：小组作业 1 原版 Logo，取自《第五小组-作业1.docx》“名称、logo 与设计说明”一节图表 1（docx 内 `word/media/image2.png`）：深绿圆角底 + 浅绿世界地图圆盘 + 行李箱 + 点状路线 + 橙色目的地圆点，字标“此程 Tripscape”（i 的点为橙色）。按原图裁切，仅把白底转为透明后压缩为 webp（`public/brand/`），未重绘、未改色。作业 3《页面设计与视觉规范说明》与线框原型对该 Logo 的描述一致（“深绿底色 + 浅绿世界地图 + 橙色目的地圆点”）。

## 数据来源与许可

基础数据检索于 **2026-12-11**，景点官方参观资料核对于 **2026-12-13**。数量、逐项覆盖和来源见 [数据报告](docs/DATA_REPORT.md)，小组原稿与后续补充的处理方式见 [内容整理说明](docs/CONTENT_NOTES.md)。

| 来源 | 用途 | 许可 |
|---|---|---|
| Wikidata | 坐标、国家、人口、官网、别名、类型（→ 景观类型）、世界遗产、机场（IATA）、火车站 | CC0 1.0 |
| 多语种维基百科 | 城市与景点简介、景点解读、历史节点及部分到达路线 | CC BY-SA 4.0（区分节选与中文整理，署名并链接原文） |
| 维基导游 Wikivoyage | 旅行指南摘要；抵达 / 市内交通 / 住宿 / 饮食 / 购物章节与原文价格 | CC BY-SA 4.0 |
| Wikimedia Commons | 城市与景点照片（逐张记录作者与许可，只用 CC0 / CC BY / CC BY-SA / 公有领域） | 各图许可 |
| Open-Meteo Historical Weather API（ERA5） | 2015–2024 月均气温与降水 → 适宜月份（规则：月均温 10–26°C 且月降水 ≤ 120 毫米） | CC BY 4.0 |
| World Bank Open Data（PA.NUS.PPP ÷ PA.NUS.FCRF；PA.NUS.FCRF） | 价格水平比 → 参考费用估算（公式写在页面上）；官方汇率 → 原文价格换算人民币 | CC BY 4.0 |
| OpenStreetMap（Overpass API） | 城市中心 2.5 公里内住宿点名称、类型、星级（无价格） | ODbL 1.0，© OpenStreetMap contributors |
| Natural Earth | 地球仪国家轮廓、首页地球仪静态图 | 公有领域 |
| Solar System Scope（经 Wikimedia Commons，检索于 2026-12-16） | 地球仪真彩地球、云层、高光、夜灯，太阳、月球与行星，土星光环，银河星空 | CC BY 4.0 |
| NASA Visible Earth「Topography」（经 Wikimedia Commons，检索于 2026-12-16） | 地球仪地形起伏（bump）贴图 | 公共领域 |
| UNESCO 世界遗产中心、场馆与管理部门 | 名录项目与范围、历史和参观政策 | 整理事实，逐项链接来源 |
| 小组素材 R0001–R0060 | 5 个目的地与 15 处景点的整理内容（显示时优先） | 各素材许可，见 P7 |

第三轮新增城市：在 `scripts/data/seeds.json` 加入圣托里尼（enwiki “Santorini” → Wikidata Q129296）。

首页首张封面：[Oia Santorini 2023](https://commons.wikimedia.org/wiki/File:Oia_Santorini_2023.jpg)，Skigo Wedding Stories，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。皇后镇封面沿用城市图的 Lawrence Murray 署名与 CC BY 2.0 许可。照片已缩放、转为 WebP，展示时按屏幕裁切；完整署名见首页相机按钮及“首页图片署名与许可”。

## 爬虫与生成脚本

```bash
npm run data:fetch            # Wikidata / Wikipedia / Wikivoyage / Commons / Open-Meteo / World Bank + 实用信息（OSM 等），有缓存可增量重跑
npm run data:build            # 生成 src/data/generated/*.json、public/images/gen/*.webp、docs/DATA_REPORT.md，并执行 data:split
npm run data:split            # 拆分核心数据 / 按城市的实用信息 / 首页索引
npm run data:fetch:attractions -- --review-history  # 增量获取百科全文、历史对照语种、Wikidata 与维基导游候选
npm run data:build:attractions # 校验复核记录，生成景点补充数据并更新报告
npm run data:fetch:photos     # 获取已选定且许可明确的景点补图、缩略图与署名
npm run data:report           # 用已发布数据核对来源、图片与各字段覆盖，无需联网
npm run maps                  # 从 Natural Earth 生成国家轮廓（同时生成的旧版平面配色贴图 maps/globe-*.webp 已不再用于 3D 地球）
```

- 礼貌抓取：按主机限速（Wikimedia ≥ 1 秒）、并发 ≤ 2、超时与指数退避、带联系方式的 User-Agent；缓存在 `scripts/data/.cache/`（不入库）。
- 新增城市：在 `scripts/data/seeds.json` 加一条（可只写 enwiki 标题）→ `data:fetch` → `data:build`。城市标记直接读取坐标，无需重绘地球仪。
- `maps` 只在更新底图时使用。先将 `ne_50m_land.geojson`、`ne_50m_admin_0_countries.geojson`、`ne_50m_lakes.geojson`、`ne_110m_admin_0_countries.geojson` 放入 `scripts/data/.cache/ne/`。

## 性能与分包

- 首页使用 `home.json`（约 13 KB）精选索引和小组图片记录，首屏无需加载完整城市与景点库。
- 城市/景点核心数据（`cities.core.json`、`attractions.core.json`，实用信息只保留对比与推荐用的摘要）单独成 `data` 块，由用到它的页面分包按需加载。
- 每城完整实用信息放在 `public/data/practical/<slug>.json`，打开目的地详情（P2.1）时按需请求。
- three / @react-three/* 单独成 `three` 块，只在地球仪（P8）懒加载；AI 助手抽屉与对比栏在需要时才加载。字体按 unicode-range 分片。

## AI 助手（G4，`/api/assistant`）

核心逻辑在 `src/server/`（`assistant-core.ts` 限流/校验/引用，`providers.ts` 提供商适配，`retrieval.ts` BM25 检索，当前页面对象优先），由 `functions/api/assistant.ts`（Cloudflare Pages Functions）与 `server/vite-plugin.ts`（本地 3500）共用。

默认使用 **Google Gemini 免费层**（`AI_PROVIDER` 未设置时同样默认 Gemini）。在项目根目录的 `.env.local` 中填入 [Google AI Studio](https://aistudio.google.com/apikey) 的密钥，启动或重启 `npm run dev`：

```dotenv
GEMINI_API_KEY=替换为你的密钥
```

密钥也可通过环境变量或 `.dev.vars` 设置。若之前设置过 `AI_PROVIDER=deepseek`，改为 `AI_PROVIDER=gemini` 或删除该行。运行 `npm run test:assistant -- --provider gemini` 核对提供商（省略 `--provider` 时跟随本地 `AI_PROVIDER`）：配置密钥后会实际提问两次并检查中文回答与引用；未配置时只检查离线状态。

DeepSeek 仍可作为可选提供商：设置 `AI_PROVIDER=deepseek` 并提供 `DEEPSEEK_API_KEY`。

| `AI_PROVIDER` | 需要 | 默认模型（可覆盖） |
|---|---|---|
| **`gemini`（默认）** | Secret `GEMINI_API_KEY`（Google AI Studio 免费层） | `gemini-3.5-flash-lite`（`GEMINI_MODEL`）；主模型返回 429/5xx 时依次尝试 `GEMINI_FALLBACK_MODELS`（默认 `gemini-3.7-flash`）。Generative Language API `models/{model}:generateContent`，密钥只放在 `x-goog-api-key` 请求头，`thinkingLevel: low` |
| `deepseek` | Secret `DEEPSEEK_API_KEY` | `deepseek-flash`（`DEEPSEEK_MODEL`）；使用 [Chat Completions](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/)，开启[思考模式](https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/)（`reasoning_effort: low`），按 [Token 用量](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) 计费 |
| `workers-ai` | Pages 的 AI 绑定（`wrangler.toml` 中 `[ai] binding = "AI"`）；本地可用 `WORKERS_AI_ACCOUNT_ID` + `WORKERS_AI_API_TOKEN` | `@cf/google/gemma-4-26b-a4b-it`（`WORKERS_AI_MODEL`，未实测，见 docs/dev-notes/AI_MODEL_TEST.md） |
| `anthropic` | `ANTHROPIC_API_KEY` | `claude-haiku-5-5`（`ANTHROPIC_MODEL`） |

- 输出上限：DeepSeek 每次 2048 tokens（含思考与回答），其他提供商 600 tokens。
- 共同约束：检索上下文 ≈ 4k tokens、问题 ≤ 500 字、每 IP 每小时 20 个问题（超出返回 429 与中文提示；Cloudflare 用 `CF-Connecting-IP`；默认实例内存限流，绑定 KV `RATE_LIMIT` 后跨实例生效）。
- 未配置（无密钥 / 无绑定）：接口返回 `status: "not_configured"`（POST 为 503），助手显示“离线演示”，按站内资料和预设规则回答。

### Cloudflare Pages 部署说明（本仓库不执行部署）

1. 构建命令 `npm run build`，输出目录 `dist`，Functions 目录 `functions/`（`/api/assistant`）。`public/_redirects` 让前端路由生效。
2. 环境变量：`AI_PROVIDER=gemini`（`wrangler.toml` 的 `[vars]` 已设置）；可选 `GEMINI_MODEL`、`GEMINI_FALLBACK_MODELS`。
3. **`GEMINI_API_KEY` 作为 Secret**：控制台 Settings → Variables and Secrets 添加加密变量，或 `wrangler pages secret put GEMINI_API_KEY`。不要写进 `wrangler.toml` 或提交到仓库。
4. 可选：改用 DeepSeek 时设 `AI_PROVIDER=deepseek`，并把 `DEEPSEEK_API_KEY` 同样作为 Secret 添加（可选 `DEEPSEEK_MODEL`）；改用 Workers AI 时保留 `[ai]` 绑定并设 `AI_PROVIDER=workers-ai`；绑定 KV 命名空间 `RATE_LIMIT` 做跨实例限流。

## 安装此程

[在线访问](https://tripscape.pages.dev/) · [安装与扫码](https://tripscape.pages.dev/install) · [Windows 64 位版](public/downloads/Tripscape-Windows-x64.zip) · [桌面端源码与构建说明](desktop/windows/README.md)

- 手机可以直接浏览，也可以通过浏览器安装到主屏幕。微信内如需安装，请转到系统浏览器。
- 网页应用与 Windows 桌面端都使用线上内容，需要联网。Windows 版采用 WebView2，未签名，解压后打开 Tripscape.exe。不同浏览器和应用的本地收藏各自保存。
- 发布时保留 public/ 下的清单、图标、二维码、下载包与 sw.js。服务工作线程只在页面请求断网时提供重试，不缓存账号、助手对话或旅行数据。更换域名时需同步更新二维码、安装页分享链接和桌面端地址。

## 安装与运行

需要 Node.js 20+，端口固定 **3500**。

```bash
npm install
npm run dev       # http://localhost:3500
npm run build     # 类型检查 + 生产构建 → dist/
npm run preview   # 预览 dist/（3500）
```

## 目录结构

```
src/
  pages/           编号页面（P0–P8 及对应二级页面）+ 404
  components/      G1–G6、卡片、Logo、城市要点（CityFacts：适宜月份条、气候小图）、来源表等
  three/globe/     地球仪场景（GlobeScene）、地球着色器（earthMaterials）、太阳系与星空布景（solar）
  data/            小组内容、生成数据（generated/）、受控词表、署名清单（credits.ts）
  lib/             搜索、推荐、导航、本机存储、geo（投影/WebGL/偏好）、practical（按需加载实用信息）
  server/          AI 助手核心（检索、提供商、限流）
functions/api/     Cloudflare Pages Functions
public/
  brand/           小组原版 Logo（裁切自作业 1 docx）
  data/practical/  每城完整实用信息（按需请求）
  images/          小组照片与爬取图片（webp）
  maps/            国家轮廓、首页地球仪静态图、旧版平面配色贴图
  textures/solar/  地球仪真彩地球与太阳系贴图及 credits.txt（来源与许可）
scripts/           data/（采集、复核、生成与报告）、build-maps.mjs、test-assistant.mjs
docs/              DATA_REPORT.md、CONTENT_NOTES.md、screenshots/、dev-notes/
```

## 内容真实性原则

- 不编造素材与开放数据里没有的事实：缺失字段显示“未收录”，无内容的模块整块隐藏（P2.1-B4 / B9）。
- “估算”“依据气候数据推导”字样不省略；适宜月份来自 2015–2024 年月均值，**不是实时天气**；参考费用是按公开公式的估算，不是报价；OSM 住宿点不显示价格。
- 英文来源保留原文并标“英文来源”，不用模型翻译冒充原文。
- 每张图片逐张署名（作者、许可、Commons 文件页）；地图、字体与品牌素材署名见 P7 `#assets`。
