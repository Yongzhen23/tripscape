# 第三轮（v2）开发 Brief —— 给 Claude Code

Yong Zhen 对 v1 的原话反馈："感觉还是很ai 我觉得可以有一个page是有一个globe地球仪这样的东西然后可以通过滑动地球仪来查看世界各地的城市 景点 然后数据不完整的问题可以去爬去比较可靠一点的数据 我希望有真实模型 然后实例可以拓展 我们给的60个只是一些例子 不是网站的全貌"

**原则**：小组的信息架构（P0–P7、P1.1/P2.1/P3.1、G1–G6、标记表受控词表、区块 data-block 编号、"无数据就隐藏/未收录"）仍是骨架——扩展而不是推倒。所有代码由你写。**不要 git commit / push / 部署**（提交推送由我来做）。端口仍只用 3500（本地 AI 接口若需独立进程，用 3501；不要用 3000/3100/3101/3200/3300/3400）。

本轮分两个阶段；这次运行只做 docs/dev-notes/ROUND3.md 里你被告知的阶段（见启动指令）。

---
## 阶段 A：数据扩展 + 真实 AI 接口

### A1. 可复现爬虫（scripts/data/）
目标：全球约 40–60 个城市目的地（各大洲均衡，含原有北京/罗马/悉尼/巴黎/新加坡），每城 5–8 个知名景点（含原有 15 个景点，原景点可挂到最近城市目的地；原 4.2 原则"景点不是城市的下级、用双向链接"保持）。
来源（全部开放、可署名）：
- **Wikidata SPARQL**（query.wikidata.org）：坐标、国家、大洲、人口、官方网站、图片(P18)、景点的 instance-of（用于映射到标记表的景观类型）、所在城市(P131 链)、世界遗产(P1435) 等。
- **Wikipedia（优先 zh，其次 en）/ Wikivoyage（zh/en）REST summary**：简介摘要（CC BY-SA 4.0，必须署名+链接原文+注明许可）。中文优先；只有英文时保留英文摘要并标注语言，或在 UI 上提示"英文来源"，**不要用模型自行翻译后冒充原文**。
- **Wikimedia Commons API**（imageinfo + extmetadata）：图片 URL（用缩略图 ~1600 宽）、作者、许可、许可链接、文件页链接。只用许可明确为 CC0/CC BY/CC BY-SA/PD 的图片。图片可以下载到 public/images/gen/（压成 webp，宽≤1600，注意仓库体积，总量控制在 ~60MB 以内；或直接热链 upload.wikimedia.org 缩略图——你权衡并在 README 说明）。
- **气候 / 适宜月份**：Open-Meteo Historical/ERA5 或 climate API（开放、注明来源），按城市坐标取月均气温与降水，用**写在 README 与数据里的明确规则**推导"适宜月份"（例如月均温 12–26°C 且降水低于某阈值），字段标记为"依据气候数据推导"，附来源与检索日期。
- **参考费用 / 花费水平**：可用 World Bank 开放数据（如价格水平比 PA.NUS.PPPC.RF 或 PPP 相关指标，CC BY 4.0），按国家给出相对花费水平，并据此按**公开、写明的公式**估算每人每天参考费用区间（标注"估算"、币种 CNY、口径、包含项目、数据年份）。若你找不到可靠的开放来源就保持"未收录"。**绝不编造**。
- 签证/入境：只有在能找到可靠开放来源时才填，否则保持"未收录"。
- 每个字段都带 source（名称、URL）、license、retrievedAt（检索日期）。
工程要求：Node 脚本（ESM），带本地缓存（scripts/data/.cache/，加 .gitignore）、礼貌限速（Wikidata/Wikimedia 请求间隔≥1s、并发≤2、设置带联系方式的 User-Agent，如 "TripscapeCourseProject/1.0 (https://github.com/Yongzhen23/tripscape)"）、失败重试、可增量重跑。种子列表（城市与景点的 Wikidata QID）写在 scripts/data/seeds.json，可扩展。输出 JSON 到 src/data/generated/（cities.json、attractions.json、sources/meta 等），提供 npm script（如 npm run data:fetch、npm run data:build）。
- **小组原 60 项素材保留**：原 5 城 15 景点的文字、照片、官方入口仍然使用，并标记为"小组整理内容 (group-authored)"；爬取内容与小组内容合并时，小组内容优先显示、爬取内容作为补充字段。
- 景观类型映射：把 Wikidata 的 instance-of 映射到标记表的景观类型（山岳景观、宫殿建筑、古城遗址……）；映射不到的记为"其他"或不标，不要硬套；需要的话在 vocabulary 里**以扩展词条形式**新增，并在 README 写明是对标记表的扩展。
- 旅行主题（自然风光/历史文化/美食/城市漫步/户外体验/休闲度假）：用可解释规则从景点类型、Wikivoyage 章节等推导，并记录依据；不要凭印象。
- 跑完把统计（城市数、景点数、各字段覆盖率）写到 docs/DATA_REPORT.md。

### A2. 让推荐/筛选/对比真正用上数据
- P1/P1.1：旅行预算（总额 CNY）+ 旅行天数 → 与估算参考费用比较；出行月份 ↔ 适宜月份；兴趣标签 ↔ 旅行主题。推荐依据逐条展示命中/未命中及数据来源。
- P2/P3：数据量变大后要能扩展——筛选（大洲/国家地区、旅行主题、景观类型、适宜月份、花费水平）、排序、分页或"加载更多"，路由自动生成（/destinations/:slug、/attractions/:slug）。
- P5 对比：参考费用按"人数×天数"口径真实计算。
- G2 搜索：覆盖全部城市/景点名称、中英文名、别名（Wikidata aliases）+ 标记表变体。

### A3. 真实 AI 助手（G4）
- 服务端接口：Cloudflare Pages Functions（functions/api/assistant.ts，供以后部署）+ 本地开发用的 Node 服务或 Vite 中间件（同一套核心逻辑，放在可共享的模块里），前端调用 /api/assistant。
- 调用 Anthropic Messages API（fetch https://api.anthropic.com/v1/messages，anthropic-version 头按官方文档）。模型从环境变量 ANTHROPIC_MODEL 读取，**默认 claude-haiku-5-5**（Claude Haiku 5.5，已在官方 models overview 确认此 ID）。max_tokens 约 600。注意 Haiku 5.5 默认开启 adaptive thinking、默认 effort medium——查官方文档，把 effort 设低或以其他官方方式保证 600 tokens 内给出完整回答。
- 检索增强：对站内数据集（城市、景点、小组素材）建索引（BM25/关键词 + 当前页面对象优先），每次只放精简上下文（≈4k tokens 以内）。系统提示要求：只依据提供的资料回答，资料里没有就说没有；中文回答；引用对应的城市/景点页面（返回结构化 citations：标题 + 站内路由 + 外部来源链接），前端渲染为可点击链接。
- 密钥：只从环境变量 ANTHROPIC_API_KEY 读取（本地用 .env / .dev.vars，已在 .gitignore），绝不写入代码或提交。
- 限流：每访客（按 IP，Cloudflare 用 CF-Connecting-IP）每小时 20 次问题；超过返回 429 和友好中文提示。Pages Functions 上用 KV 绑定（可选）或内存 Map 兜底，在 README 写清限制（内存限流在多实例下不严格）。也限制单个问题长度（如 500 字）。
- 未配置密钥时：接口返回明确的"AI 未配置"状态，前端面板显示"AI 未配置（站点管理员未提供密钥），以下为离线演示回答"，继续使用 v1 的离线规则化回答。
- 写一个 scripts/test-assistant.mjs：有密钥时实际问 2 个问题并打印回答与引用；无密钥时验证返回"未配置"。

阶段 A 完成标准：npm run data:* 可跑通并已产出数据；npm run build 通过；本地 /api/assistant 在无密钥时返回未配置；DATA_REPORT.md 写好。

---
## 阶段 B：视觉重设计 + 地球仪页面

### B1. 视觉重设计（"不像 AI 做的"）
重新精读 .claude/skills/design-taste-frontend/SKILL.md 及 references（layout-v4.md、system.md、photos.md、cards.md、copy*.md、motion.md、sections*.md），这次要真正执行它的标准。方向：**编辑型旅行杂志**（参考 Monocle / Kinfolk / Cereal 旅行版块 / Apple Maps Guides 的气质）：
- 强字体层级：中文正文用思源黑体/苹方；大标题可用有个性的衬线（如 Noto Serif SC / Source Han Serif 作展示用），数字/英文用有性格的字体（可自托管 @fontsource）。大字号、紧字距的标题与安静的正文形成对比。
- 大幅真实摄影、全出血图片、非对称版式、栅格里有节奏的留白；减少千篇一律的圆角卡片网格、标签徽章堆叠、图标+标题+描述三件套。圆角克制（0–6px），阴影几乎不用，用细线、排版和留白分区。
- 品牌色 #0F6A52 / #F28524 克制使用（主要用于链接、关键 CTA、地图标记），大面积是纸白/暖白与墨色。
- 克制的动效：图片缓慢进入、悬停时细微变化，尊重 prefers-reduced-motion。
- 文案平实具体，不要营销腔、不要"探索无限可能"之类空话。
- 首页重做：首屏可以直接嵌一个小型地球仪或大幅摄影 + 四个任务入口（帮我找目的地 / 浏览目的地 / 浏览景点 / 直接搜索，以及新的"地球仪"入口）以更有设计感的方式呈现。
- 所有页面（含详情、搜索、对比、收藏、关于、空状态、AI 面板、反馈弹窗、手机端导航）统一到新系统。
- 你自己用 playwright（chrome: /usr/bin/google-chrome）截桌面 1440 与手机 390 全页图，**挑剔地**自审，至少迭代两轮，直到它看起来像一家人类设计工作室做的。

### B2. 地球仪探索页（新增 IA 页面）
- 路由 /globe，导航中加入（建议标签"地球仪"或"按地图浏览"，作为与 P2 浏览目的地、P3 浏览景点并列的浏览方式；编号建议 P8 或 P2-M 等，你定并在 README 的 IA 映射里写清为什么这样扩展网站地图）。
- 交互式 3D 地球：可拖拽旋转、缩放、自动缓慢旋转（交互后暂停）；所有城市作为标记点（可按大洲/主题筛选）；点击城市 → 侧边/底部面板显示城市要点（简介、适宜月份、参考费用、照片、景点列表），链接到 P2.1 / P3.1；景点也可作为次级标记或在面板中列出。
- 技术可选 react-globe.gl / three.js / cobe；**懒加载**（React.lazy + 动态 import，不影响其他页面首屏体积）；桌面流畅，手机可用（触摸拖动、面板改为底部抽屉）；WebGL 不可用时给列表兜底。地球的视觉也要克制、有质感（不要赛博霓虹风）。

### B3. 文档与截图
- 更新 README（中文 + English summary）：IA 映射（含地球仪页）、数据来源与许可（Wikidata CC0、Wikipedia/Wikivoyage CC BY-SA、Commons 各自许可、Open-Meteo、World Bank 等）、爬虫用法、AI 配置（ANTHROPIC_API_KEY、ANTHROPIC_MODEL 默认 claude-haiku-5-5、max_tokens、上下文规模、每 IP 每小时 20 次限流、未配置状态）、运行/构建、目录结构。
- docs/screenshots/ 更新为新设计的 6–8 张压缩截图（含地球仪页桌面与手机）。
- npm run build 通过。

---
## A3 修订（优先于上面 A3 中关于提供商的部分）：可插拔 AI 提供商，默认免费模型
Yong Zhen 希望用免费模型。改为通过环境变量 **AI_PROVIDER** 选择提供商，同一套检索上下文（≈4k tokens）、max_tokens≈600、每 IP 每小时 20 次限流、问题长度上限、"AI 未配置"状态与离线演示兜底全部保留：
- **workers-ai（默认）**：Cloudflare Workers AI，通过 Pages Functions 的 AI 绑定（wrangler.toml 里 [ai] binding = "AI"），免费额度每天 10k neurons。候选免费计划可用的对话模型：@cf/google/gemma-4-26b-a4b-it、@cf/openai/gpt-oss-20b——实际各问几个中文问题比较，选中文更好的做默认，模型可用环境变量 WORKERS_AI_MODEL 覆盖。不要选需要 Workers Paid 的模型。
- **gemini**：GEMINI_API_KEY，默认模型 gemini-3.8-flash（免费层；查 Google 官方文档确认确切 model id 和 REST 接口），GEMINI_MODEL 可覆盖。
- **anthropic**：ANTHROPIC_API_KEY，默认 claude-haiku-5-5（ANTHROPIC_MODEL 可覆盖）。
- 本地测试：wrangler 已登录（~/.config/.wrangler），可以用 \`wrangler pages dev\`（AI 绑定走远程）在本地端口（如 3501，或 3500）测试 Workers AI——**只允许本地测试，绝对不要 wrangler pages deploy / 任何部署**。如果 wrangler 在项目目录里因 package.json 等原因异常，可在 /tmp 下的临时目录运行。
- scripts/test-assistant.mjs 支持选择提供商；README 写清三种提供商的配置方法、免费额度、限流与兜底。

---
## 阶段 B 修订（优先级最高，覆盖/补充上面 B1、B2）：沉浸式 3D 层
Yong Zhen 发来参考图：docs/dev-notes/ref/santorini-diorama-ref.png（**先用 Read 看这张图**）。它是一个圣托里尼的 3D 微缩沙盘（白色底座上的岛、海水、帆船、亮灯的白房子蓝穹顶），上面浮着磨砂玻璃 UI 面板：顶部导航、大号衬线标题"Greece"+地点、Top Experiences 列表（照片+评分）、天气卡、小地图卡、底部玻璃按钮（Hotels 120+ / Restaurants / 主 CTA Plan Your Trip / Saved）。他要这种观感，而且是**真实 3D、可交互**：拖拽旋转、缩放；**上下滚动时相机与背景随之变化**（滚动驱动场景：时间/天空/色调变化，比如从白天到黄昏到夜晚、灯光亮起）。

实现为网站的沉浸式层，与地球仪自然衔接：**地球仪 → 点击城市 → 镜头拉近进入该城市的 3D 沙盘页**，沙盘上浮着玻璃面板，显示我们数据集里的真实数据（城市名大号衬线标题、所在国家/地区、景点列表（真实照片）、适宜月份/气候卡（来自 Open-Meteo 数据，不是实时天气就别写成实时）、参考费用、迷你地图），面板链接回 IA 页面（P2.1 目的地详情、P3.1 景点详情、加入对比、收藏、帮我找目的地）。按钮文案仍用标记表优选术语（不要照抄 Hotels/Restaurants——本站不做预订；可以是"景点 N 处""特色美食""帮我找目的地""我的收藏"等），数字必须来自真实数据。
技术：react-three-fiber + drei（+ 需要时 @react-three/postprocessing 克制使用）。
3D 内容：
- 使用自由许可的 glTF 模型（CC0/CC-BY：Kenney、Poly Pizza、Quaternius、Sketchfab 可下载 CC 模型等），在网站（关于此程/致谢）和 README 中逐个署名+许可+来源链接；只用许可明确的模型，下载到 public/models/ 并压缩（gltf-transform / draco / meshopt），控制体积。
- 和/或程序化生成的风格化沙盘：地形底座（白色圆角底座 + 岩石侧壁）+ 水面 + 低多边形建筑/地标组件。这样能扩展到所有城市。
- 若干**重点城市**（数据里有的话：圣托里尼/希腊、北京、罗马、巴黎、悉尼）做手工调校的沙盘，带可辨认的地标（白房蓝顶、天坛/故宫屋顶、斗兽场、埃菲尔铁塔、歌剧院帆形屋顶……可程序化建模）。若数据集里没有圣托里尼，把它加入种子数据（Wikidata）。其他城市用程序化通用沙盘，按气候/地区着色（热带/沙漠/温带/寒带、海滨/内陆）。
- 视觉：干净、高级、柔和的光影（环境光 + 方向光 + 柔和阴影/AO），像参考图那样的精致微缩模型感，不要廉价感。玻璃面板（backdrop-filter blur、细边、低对比阴影）要克制、文字清晰可读——不要 AI 味的霓虹/渐变。
- 交互：OrbitControls（限制俯仰与缩放范围）、拖拽旋转、滚轮/双指缩放；页面滚动驱动相机与天空/光照/背景色（和缩放手势区分开：例如 canvas 区域滚轮用于滚动叙事、按住/捏合缩放，或提供缩放按钮——你设计一个不冲突的方案并写明）。
- 性能：所有 3D 页面懒加载；DPR 上限 1.5–2；低端/移动端降级（减少阴影、几何）；prefers-reduced-motion 或 WebGL 不可用时，降级为静态图片 + 普通面板。手机端支持单指旋转、双指缩放，面板改为底部抽屉。
优先级：**沙盘沉浸层 + 地球仪 > 其余页面的二次打磨**。数据扩展仍然要做，时间紧可以控制在约 40 个城市。
截图自审时，重点对比参考图的质感，至少迭代两轮。

---
## 补充 1（数据，阶段 A2）：目的地实用旅行信息——预算 / 住宿（酒店）/ 景点 / 交通
每个目的地页要有实用信息，全部可靠来源 + 署名 + 检索日期，**不编造价格**，无来源显示"未收录"：
- **Wikivoyage**（zh 优先，en 补充，CC BY-SA）：解析城市条目的 Get in / Get around / Sleep（Budget / Mid-range / Splurge 分档）/ Buy / Eat（价格区间）章节。抽取：抵达方式、市内交通要点、住宿分档说明及该条目中**明确写出的**价格区间（保留原币种 + 原文片段 + 段落链接）、餐饮价格区间。用 MediaWiki API（action=parse&prop=sections / wikitext）并解析 listing 模板（{{sleep|name=…|price=…}}、{{eat|…}}），listing 名称与价格可作为真实条目展示（注明来自 Wikivoyage）。
- **OpenStreetMap via Overpass API**（ODbL，署名"© OpenStreetMap contributors"）：城市中心半径内 tourism=hotel/guest_house/hostel 的真实名称、坐标、星级（stars 标签若有）、网站；**OSM 没有价格就不显示价格**。每城取有限数量（如按有 wikidata/website/stars 的优先 10–20 个），礼貌限速，缓存。
- **Wikidata**：城市主要机场（P238 IATA / 服务该城市的机场）、主要火车站等交通枢纽。
- **预算分档**：每日预算（经济 / 舒适 / 高端）——优先用 Wikivoyage 原文中给出的价格；或使用许可明确允许再发布的开放旅行花费数据集（找不到就不要用）；World Bank 价格水平只能作为"相对花费水平"或按公开公式的"估算"，且必须标注"估算"与公式。三档每档写明：币种、口径（每人每天）、包含项目、来源、检索日期。缺失 → 未收录。
- 推荐（P1.1）与对比（P5）在有预算数据时真正使用它（旅行预算 × 天数 × 人数 vs 分档），并在推荐依据里显示用了哪一档、来自哪里。
- IA 映射：P2.1 新增/启用区块（如 P2.1-B7 旅行费用与预算 → 预算分档；P2.1-B8 交通与住宿信息 → 抵达方式/机场车站/市内交通 + 住宿区域与 OSM 住宿点列表；景点 → P2.1-B5），P5 对比表新增对应行；README 写清新区块编号与来源。

## 补充 2（视觉，阶段 B）：目的地详情页 P2.1 风格参考
第二张参考图：docs/dev-notes/ref/voyager-japan-ref.png（**先用 Read 看**）。电影感目的地页：全出血氛围感大图 hero，巨大的窄体大写标题（如 "DISCOVER JAPAN"；我们是中文站，可用大号中文标题 + 英文窄体大写副标，如"北京 / BEIJING"），副标题，极简顶部导航，右侧小号编号索引（01/02/03 对应页内模块，可替代/融合 P2.1-B2 锚点目录），三栏细线分隔的导读（对应页内模块：景点 / 美食 / 交通与住宿 …，带"阅读更多 →"），然后"该城精选景点"照片卡横向轮播（带说明），再然后一个深色（夜空/星空/暗调大图）段落承载实用信息或沉浸入口（例如"进入 3D 沙盘"按钮 + 嵌入小图）。
把它作为 P2.1 的版式与全站编辑气质的依据，并与 3D 沙盘/地球仪沉浸层结合（例如 P2.1 hero 下方或深色段落有"进入 3D 沙盘"入口；沙盘页的玻璃面板链接回 P2.1）。数据缺失的模块照旧隐藏。
