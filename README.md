# 此程 Tripscape

> **English summary.** Tripscape (此程) is a neutral, ad-free website for discovering travel destinations — the team project of Group 5 in *Information Architecture Design and Practice* (Department of Information Management, Peking University). It implements the group's information architecture (numbered sitemap P0–P7, global components G1–G6, a controlled vocabulary, variant-aware search, faceted browsing) and extends it in round 3 with open data for **59 cities and 302 sights** (Wikidata, Wikipedia/Wikivoyage, Wikimedia Commons, Open-Meteo, World Bank, OpenStreetMap — every field carries its source, licence and retrieval date; missing data is shown as “未收录”, never invented). Two new immersive pages: **P8 Globe** (`/globe`, a draggable 3D globe with deep-blue oceans and green land, all cities as markers, continent/theme filters, a city panel / mobile bottom sheet, and a camera dive into the city) and **P2.2 City diorama** (`/destinations/:slug/diorama`, a react-three-fiber miniature on a white rounded base with layered cliffs, depth-shaded water with foam, procedural buildings and hand-tuned landmarks for Santorini, Beijing, Rome, Paris, Sydney, Singapore and Tokyo/Kyoto, plus forests, bushes, rocks and boats from CC0 Kenney model kits; scrolling moves the scene from day to dusk to night while glass panels show real data). The visual system is an editorial travel-magazine design: Playfair Display + Noto Serif SC for display, Manrope + Noto Sans SC for text, a shared type scale, and the group's original logo. The AI assistant (`/api/assistant`) defaults to the **Gemini free tier** (`gemini-3.5-flash-lite`, tested HTTP 200 on 2026-12-11); Workers AI and Anthropic remain switchable via `AI_PROVIDER`. Vite + React + TypeScript, port 3500.

此程 Tripscape 是一个中立、无广告的旅行目的地发现与信息查阅网站。第三轮把小组原有的 5 个目的地、15 处景点（60 项素材，R0001–R0060）扩展为 **59 个城市目的地、302 处景点**的开放数据，并新增“地球仪”与“城市 3D 沙盘”两个沉浸式页面。每条资料都注明来源、许可与检索日期；没有来源的字段显示“未收录”，不编造。网站不做商业推广、不提供预订交易；收藏、对比与推荐条件只保存在本机浏览器。

| 首页 | 地球仪（P8） |
|---|---|
| ![首页（桌面）](docs/screenshots/home-desktop.webp) | ![地球仪（桌面）](docs/screenshots/globe-desktop.webp) |
| **圣托里尼 3D 沙盘（P2.2）** | **北京 3D 沙盘（P2.2）** |
| ![圣托里尼沙盘](docs/screenshots/diorama-santorini-desktop.webp) | ![北京沙盘](docs/screenshots/diorama-beijing-desktop.webp) |
| **目的地详情（P2.1）** | **夜晚时段的沙盘** |
| ![罗马目的地详情](docs/screenshots/destination-desktop.webp) | ![夜晚的沙盘](docs/screenshots/diorama-night-desktop.webp) |

<p>
<img src="docs/screenshots/globe-mobile.webp" alt="手机端地球仪与底部抽屉" width="200">
<img src="docs/screenshots/diorama-mobile.webp" alt="手机端 3D 沙盘" width="200">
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
| **P2.2** | **城市 3D 沙盘（新增）** | `/destinations/:slug/diorama` | `pages/Diorama.tsx` + `three/diorama/*` |
| P3 | 浏览景点 | `/attractions?type=&theme=&country=` | `pages/Attractions.tsx` |
| P3.1 | 景点详情（302 个实例） | `/attractions/:slug` | `pages/AttractionDetail.tsx` |
| P4 | 搜索结果 | `/search?q=` | `pages/Search.tsx` |
| P5 | 目的地对比 | `/compare` | `pages/Compare.tsx` |
| P6 | 我的收藏 | `/favorites` | `pages/Favorites.tsx` |
| P7 | 关于此程 | `/about`（`#scope` `#sources` `#ia` `#credits` `#models`） | `pages/About.tsx` |
| **P8** | **地球仪（新增）** | `/globe?continent=&theme=&city=` | `pages/Globe.tsx` + `three/globe/GlobeScene.tsx` |

**编号理由。** 地球仪是与 P2“浏览目的地”、P3“浏览景点”并列的**第三种浏览方式**（按地理位置），属于一级页面，所以沿用一级编号序列取下一个空号 **P8**，不改动 P0–P7 原有编号，G1 主导航加入“地球仪”。3D 沙盘展示的是**同一个目的地实例**的另一种呈现，所以作为 P2 家族的二级页面编为 **P2.2**，与 P2.1 双向链接（P2.1 的 hero 与深色段落有“进入 3D 沙盘”，沙盘的玻璃面板链接回 P2.1、P3.1、P1、P5、P6）；地球仪 → 点城市 → 镜头拉近 → 进入 P2.2。

### 新增与启用的区块

| 区块 | 内容 | 数据来源 |
|---|---|---|
| P2.1-B1 | 全出血 hero：大号中文标题 + 英文大写副标、导语、进入 3D 沙盘 / 收藏 / 加入对比 / AI 助手；三栏细线导读（景点 / 美食或适宜月份 / 交通与住宿 / 费用，仅显示有数据的栏）；封面署名 | 小组素材、Wikipedia、Commons |
| P2.1-B2 | 锚点目录融合为 hero 右侧 **01/02/03 编号索引**（手机端为吸顶横向目录），只列有内容的模块 | — |
| P2.1-B3 | 概况、补充简介、旅行指南摘要；事实栏（国家、人口、坐标、官网、旅行主题依据）；气候小图（月均温折线 + 降水柱，两个刻度分开）与适宜月份数表 | 小组素材、Wikipedia / Wikivoyage、Wikidata、Open-Meteo |
| P2.1-B5 | 精选景点横向照片轮播（左右按钮 + 触摸滑动） | Wikidata、Commons |
| P2.1-B6 | 美食与地方文化（小组素材，可单独收藏） | 小组素材 |
| P2.1-B7 | 旅行费用与预算：参考费用（估算，公式与口径）、住宿分档（Wikivoyage 原文价格中位数）、餐饮分档、原文每日花费；“经济/舒适/高端”总预算未找到可再发布的开放数据 → 未收录 | World Bank、Wikivoyage |
| P2.1-B8 | 交通与住宿：小组市内交通素材优先，抵达方式、机场与火车站、市内交通、住宿说明与 OSM 住宿点（不含价格）、购物 | 小组素材、Wikivoyage、Wikidata、OSM |
| P2.1-B11 | 深色段落：进入 3D 沙盘（沙盘静态图） | — |
| P2.1-B10 | 信息来源与更新（逐项来源、许可、检索日期） | 全部 |
| P2.1-B4 / B9 | 视觉素材 / 实用信息与安全：无来源 → 整块隐藏 | — |
| P2.2-B1…B4 | 白天：城市名、景点（真实照片）、气候参考卡、位置迷你地图、底部玻璃按钮（景点 N 处 / 住宿点 N 个 / 目的地详情 / 收藏 / 加入对比）；黄昏：参考费用与住宿分档、抵达与交通；夜晚：下一步链接、住宿点列表、模型说明 | 同 P2.1 |
| P8-B1 / B2 | 地球仪 + 大洲/主题筛选 + 城市面板（手机为底部抽屉）；按大洲列出的城市列表（也是 WebGL 不可用时的兜底） | 同 P2.1 |

公共组件 G1–G6 保持：G1 顶部导航（加入“地球仪”；3D 沙盘页为磨砂玻璃样式）、G2 搜索、G3 对比栏、G4 AI 助手、G5 反馈弹窗、G6 页脚。

## 3D 沙盘与地球仪

**技术。** three.js + @react-three/fiber + @react-three/drei，路由级懒加载（`React.lazy`），three 相关代码单独成块，只在 P8 / P2.2 加载。DPR 上限 1.75（手机 1.5）；手机端减少建筑与植被数量、缩小阴影贴图；`prefers-reduced-motion` 或 WebGL 不可用时显示沙盘静态图（`public/dioramas/<slug>.webp`）+ 普通面板，可手动“仍要加载 3D”。

**地球仪。** 贴图由 `npm run maps`（`scripts/build-maps.mjs`）从 Natural Earth 公有领域矢量渲染：深蓝海洋 + 绿色陆地 + 细国界；城市为米白圆点，选中为强调橙并有扩散环。拖拽旋转、滚轮/双指缩放、自动慢转（交互后暂停，12 秒无操作且未选城市时恢复）；点城市镜头转到该城市并打开面板；“进入 3D 沙盘”时镜头拉近 + 淡出，沙盘页从高空俯冲进入。

**沙盘。** 白色圆角底座 + 地形高度场（噪声丘陵、高原城市后方山地、雪线）+ 四周按高度分层的岩层侧壁 + 半透明水体。水面按“地形深度”纹理着色（浅水 → 深水渐变）、岸边泡沫、轻微波动。建筑实例化绘制，世界坐标窗格、夜间窗灯。重点城市手工调校：

| 城市 | 地标（基本几何体程序化建模） | 植被（Kenney 模型） |
|---|---|---|
| 圣托里尼 | 新月形火山口分层悬崖、悬崖边层叠白房、蓝顶教堂与钟楼、风车、卡美尼火山岛 | 稀疏橄榄、柏树、灌木；帆船与划艇 |
| 北京 | 故宫（护城河、红墙、黄瓦重檐、中轴三大殿与须弥座）、景山万春亭、天坛祈年殿 | 槐/柳（圆冠阔叶）、松柏；灰瓦胡同、东侧高楼 |
| 罗马 | 斗兽场（外环一侧坍塌、拱券）、圣彼得大教堂与广场柱廊、台伯河与桥 | 伞松、柏树 |
| 巴黎 | 埃菲尔铁塔（夜间亮灯）、凯旋门与星形广场、战神广场、塞纳河桥 | 行道树（浅绿圆冠） |
| 悉尼 | 歌剧院帆形屋顶、海港大桥钢拱、中央商务区高楼 | 桉树（蓝绿）、棕榈 |
| 新加坡 | 滨海湾金沙三塔与空中花园、滨海湾花园擎天树与温室 | 棕榈、雨林阔叶 |
| 东京 / 京都 | 寺院五重塔（示意） | 樱花（粉色叶片）、松树 |

其余城市为程序化通用沙盘：按 `src/data/generated/geo.json` 中的**气候带**（Open-Meteo 月均值推导：干旱 / 热带 / 寒冷 / 温和）、**海滨/内陆**（到 Natural Earth 1:10m 海岸线 ≤ 15 公里）、**高原**（网格高程 ≥ 1500 米）、人口（高楼比例）与大洲（墙面/屋顶色）生成，并按气候带挑选树种（干旱：棕榈与橄榄；热带：棕榈与雨林；寒冷：松树与积雪松；温和：阔叶、柏树、松树）。沙盘页注明“程序化示意模型，不按真实地形与建筑比例”。

**滚动与缩放不冲突的方案。** 普通滚轮 / 触控板滚动 = 页面滚动 = 推进时段（白天 → 黄昏 → 夜晚：天空渐变、太阳角度与色温、环境光、窗灯与路灯；镜头随之缓慢环绕、降低）；canvas 不拦截普通滚轮。拖拽 = 旋转（OrbitControls，俯仰限制约 26°–76°）；触屏上 canvas 设为 `touch-action: pan-y`：竖直滑动留给页面滚动，水平拖动旋转。缩放 = 触控板捏合（浏览器发送 ctrl+wheel）/ 触屏双指捏合 / 右侧 + − 按钮 / 键盘 + −，范围 0.55–1.45 倍；另有“复位视角”和白天/黄昏/夜晚跳转。

### 3D 模型署名（全部 CC0，下载于 2026-12-11）

模型经 `npm run models`（`scripts/build-models.mjs`）处理：展平节点、把材质色与 colormap 贴图烘焙为顶点色、叶片单独成部件以便按树种着色、统一尺寸、weld + quantize + meshopt 压缩，合并为一个 `public/models/tripscape-kit.glb`（约 220 KB）。原始 GLB 与许可文件在 `scripts/models/src/`。

| 模型包 | 作者 | 许可 | 来源 | 使用的模型 |
|---|---|---|---|---|
| Nature Kit 2.1 | Kenney（kenney.nl） | CC0 1.0 | https://kenney.nl/assets/nature-kit | tree_default、tree_oak、tree_detailed、tree_fat（樱花着色）、tree_plateau（伞松）、tree_cone（柏树）、tree_thin、tree_tall（桉树/杨树）、tree_small（橄榄）、tree_simple、tree_pineTallA_detailed、tree_pineRoundC、tree_pineDefaultA、tree_palmTall、tree_palmDetailedShort、tree_palmBend、plant_bush、plant_bushLarge、plant_bushDetailed、grass、grass_large、flower_redA、flower_yellowA、flower_purpleA、lily_large、rock_largeA、rock_largeC、rock_tallB、rock_smallA、rock_smallFlatA、stone_largeB、stone_tallA |
| Pirate Kit | Kenney | CC0 1.0 | https://kenney.nl/assets/pirate-kit | ship-small、boat-row-small、rocks-a、rocks-sand-b、palm-detailed-straight |
| Holiday Kit | Kenney | CC0 1.0 | https://kenney.nl/assets/holiday-kit | tree-snow-a、lantern、bench、rocks-medium |

地标建筑、地形、底座与水体为本站代码程序化生成，未使用外部模型。同一清单显示在网站“关于此程 › 3D 模型、地图与字体”（`/about#models`）。

## 视觉与排版系统

- **字体（全部自托管，@fontsource 按 unicode-range 分片，只下载页面用到的字形）**：展示衬线 = Playfair Display（拉丁、数字）+ Noto Serif SC 思源宋体（中文）；正文与界面 = Manrope（拉丁）+ Noto Sans SC 思源黑体（中文）。两组各自中英配对，字重、字距统一：标题 600、正文 400/500、英文标签 Manrope 700 大写 + 0.16em 字距。
- **双语**：页面标题为“中文衬线主标 + 英文 Playfair 斜体副标”（如“浏览目的地 *Cities of the world*”、“圣托里尼 *Santorini*”），区块小标题前为英文大写标签（P2 · DESTINATIONS）。
- **字号阶梯（`src/index.css` 令牌）**：`--t-display` 56–128px / `--t-h1` 38–68px / `--t-h2` 28–44px / `--t-h3` 20–24px / `--t-lead` 17–19px / `--t-body` 16px / `--t-small` 14px / `--t-meta` 13px / `--t-label` 12px；对应 `.t-display .t-h1 .t-h2 .t-h3 .t-lead .t-body .t-small .t-meta .t-label .t-en`。标题墨色 `#16201c`、正文 `#3f4742`、元信息 `#66706a`。
- **导航层级**：原版 Logo（图标 + 字标）> 导航项（15px 中灰，悬停细线）> 当前栏目（加粗墨色 + 2px 品牌绿底线）> 右侧紧凑搜索框（墨色按钮）；手机端全屏抽屉：编号 + 宋体大字 + 英文标签，当前项品牌绿 + 橙点。
- **配色**：纸白 `#f4f1ea` 与墨色为主，品牌色 #0F6A52 / #F28524 只用于链接、关键 CTA、地图标记与选中态；圆角 2–6px，几乎不用阴影，以细线、留白与排版分区。
- **Logo**：小组作业 1 原版 Logo，取自《第五小组-作业1.docx》“名称、logo 与设计说明”一节图表 1（docx 内 `word/media/image2.png`）：深绿圆角底 + 浅绿世界地图圆盘 + 行李箱 + 点状路线 + 橙色目的地圆点，字标“此程 Tripscape”（i 的点为橙色）。按原图裁切，仅把白底转为透明后压缩为 webp（`public/brand/`），未重绘、未改色。作业 3《页面设计与视觉规范说明》与线框原型对该 Logo 的描述一致（“深绿底色 + 浅绿世界地图 + 橙色目的地圆点”）。

## 数据来源与许可

数据于 **2026-12-11** 检索（运行机器本地日期，Asia/Shanghai）。数量与字段覆盖率见 [docs/DATA_REPORT.md](docs/DATA_REPORT.md)。

| 来源 | 用途 | 许可 |
|---|---|---|
| Wikidata | 坐标、国家、人口、官网、别名、类型（→ 景观类型）、世界遗产、机场（IATA）、火车站 | CC0 1.0 |
| 维基百科（中文优先，英文保留原文不翻译） | 城市与景点简介摘要 | CC BY-SA 4.0（署名、链接原文） |
| 维基导游 Wikivoyage | 旅行指南摘要；抵达 / 市内交通 / 住宿 / 饮食 / 购物章节与原文价格 | CC BY-SA 4.0 |
| Wikimedia Commons | 城市与景点照片（逐张记录作者与许可，只用 CC0 / CC BY / CC BY-SA / 公有领域） | 各图许可 |
| Open-Meteo Historical Weather API（ERA5） | 2015–2024 月均气温与降水 → 适宜月份（规则：月均温 10–26°C 且月降水 ≤ 120 毫米）；气候带 | CC BY 4.0 |
| World Bank Open Data（PA.NUS.PPP ÷ PA.NUS.FCRF；PA.NUS.FCRF） | 价格水平比 → 参考费用估算（公式写在页面上）；官方汇率 → 原文价格换算人民币 | CC BY 4.0 |
| OpenStreetMap（Overpass API） | 城市中心 2.5 公里内住宿点名称、类型、星级（无价格） | ODbL 1.0，© OpenStreetMap contributors |
| Natural Earth | 地球仪贴图、迷你地图底图、海滨判断 | 公有领域 |
| Kenney 模型包 | 3D 沙盘植被、礁石、船（见上表） | CC0 1.0 |
| 小组素材 R0001–R0060 | 5 个目的地与 15 处景点的整理内容（显示时优先） | 各素材许可，见 P7 |

第三轮新增城市：在 `scripts/data/seeds.json` 加入圣托里尼（enwiki “Santorini” → Wikidata Q129296）。

## 爬虫与生成脚本

```bash
npm run data:fetch            # Wikidata / Wikipedia / Wikivoyage / Commons / Open-Meteo / World Bank + 实用信息（OSM 等），有缓存可增量重跑
npm run data:build            # 生成 src/data/generated/*.json、public/images/gen/*.webp、docs/DATA_REPORT.md，并执行 data:split
npm run data:split            # 拆分核心数据 / 按城市的实用信息 / 首页索引 / 地理分类（geo.json）
npm run maps                  # Natural Earth → 地球仪贴图与迷你地图（需先把 ne_50m_land / admin_0_countries / lakes、ne_10m_coastline 的 GeoJSON 放到 scripts/data/.cache/ne/）
npm run models                # Kenney CC0 模型 → public/models/tripscape-kit.glb
```

- 礼貌抓取：按主机限速（Wikimedia ≥ 1 秒）、并发 ≤ 2、超时与指数退避、带联系方式的 User-Agent；缓存在 `scripts/data/.cache/`（不入库）。
- 新增城市：在 `seeds.json` 加一条（可只写 enwiki 标题）→ `data:fetch` → `data:build` → `maps`，路由与沙盘自动生成。

## 性能与分包

- 页头、页脚、首页只依赖 `home.json`（约 7 KB），**不加载城市/景点数据**；首屏入口 JS 约 67 KB（gzip 25 KB）。
- 城市/景点核心数据（`cities.core.json`、`attractions.core.json`，实用信息只保留对比与推荐用的摘要）单独成 `data` 块，由用到它的页面分包按需加载。
- 每城完整实用信息放在 `public/data/practical/<slug>.json`，P2.1 与 P2.2 打开时才请求。
- three / @react-three/* 单独成 `three` 块，只在 P8 / P2.2 懒加载；AI 助手抽屉与对比栏在需要时才加载。
- 字体按 unicode-range 分片。`npm run build` 无大块警告（阈值 1400 KB，three 块约 1.3 MB / gzip 360 KB，只在 3D 页面加载）。

## AI 助手（G4，`/api/assistant`）

核心逻辑在 `src/server/`（`assistant-core.ts` 限流/校验/引用，`providers.ts` 提供商适配，`retrieval.ts` BM25 检索，当前页面对象优先），由 `functions/api/assistant.ts`（Cloudflare Pages Functions）与 `server/vite-plugin.ts`（本地 3500）共用。

| `AI_PROVIDER` | 需要 | 默认模型（可覆盖） |
|---|---|---|
| **`gemini`（默认）** | Secret `GEMINI_API_KEY`（Google AI Studio 免费层） | `gemini-3.5-flash-lite`（`GEMINI_MODEL`）；主模型返回 429/5xx 时依次尝试 `GEMINI_FALLBACK_MODELS`（默认 `gemini-3.7-flash`）。Generative Language API `models/{model}:generateContent`，密钥只放在 `x-goog-api-key` 请求头，`thinkingLevel: low` |
| `workers-ai` | Pages 的 AI 绑定（`wrangler.toml` 中 `[ai] binding = "AI"`）；本地可用 `WORKERS_AI_ACCOUNT_ID` + `WORKERS_AI_API_TOKEN` | `@cf/google/gemma-4-26b-a4b-it`（`WORKERS_AI_MODEL`，未实测，见 docs/dev-notes/AI_MODEL_TEST.md） |
| `anthropic` | `ANTHROPIC_API_KEY` | `claude-haiku-5-5`（`ANTHROPIC_MODEL`） |

- **模型选择与实测（2026-12-11）**：用 `GET /v1beta/models` 列出可用模型后，对中文旅行问题实测：`gemini-3.8-flash` 连续返回 503（high demand）；`gemini-3.7-flash` 一次 200、两次 503；`gemini-2.5-flash` 对新用户返回 404；**`gemini-3.5-flash-lite` 直接调用与 `/api/assistant` 端到端测试均 HTTP 200**（约 1.5 秒，中文回答、带引用编号），因此作为默认。示例（`npm run test:assistant`）：问“北京适合几月去？参考费用大概多少？” → “北京适宜出游的月份为4月、5月、9月和10月（此结论是依据气候数据按规则推导得出的）[1]。北京的参考费用约为每人每天 300–600 元人民币（此费用是按公开公式得出的估算值……）[1]”，引用 `/destinations/beijing`。
- 共同约束：检索上下文 ≈ 4k tokens、`max_tokens` 600、问题 ≤ 500 字、每 IP 每小时 20 个问题（超出返回 429 与中文提示；Cloudflare 用 `CF-Connecting-IP`；默认实例内存限流，绑定 KV `RATE_LIMIT` 后跨实例生效）。
- 未配置（无密钥 / 无绑定）：接口返回 `status: "not_configured"`（POST 为 503），前端显示“AI 未配置……以下为离线演示回答”，继续使用离线规则化回答。
- 本地：在 shell 环境变量或 `.dev.vars` / `.env.local`（均已 .gitignore）里设置 `GEMINI_API_KEY`，`npm run dev` 后 `npm run test:assistant`（`-- --url … --provider gemini` 可核对提供商）。切换：`AI_PROVIDER=workers-ai` 或 `AI_PROVIDER=anthropic`。

### Cloudflare Pages 部署说明（本仓库不执行部署）

1. 构建命令 `npm run build`，输出目录 `dist`，Functions 目录 `functions/`（`/api/assistant`）。`public/_redirects` 让前端路由生效。
2. 环境变量：`AI_PROVIDER=gemini`（`wrangler.toml` 的 `[vars]` 已设置）；可选 `GEMINI_MODEL`、`GEMINI_FALLBACK_MODELS`。
3. **`GEMINI_API_KEY` 作为 Secret**：控制台 Settings → Variables and Secrets 添加加密变量，或 `wrangler pages secret put GEMINI_API_KEY`。不要写进 `wrangler.toml` 或提交到仓库。
4. 可选：绑定 KV 命名空间 `RATE_LIMIT` 做跨实例限流；改用 Workers AI 时保留 `[ai]` 绑定并设 `AI_PROVIDER=workers-ai`。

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
  pages/           编号页面（P0–P8、P2.2）+ 404
  components/      G1–G6、卡片、Logo、城市要点（CityFacts：适宜月份条、气候小图）、来源表等
  three/
    globe/         地球仪场景（GlobeScene）
    diorama/       沙盘：config（城市配置/地形）、parts（底座、地形、水体、建筑）、landmarks（重点城市地标）、
                   flora（按城市/气候挑选植被并规划）、kit（加载 CC0 模型并实例化）、state（时段/缩放）
  data/            小组内容、生成数据（generated/）、受控词表、署名清单（credits.ts）
  lib/             搜索、推荐、导航、本机存储、geo（投影/WebGL/偏好）、practical（按需加载实用信息）
  server/          AI 助手核心（检索、提供商、限流）
functions/api/     Cloudflare Pages Functions
public/
  brand/           小组原版 Logo（裁切自作业 1 docx）
  data/practical/  每城完整实用信息（按需请求）
  dioramas/        沙盘静态图（降级与 P2.1 入口）
  images/          小组照片与爬取图片（webp）
  maps/            地球仪贴图、迷你地图、地球仪静态图
  models/          tripscape-kit.glb（CC0 模型，meshopt 压缩）
scripts/           data/（爬虫与拆分）、build-maps.mjs、build-models.mjs、models/src/（CC0 原始模型与许可）、test-assistant.mjs
docs/              DATA_REPORT.md、CONTENT_NOTES.md、screenshots/、dev-notes/
```

## 内容真实性原则

- 不编造素材与开放数据里没有的事实：缺失字段显示“未收录”，无内容的模块整块隐藏（P2.1-B4 / B9）。
- “估算”“依据气候数据推导”字样不省略；适宜月份来自 2015–2024 年月均值，**不是实时天气**；参考费用是按公开公式的估算，不是报价；OSM 住宿点不显示价格。
- 英文来源保留原文并标“英文来源”，不用模型翻译冒充原文。
- 每张图片逐张署名（作者、许可、Commons 文件页）；模型、地图、字体署名见 P7 `#models`。
