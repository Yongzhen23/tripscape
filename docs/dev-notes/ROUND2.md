# 第二轮修改（Claude Code）

> 开发记录：第二轮评审意见与修改要求。

评审截图在 screenshots-review/mine/（我用 1440 桌面全页 + 390 手机截的）。请修这些问题，然后补文档。**这一轮不要 git commit**，改完停下即可（提交由我来做）。

## UI 修复
1. 首页 P0-B3「已收录的目的地」里罗马、悉尼卡片，以及 P0-B4 代表景点里黄山以外的几张卡片，在截图里图片区域是空白薄荷色块（而 /compare、/attractions 同样的图片正常显示）。排查图片懒加载/淡入逻辑：图片已经 complete 或在视口外时也必须能正确显示，不能依赖 IntersectionObserver 时序；全页截图（无交互滚动）时也要看得到图。修完自己用 playwright 全页截图验证（chrome 在 /usr/bin/google-chrome；playwright-core 可用 /workspace/tripscape-materials/shot/node_modules/playwright-core）。
2. 导航「我的收藏」计数为 0 时不要显示橙色 0 徽标（有收藏时再显示数字）。
3. 顶部搜索框 placeholder 在桌面宽度被截断（"国家、城市或景点，如“紫"），改短或加宽，保证完整显示。
4. 顺手检查 390px 手机端所有主要页面没有溢出/截断。

## 文档
5. 重写 README.md：中文为主，开头附一段简短 English summary。内容包括：
   - 此程 Tripscape 是什么、课程背景（北京大学信息管理系《信息架构设计与实践》第五小组大作业；作业 1 用户调研与功能、作业 2 内容清单/元数据/标记表、作业 3 网站地图/页面设计/导航流程/内容映射）
   - 网站如何对应小组的信息架构：网站地图（11 个编号页面 ↔ 路由表）、导航系统（G1–G6）、标签系统（标记表优选术语与变体、维度分离规则）、搜索系统（变体→优选术语映射、分组结果、无结果态）、组织/筛选（景观类型 vs 旅行主题 vs 国家地区）、三个关键任务流程（指定地点查询 / 条件发现目的地 / 候选目的地对比）、区块编号 data-block 对照
   - 技术栈；安装、运行（端口 3500）、构建（dist/）、目录结构
   - 内容来源与真实性说明（缺失数据、隐藏模块，链接 docs/CONTENT_NOTES.md）、图片许可
   - 截图：在 docs/screenshots/ 放 4–6 张压缩过的截图（webp 或 jpg，每张 < 300KB；首页桌面、目的地详情、景点详情、搜索变体映射、对比页、一张手机端），README 里引用
6. 原始课程资料 docs/materials/ **不再纳入版本库**（我会在 .gitignore 里排除），所以：确认 npm run build 和项目运行不依赖 docs/materials（scripts/build-images.mjs、scripts/gen-sources.mjs 如果从那里读，README 里注明这些脚本需要本地放置原始资料，且 public/images 与 src/data 已是生成好的结果）。README 里也说明课程资料未上传。docs/BRIEF.md、docs/ROUND2.md 可删除或保留为 docs/dev-notes/，你决定，但不要包含无关内容。
7. 最后 npm run build 必须通过。输出简短总结。
