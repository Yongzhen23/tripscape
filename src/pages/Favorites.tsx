import { Link } from 'react-router-dom'
import { CloudCheck, Heart, Landmark, LogOut, MapPin, User, Utensils, X } from 'lucide-react'
import { destinationBySlug, destinations, foodById } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { photos } from '../data/photos'
import { logoutAccount, useAuth } from '../lib/auth'
import { openAuth, removeFavorite, useFavorites, type Favorite } from '../lib/store'
import { CompareButton } from '../components/Actions'
import { DestinationCover } from '../components/DestinationCover'
import { Photo } from '../components/Photo'
import { EmptyState, PageHeader } from '../components/ui'
import { useDocumentTitle, useFromState, usePageQuery } from '../lib/nav'

const typeTabs = [
  { key: 'all', label: '全部' },
  { key: 'destination', label: '目的地' },
  { key: 'attraction', label: '景点' },
  { key: 'food', label: '特色美食' },
] as const

/** 一条收藏：按对象编号从内容库重新取名称与封面；对象已下线时提示不可用 */
function FavRow({ f }: { f: Favorite }) {
  const from = useFromState()
  const remove = (
    <button type="button" onClick={() => removeFavorite(f.type, f.id)} className="btn btn-quiet btn-sm text-ink-2">
      <X size={15} aria-hidden="true" />
      取消收藏
    </button>
  )
  let thumb: React.ReactNode = null
  let kind = ''
  let title = ''
  let sub = ''
  let to = ''
  let extra: React.ReactNode = null
  if (f.type === 'destination' && destinationBySlug[f.id]) {
    const d = destinationBySlug[f.id]
    thumb = <DestinationCover d={d} className="size-full" sizes="160px" />
    kind = '目的地'
    title = d.name
    sub = `${d.country} · ${d.summary}`
    to = `/destinations/${d.slug}`
    extra = <CompareButton slug={d.slug} />
  } else if (f.type === 'attraction' && attractionBySlug[f.id]) {
    const a = attractionBySlug[f.id]
    thumb = a.photoId && photos[a.photoId] ? <Photo photo={photos[a.photoId]} className="size-full" sizes="160px" /> : <div className="size-full bg-mint" aria-hidden="true" />
    kind = `景点 · ${a.landscapeTypes.join('、')}`
    title = a.name
    sub = `${a.location.split('，')[0]} · ${a.summary}`
    to = `/attractions/${a.slug}`
  } else if (f.type === 'food' && foodById[f.id]) {
    const food = foodById[f.id]
    const d = destinationBySlug[food.destination]
    thumb = (
      <div className="grid size-full place-items-center bg-accent-50 text-accent-700">
        <Utensils size={26} aria-hidden="true" />
      </div>
    )
    kind = food.kind === "特色美食" ? "特色美食" : `特色美食 · ${food.kind}`
    title = food.name
    sub = `${d.name} · ${food.paragraphs[0].split('。')[0]}。`
    to = `/destinations/${d.slug}#food-${food.id}` // 直达 P2.1-B6 美食模块
  } else {
    return (
      <li className="card flex items-center justify-between gap-3 p-4">
        <p className="text-[14px] text-ink-2">这条收藏对应的内容已不在本站（{f.id}），可以取消收藏。</p>
        {remove}
      </li>
    )
  }
  return (
    <li className="card card-link flex gap-4 p-3 sm:p-4">
      <div className="size-20 shrink-0 overflow-hidden rounded-[10px] sm:h-24 sm:w-32">{thumb}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="meta">{kind}</p>
        <h3 className="t-h3 !text-[18px]">
          <Link to={to} state={from} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-[14px] text-ink-2">{sub}</p>
        <div className="relative z-10 mt-1.5 flex flex-wrap gap-2">
          <Link to={to} state={from} className="btn btn-primary btn-sm">
            {f.type === 'food' ? '查看美食模块' : '打开详情'}
          </Link>
          {extra}
          {remove}
        </div>
      </div>
    </li>
  )
}

/** 收藏条目所属的目的地（用于“按目的地归组”）；景点没有目的地页时归到“其他地区” */
function groupOf(f: Favorite): string {
  if (f.type === 'destination') return f.id
  if (f.type === 'food') return foodById[f.id]?.destination ?? 'other'
  return attractionBySlug[f.id]?.destination ?? 'other'
}

/** P6 我的收藏 */
export default function Favorites() {
  useDocumentTitle('我的收藏')
  const favs = useFavorites()
  const auth = useAuth()
  const { params, update: set } = usePageQuery()
  const view = params.get('view') === 'destination' ? 'destination' : 'type'
  const tab = (params.get('type') ?? 'all') as (typeof typeTabs)[number]['key']
  const sorted = [...favs].sort((a, b) => b.savedAt - a.savedAt)
  const shown = tab === 'all' ? sorted : sorted.filter((f) => f.type === tab)
  const groups = [...destinations.map((d) => ({ key: d.slug, label: d.name, sub: d.country })), { key: 'other', label: '其他地区', sub: '所在城市暂无目的地页的景点' }]
    .map((g) => ({ ...g, items: sorted.filter((f) => groupOf(f) === g.key) }))
    .filter((g) => g.items.length)

  return (
    <div className="container-page">
      {/* P6-B1 收藏视图切换与本机/云端同步说明栏 */}
      <section data-block="P6-B1">
        <PageHeader
          title="我的收藏"
          lead={
            auth.user
              ? `已登录为「${auth.user.username}」，收藏、对比与反馈已自动云端同步，更换设备登录即可恢复。`
              : '未登录时收藏保存在当前浏览器中；登录或注册账号即可跨设备云端保存。'
          }
        >
          {auth.available &&
            (auth.user ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3.5 py-2 text-[13.5px] font-medium text-brand-900">
                  <CloudCheck size={16} aria-hidden="true" className="text-brand" />
                  {auth.syncStatus === 'saving' ? '正在同步…' : '云端已同步'}
                </span>
                <button
                  type="button"
                  onClick={() => void logoutAccount()}
                  className="btn btn-secondary btn-sm"
                >
                  <LogOut size={15} aria-hidden="true" />
                  退出登录
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => openAuth('login')} className="btn btn-primary btn-sm">
                  <User size={15} aria-hidden="true" />
                  登录同步
                </button>
                <button type="button" onClick={() => openAuth('register')} className="btn btn-secondary btn-sm">
                  注册账号
                </button>
              </div>
            ))}
        </PageHeader>
        {favs.length > 0 && (
          <div className="card flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between md:p-4">
            <div role="group" aria-label="查看方式" className="inline-flex rounded-md bg-page p-1 max-md:[&_button]:flex-1">
              {[
                { k: 'type', l: '按内容类型' },
                { k: 'destination', l: '按目的地' },
              ].map((v) => (
                <button key={v.k} type="button" aria-pressed={view === v.k} onClick={() => set({ view: v.k === 'type' ? '' : v.k })} className={`h-11 rounded-sm px-3 text-sm font-medium transition-colors ${view === v.k ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink'}`}>
                  {v.l}
                </button>
              ))}
            </div>
            {view === 'type' && (
              <div role="group" aria-label="内容类型" className="flex flex-wrap gap-1.5 max-[368px]:grid max-[368px]:grid-cols-2">
                {typeTabs.map((t) => (
                  <button key={t.key} type="button" className="chip max-sm:flex-1 max-sm:gap-1 max-sm:px-2 max-sm:text-[13px]" aria-pressed={tab === t.key} onClick={() => set({ type: t.key === 'all' ? '' : t.key })}>
                    {t.label}
                    <span className="chip-count">{t.key === 'all' ? favs.length : favs.filter((f) => f.type === t.key).length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* P6-B2 收藏列表区（含空收藏态） */}
      <section data-block="P6-B2" aria-label="收藏列表" className="mt-6">
        {!favs.length ? (
          <EmptyState
            icon={<Heart size={22} aria-hidden="true" />}
            title="还没有收藏内容"
            actions={
              <>
                <Link to="/find" className="btn btn-primary">
                  帮我找目的地
                </Link>
                <Link to="/destinations" className="btn btn-secondary">
                  浏览目的地
                </Link>
                <Link to="/attractions" className="btn btn-secondary">
                  浏览景点
                </Link>
              </>
            }
          >
            在目的地、景点或特色美食旁点击“收藏”，就会出现在这里。收藏的目的地可以直接加入对比。
          </EmptyState>
        ) : view === 'type' ? (
          shown.length ? (
            <ul className="grid gap-3 lg:grid-cols-2">
              {shown.map((f) => (
                <FavRow key={`${f.type}-${f.id}`} f={f} />
              ))}
            </ul>
          ) : (
            <p className="card px-5 py-6 text-[15px] text-ink-2">这一类还没有收藏。</p>
          )
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.key} aria-labelledby={`grp-${g.key}`}>
                <h2 id={`grp-${g.key}`} className="mb-3 flex items-center gap-2 t-h3 !text-[18px]">
                  {g.key === 'other' ? <Landmark size={17} aria-hidden="true" className="text-ink-3" /> : <MapPin size={17} aria-hidden="true" className="text-brand" />}
                  {g.label}
                  <span className="text-[13px] font-normal text-ink-3">
                    {g.sub} · {g.items.length} 项
                  </span>
                </h2>
                <ul className="grid gap-3 lg:grid-cols-2">
                  {g.items.map((f) => (
                    <FavRow key={`${f.type}-${f.id}`} f={f} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
