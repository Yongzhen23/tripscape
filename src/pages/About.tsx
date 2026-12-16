import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarCheck2, ExternalLink, Image as ImageIcon, Link2, Megaphone, ShoppingCart, ShieldCheck } from 'lucide-react'
import { destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { PageHeader, SectionTitle } from '../components/ui'
import { GLOBE_TEXTURE_CREDITS, credits } from '../data/credits'
import { EDITORIAL_CREDITS, HERO_SLIDES } from '../data/heroSlides'
import { visitFields, visitInfo } from '../lib/attractionInfo'
import { useDocumentTitle } from '../lib/nav'

const pages = [
  ['P0', '首页', '/'],
  ['P1', '帮我找目的地', '/find'],
  ['P1.1', '推荐结果', '/find/results'],
  ['P2', '浏览目的地', '/destinations'],
  ['P2.1', `目的地详情（${destinations.length} 个实例）`, '/destinations/beijing'],
  ['P3', '浏览景点', '/attractions'],
  ['P3.1', `景点详情（${attractions.length} 个实例）`, '/attractions/palace-museum'],
  ['P4', '搜索结果', '/search?q=紫禁城'],
  ['P5', '目的地对比', '/compare'],
  ['P6', '我的收藏', '/favorites'],
  ['P7', '关于此程', '/about'],
  ['P8', '地球仪（按地图浏览，新增）', '/globe'],
]

const sourceIds = new Set([...destinations, ...attractions].flatMap((item) => item.sourceIds.map((ref) => ref.id)))
const originalCount = [...sourceIds].filter((id) => /^R\d{4}$/.test(id)).length
const sourcePages = new Set([...sourceIds].map((id) => sources[id].url))
const groupPhotos = attractions.filter((a) => a.groupAuthored && a.photoId)

/** P7 关于此程 */
export default function About() {
  useDocumentTitle('关于此程')
  const guides = attractions.map(visitInfo)
  return (
    <div className="container-page">
      {/* P7-B1 网站定位与中立非商业说明区 */}
      <section data-block="P7-B1">
        <PageHeader
          title="关于此程"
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
        <SectionTitle title="收录范围" sub={`从小组最初的 ${originalCount} 项素材（R0001–R0060）开始，目的地和景点详情页现已引用 ${sourcePages.size.toLocaleString('zh-CN')} 个不同的来源页面。`} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5 md:p-6">
            <h3 className="t-h3 !text-[18px]"><Link className="link" to="/attractions">{attractions.length} 处景点</Link></h3>
            <p className="mt-2 text-[14.5px] text-ink-2">每处景点都有中文概况、实景照片、游览看点和根据百科正文编写的解读。其中 {attractions.filter((a) => a.visit).length} 处有经官方资料核对的参观信息。按下列项目查看景点：</p>
            <ul className="mt-3 grid gap-x-5 text-sm sm:grid-cols-2">
              {visitFields.map(({ value, label }) => (
                <li key={value}>
                  <Link to={`/attractions?info=${value === 'milestones' ? 'story,milestones' : value}`} className="flex min-h-11 items-center gap-1 border-t border-line font-medium text-brand hover:underline">
                    {label}<span className="ml-auto tabular-nums">{guides.filter((info) => info[value]).length} 处</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="meta mt-2">世界遗产关联按景点计数，详情页注明列入年份和具体范围。行李与寄存包含携带限制，也可单独查看<Link className="link" to="/search?q=哪些景点能存包">能存包的景点</Link>或<Link className="link" to="/search?q=哪些景点有寄存柜">设有寄存柜的景点</Link>。</p>
            <p className="meta mt-2">无障碍与亲子包含通行限制。需要借用设备？查看<Link className="link" to="/search?q=哪些景点能免费借轮椅">可免费借轮椅</Link>或<Link className="link" to="/search?q=哪些景点能借婴儿车">可借婴儿车</Link>的景点，留意证件和押金要求。</p>
            <p className="meta mt-2">带宝宝出行，可分别查找<Link className="link" to="/search?q=哪些景点有母婴室">母婴室</Link>和<Link className="link" to="/search?q=哪里可以换尿布">换尿片设施</Link>。行前也可核对<Link className="link" to="/search?q=哪些景点需要实名购票">实名购票</Link>与<Link className="link" to="/search?q=哪些景点需要实名预约">实名预约</Link>要求。</p>
          </div>
          <div className="card p-5 md:p-6">
            <h3 className="t-h3 !text-[18px]"><Link className="link" to="/destinations">{destinations.length} 个城市目的地</Link></h3>
            <p className="mt-2 text-[14.5px] text-ink-2">
              {destinations.filter((d) => d.climate).length} 个目的地有月均温和降水数据，可据此比较适宜月份。{destinations.filter((d) => d.cost).length} 个目的地提供按当地价格水平估算的每日参考费用。
            </p>
            <p className="mt-3 text-[14.5px] text-ink-2">
              规划行程时，可以查阅已收录的抵达方式、市内交通和住宿资料。小组最初整理的 {destinations.filter((d) => d.groupAuthored).length} 个目的地还提供地方美食介绍。
            </p>
            <Link to="/compare" className="link mt-3 inline-block text-sm font-medium">对比目的地</Link>
          </div>
        </div>
        <div className="card mt-4 p-5 md:p-6">
          <h3 className="t-h3 !text-[18px]">组织方式：主题分类 + 地理关联</h3>
          <p className="mt-1 max-w-[52em] text-[14.5px] text-ink-2">
            目的地按国家/地区和旅行主题浏览，景点按景观类型分类。已有 {attractions.filter((a) => a.destination).length} 处景点与城市双向关联。例如从
            <Link className="link" to="/destinations/beijing">北京</Link>的关联景点可以进入<Link className="link" to="/attractions/palace-museum">故宫博物院</Link>，也可以从景点页的“所属目的地”回到城市页。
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
            <p className="mt-1 text-[14.5px] text-ink-2">百科背景、交通说明和图片逐项标明出处。景点的开放时间、票价和预约规则依据官方资料整理，未收录票价不代表免费。</p>
          </div>
          <div className="card p-5">
            <CalendarCheck2 size={22} aria-hidden="true" className="text-brand" />
            <h3 className="mt-3 t-h3 !text-[18px]">更新时间 ≠ 采集日期</h3>
            <p className="mt-1 text-[14.5px] text-ink-2">更新时间取自来源页或维基条目的修订记录。查阅和核对日期表示本站查看资料的时间。开放时段使用景点当地时间，节假日前请再查官方公告。</p>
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
          <div className="card overflow-x-auto">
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
              <strong className="text-ink">为什么提供四个入口：</strong>小组问卷（56 份有效答卷，多选）中，39 人开始查找时已明确具体地点，21 人正在几个候选目的地之间比较。首页提供“直接搜索”与“帮我找目的地”，导航中可按目的地或景点浏览。
            </p>
            <p>
              <strong className="text-ink">为什么集中在详情页：</strong>有近期查找经历的 53 人中，30 人表示信息分散、需要反复切换平台。交通、美食、费用等判断“适不适合我”的信息集中放在目的地详情页。
            </p>
            <p>
              <strong className="text-ink">为什么强调来源：</strong>遇到说法不一致时，37 人会比较更多来源，33 人会查找官方信息，所以每个详情页都有“信息来源与更新”模块，已收录官网的景点另设“官方入口”。
            </p>
            <p>
              <strong className="text-ink">标签一致：</strong>导航、按钮、筛选字段和模块标题都使用小组标记表的优选术语，例如区分“出行月份”与“适宜月份”、“旅行预算”与“参考费用”、“景观类型”与“旅行主题”。
            </p>
          </div>
        </div>
      </section>

      {/* 图片署名清单 */}
      <section id="credits" className="mt-16 scroll-mt-24">
        <SectionTitle title="图片署名与使用许可" sub={`下表是小组原稿中的 ${groupPhotos.length} 张景观图片。其余城市与景点照片的署名和许可见各详情页图下说明和“信息来源与更新”表。`} />
        <ul className="card divide-y divide-line">
          {groupPhotos.map((a) => {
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

      {/* 首页十景视频与封面配图署名（以 media/motion/sources.txt 与 media/editorial/credits.txt 为准） */}
      <section id="media" className="mt-16 scroll-mt-24">
        <SectionTitle
          title="首页视频、封面配图与地球仪贴图署名"
          sub="十段轮播统一转码为 1280×720 H.264 无声循环片段，静帧转为 1280 宽 AVIF；原始剪辑参数见来源说明文件。"
        />
        <ul className="card divide-y divide-line">
          {HERO_SLIDES.map((s) => (
            <li key={s.id} className="grid gap-1 px-5 py-3 text-[14px] md:grid-cols-[180px_1fr_auto] md:items-center md:gap-4">
              <span className="font-medium">{s.title} · 实拍视频</span>
              <span className="text-ink-2">
                <a href={s.creditUrl} target="_blank" rel="noreferrer" className="hover:underline" lang="en">
                  {s.work}
                </a>{' '}
                · {s.creditAuthor}
              </span>
              <a href={s.licenseUrl} target="_blank" rel="noreferrer license" className="link inline-flex items-center gap-1 text-[13px]">
                {s.license}
                <ExternalLink size={12} aria-label="（站外链接）" />
              </a>
            </li>
          ))}
          {[...EDITORIAL_CREDITS, ...GLOBE_TEXTURE_CREDITS].map((c) => (
            <li key={c.name} className="grid gap-1 px-5 py-3 text-[14px] md:grid-cols-[180px_1fr_auto] md:items-center md:gap-4">
              <span className="font-medium">{c.name}</span>
              <span className="text-ink-2">
                {'url' in c ? (
                  <a href={c.url} target="_blank" rel="noreferrer" className="hover:underline">
                    {c.note}
                  </a>
                ) : (
                  c.note
                )}
              </span>
              {'licenseUrl' in c ? (
                <a href={c.licenseUrl} target="_blank" rel="noreferrer license" className="link inline-flex items-center gap-1 text-[13px]">
                  {c.license}
                  <ExternalLink size={12} aria-label="（站外链接）" />
                </a>
              ) : (
                <span className="text-[13px] text-ink-3">{c.license}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="meta mt-3">
          完整来源、原片地址与剪辑说明：
          <a href="/media/motion/sources.txt" target="_blank" rel="noreferrer" className="link">
            视频来源与许可
          </a>
          ；
          <a href="/media/editorial/credits.txt" target="_blank" rel="noreferrer" className="link">
            封面配图说明
          </a>
          ；
          <a href="/textures/solar/credits.txt" target="_blank" rel="noreferrer" className="link">
            地球仪贴图来源与许可
          </a>
          。使用公共领域素材不代表相关机构认可或推荐本网站。
        </p>
      </section>

      <section id="assets" className="mt-16 scroll-mt-24">
        <SectionTitle title="地图、字体与品牌素材" en="Credits" />
        <ul className="divide-y divide-line border-y border-line">
          {credits.map((c) => (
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
