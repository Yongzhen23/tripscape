import { Link } from 'react-router-dom'
import { CalendarCheck2, ExternalLink, Image as ImageIcon, Link2, Megaphone, ShoppingCart, ShieldCheck } from 'lucide-react'
import { destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { PageHeader, SectionTitle } from '../components/ui'
import { modelCredits, otherCredits } from '../data/credits'
import { useDocumentTitle } from '../lib/nav'

const pages = [
  ['P0', '首页', '/'],
  ['P1', '帮我找目的地', '/find'],
  ['P1.1', '推荐结果', '/find/results'],
  ['P2', '浏览目的地', '/destinations'],
  ['P2.1', '目的地详情（59 个实例）', '/destinations/beijing'],
  ['P3', '浏览景点', '/attractions'],
  ['P3.1', '景点详情（302 个实例）', '/attractions/palace-museum'],
  ['P4', '搜索结果', '/search?q=紫禁城'],
  ['P5', '目的地对比', '/compare'],
  ['P6', '我的收藏', '/favorites'],
  ['P7', '关于此程', '/about'],
  ['P8', '地球仪（按地图浏览，新增）', '/globe'],
  ['P2.2', '城市 3D 沙盘（P2.1 的沉浸式视图，新增）', '/destinations/santorini/diorama'],
]

/** P7 关于此程 */
export default function About() {
  useDocumentTitle('关于此程')
  const total = Object.keys(sources).length
  return (
    <div className="container-page">
      {/* P7-B1 网站定位与中立非商业说明区 */}
      <section data-block="P7-B1">
        <PageHeader
          eyebrow="P7 · About"
          title="关于此程"
          en="This journey, every source"
          lead="“此程”意为这一次的旅程：按自己的时间、预算和兴趣选择去处。Tripscape 由 trip（旅行）和 landscape（风景）组合而成，指旅途所见的风景。"
        />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-5">
            <ShieldCheck size={22} aria-hidden="true" className="text-brand" />
            <h2 className="mt-3 t-h3 !text-[18px]">中立查阅</h2>
            <p className="mt-1 text-[14.5px] text-ink-2">网站以目的地发现和信息查阅为核心，帮助还没定去向和已有目标的两类旅行者了解、比较目的地与景点。</p>
          </div>
          <div className="card p-5">
            <Megaphone size={22} aria-hidden="true" className="text-brand" />
            <h2 className="mt-3 t-h3 !text-[18px]">不做商业推广</h2>
            <p className="mt-1 text-[14.5px] text-ink-2">不设广告位、推广栏目或软文。推荐结果只按你填的条件和素材内容匹配，并写明依据。</p>
          </div>
          <div className="card p-5">
            <ShoppingCart size={22} aria-hidden="true" className="text-brand" />
            <h2 className="mt-3 t-h3 !text-[18px]">不提供预订交易</h2>
            <p className="mt-1 text-[14.5px] text-ink-2">没有购物车、订单或支付页面。景点的预约和购票只通过“官方入口”链接到景区或管理机构的官方页面。</p>
          </div>
        </div>
      </section>

      {/* P7-B2 内容收录范围与结构说明区 */}
      <section data-block="P7-B2" id="scope" className="mt-16 scroll-mt-24">
        <SectionTitle title="收录范围" sub={`目前收录 ${destinations.length} 个目的地、${attractions.length} 个景点，共 ${total} 项素材（R0001–R0060）。`} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5 md:p-6">
            <h3 className="t-h3 !text-[18px]">{attractions.length} 个景点 · 45 项素材</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">每个景点三项：景点概况、景观图片和官方参观信息（官方入口）。本次先做景点整体介绍，暂不展开内部建筑、展区和展品。</p>
            <p className="mt-3 text-[14px] leading-relaxed">
              {attractions.map((a, i) => (
                <span key={a.slug}>
                  <Link to={`/attractions/${a.slug}`} className="link">
                    {a.name}
                  </Link>
                  {i < attractions.length - 1 ? '、' : ''}
                </span>
              ))}
            </p>
          </div>
          <div className="card p-5 md:p-6">
            <h3 className="t-h3 !text-[18px]">{destinations.length} 个目的地 · 15 项素材</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">每个城市三项：目的地概况、公共交通指南和地方美食资料。费用、季节、住宿、签证与安全等模块待补充，补充前在页面上隐藏。</p>
            <p className="mt-3 text-[14px] leading-relaxed">
              {destinations.map((d, i) => (
                <span key={d.slug}>
                  <Link to={`/destinations/${d.slug}`} className="link">
                    {d.name}
                  </Link>
                  {i < destinations.length - 1 ? '、' : ''}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-[3px] border border-line bg-surface p-5 md:p-6">
          <h3 className="t-h3 !text-[18px]">组织方式：主题分类 + 地理关联</h3>
          <p className="mt-1 max-w-[52em] text-[14.5px] text-ink-2">
            目的地和景点分别建页、分别分类：目的地按国家/地区和旅行主题浏览，景点按景观类型分类。景点不挂在城市下面，而是用“关联景点”和“所属目的地”双向链接。15 个景点中，只有慕田峪长城、故宫博物院、罗马斗兽场和悉尼歌剧院所在的城市已有目的地页。
          </p>
        </div>
      </section>

      {/* P7-B3 来源核实、更新与图片许可原则区 */}
      <section data-block="P7-B3" id="sources" className="mt-16 scroll-mt-24">
        <SectionTitle title="来源、更新时间与图片许可" sub="每个详情页底部都有“信息来源与更新”模块，列出本页用到的每一项素材。" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-5">
            <Link2 size={22} aria-hidden="true" className="text-brand" />
            <h3 className="mt-3 t-h3 !text-[18px]">信息来源直达</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">“信息来源”写明提供机构并链接到来源页。开放时间、票价、预约等容易变化的内容，同时提供官方入口，方便到官方页面确认。</p>
          </div>
          <div className="card p-5">
            <CalendarCheck2 size={22} aria-hidden="true" className="text-brand" />
            <h3 className="mt-3 t-h3 !text-[18px]">更新时间 ≠ 采集日期</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">“更新时间”只取来源页标注的更新日期，不用小组的采集或查阅日期代替。目前的来源都没有标注，因此页面如实写“来源未标注”。</p>
          </div>
          <div className="card p-5">
            <ImageIcon size={22} aria-hidden="true" className="text-brand" />
            <h3 className="mt-3 t-h3 !text-[18px]">图片署名与许可</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">景观图片均来自 Wikimedia Commons，在图下标注作品名、作者和使用许可。许可未确认或仍待核实的内容不在页面上发布。</p>
          </div>
        </div>
      </section>

      {/* 信息架构说明：课程作业演示站 */}
      <section id="ia" className="mt-16 scroll-mt-24">
        <SectionTitle title="信息架构说明" sub="本站是北京大学信息管理系《信息架构设计与实践》第五小组的课程作业演示站，按小组的网站地图实现。" />
        <figure className="card overflow-hidden">
          <a href="/images/sitemap.webp" target="_blank" rel="noreferrer" className="block bg-white">
            <img src="/images/sitemap.webp" alt="此程 Tripscape 网站地图：首页 P0 下设 P1–P7 一级页面，P1.1、P2.1、P3.1 为二级页面，另有全站公共组件与跨页链接" fetchPriority="low" decoding="auto" className="block h-auto w-full" width={2000} height={1368} />
          </a>
          <figcaption className="border-t border-line px-5 py-3 text-[13px] text-ink-3">图：此程 Tripscape 网站地图（小组作业三）。点击图片查看大图。</figcaption>
        </figure>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
            <table className="w-full border-collapse text-left text-[14px]">
              <caption className="sr-only">页面编号与地址</caption>
              <thead className="bg-paper-2 text-[13px] text-brand-900">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">编号</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">页面</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">示例地址</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pages.map(([code, name, path]) => (
                  <tr key={code}>
                    <td className="px-4 py-2.5 font-medium tabular-nums">{code}</td>
                    <td className="px-4 py-2.5">{name}</td>
                    <td className="px-4 py-2.5">
                      <Link to={path} className="link font-mono text-[13px]">
                        {decodeURI(path)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-4 text-[14.5px] text-ink-2">
            <p>
              <strong className="text-ink">为什么并列四个入口：</strong>小组问卷（56 份有效答卷，多选）中，39 人开始查找时已明确具体地点，21 人正在几个候选目的地之间比较。首页因此并列“帮我找目的地”“浏览目的地”“浏览景点”和“直接搜索”。
            </p>
            <p>
              <strong className="text-ink">为什么集中在详情页：</strong>有近期查找经历的 53 人中，30 人表示信息分散、需要反复切换平台。交通、美食、费用等判断“适不适合我”的信息集中放在目的地详情页。
            </p>
            <p>
              <strong className="text-ink">为什么强调来源：</strong>遇到说法不一致时，37 人会比较更多来源，33 人会查找官方信息，所以每个详情页都有“信息来源与更新”模块和官方入口。
            </p>
            <p>
              <strong className="text-ink">标签一致：</strong>导航、按钮、筛选字段和模块标题都使用小组标记表的优选术语，例如区分“出行月份”与“适宜月份”、“旅行预算”与“参考费用”、“景观类型”与“旅行主题”。
            </p>
          </div>
        </div>
      </section>

      {/* 图片署名清单 */}
      <section id="credits" className="mt-16 scroll-mt-24">
        <SectionTitle title="图片署名与使用许可" sub="小组素材中的 15 张景观图片，格式：作品名 · 作者 · 来源 · 许可。爬取数据中的城市与景点图片（Wikimedia Commons），署名与许可见各详情页图下说明和“信息来源与更新”表。" />
        <ul className="divide-y divide-line rounded-[3px] border border-line bg-surface">
          {attractions.filter((a) => a.groupAuthored && a.photoId).map((a) => {
            const p = photos[a.photoId!]
            return (
              <li key={p.id} className="grid gap-1 px-5 py-3 text-[14px] md:grid-cols-[180px_1fr_auto] md:items-center md:gap-4">
                <Link to={`/attractions/${a.slug}`} className="link font-medium">
                  {a.name}
                </Link>
                <span className="text-ink-2">
                  <a href={p.pageUrl} target="_blank" rel="noreferrer" className="hover:underline">
                    {p.work}
                  </a>{' '}
                  · {p.author} · Wikimedia Commons
                </span>
                <a href={p.licenseUrl} target="_blank" rel="noreferrer license" className="link inline-flex items-center gap-1 text-[13px]">
                  {p.license}
                  <ExternalLink size={12} aria-label="（站外链接）" />
                </a>
              </li>
            )
          })}
        </ul>
        <p className="meta mt-3">北京、罗马、悉尼的目的地封面借用其关联景点照片；其余城市使用 Wikimedia Commons 城市图片，署名见各详情页。</p>
      </section>

      {/* 3D 模型、地图、字体与品牌素材署名 */}
      <section id="models" className="mt-16 scroll-mt-24">
        <SectionTitle title="3D 模型、地图与字体" en="Credits" sub="3D 沙盘中的树木、灌木、草花、礁石与船来自以下 CC0 模型包（下载于 2026-12-11），经 scripts/build-models.mjs 烘焙顶点色、合并并 meshopt 压缩；地标建筑与地形为本站程序化建模。" />
        <ul className="divide-y divide-line border-y border-line">
          {modelCredits.map((m) => (
            <li key={m.pack} className="grid gap-2 py-5 md:grid-cols-12 md:gap-6">
              <div className="md:col-span-4">
                <p className="t-h3 !text-[18px]">{m.pack}</p>
                <p className="t-meta mt-1">
                  {m.author} ·{' '}
                  <a href={m.licenseUrl} target="_blank" rel="noreferrer license" className="link">
                    {m.license}
                  </a>{' '}
                  · 下载于 {m.downloaded}
                </p>
                <a href={m.url} target="_blank" rel="noreferrer" className="link t-small mt-1 inline-flex items-center gap-1">
                  {m.url.replace('https://', '')}
                  <ExternalLink size={12} aria-label="（站外链接）" />
                </a>
              </div>
              <div className="md:col-span-8">
                <p className="t-small text-ink-2">{m.use}</p>
                <p className="t-meta mt-2 font-mono text-[12px] leading-relaxed">{m.models.join(' · ')}</p>
              </div>
            </li>
          ))}
          {otherCredits.map((c) => (
            <li key={c.name} className="grid gap-2 py-4 md:grid-cols-12 md:gap-6">
              <p className="t-h3 !text-[16px] md:col-span-4">{c.name}</p>
              <p className="t-small text-ink-2 md:col-span-6">{c.url ? <a href={c.url} target="_blank" rel="noreferrer" className="link">{c.by}</a> : c.by}</p>
              <p className="t-meta md:col-span-2">{c.license}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
