import { Fragment, useState } from 'react'
import { ADDONS, BOBA_IMG, CATS, matches, norm, priceText, ICES, LARGE_EXTRA, PRODUCTS, SUGARS, TOPPINGS, prod, rp, unitPrice, type CartItem } from '../data'
import { go, useApp } from '../store'
import { Btn, Card, Chip, Cup, Empty, Icon, Page, ProductCard, Qty, SeeAll, Title } from '../ui'

export function Home() {
  const A = useApp(); const [q, setQ] = useState('')
  const sug = norm(q) ? PRODUCTS.filter((p) => matches(p, q)).slice(0, 5) : []
  const popular = [...PRODUCTS].filter((p) => p.kind === 'drink').sort((a, b) => b.pop - a.pop).slice(0, 4)
  const food = PRODUCTS.filter((p) => p.kind !== 'drink').slice(0, 4)
  return (
    <Page>
      <div className="col-span-full flex items-center justify-between">
        <div><p className="text-cocoa/70 text-sm">{A.isUser ? 'Welcome back' : 'Welcome'}</p><h1 className="text-3xl md:text-4xl font-extrabold">Hi, {A.isUser ? A.s.profile.name.split(' ')[0] : 'Vimi Friend'}!</h1></div>
        <button onClick={() => go('/notifications')} aria-label={`Notifications, ${A.unread} unread`} className="relative w-12 h-12 rounded-full bg-white flex items-center justify-center hover:text-tang">
          <Icon n="bell" />{A.isUser && A.unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-blush text-cocoa text-xs font-bold flex items-center justify-center">{A.unread}</span>}
        </button>
      </div>
      <div className="col-span-full lg:col-span-7 relative">
        <form onSubmit={(e) => { e.preventDefault(); go('/search?q=' + encodeURIComponent(q)) }} className="relative">
          <Icon n="search" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-cocoa/50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Thai tea, rice bowls..." className="w-full h-14 rounded-full bg-white pl-12 pr-24" aria-label="Search products" />
          <button className="absolute right-2 top-1/2 -translate-y-1/2 h-10 px-4 rounded-full bg-tang text-white font-display font-semibold">Search</button>
        </form>
        {sug.length > 0 && <Card className="absolute z-20 left-0 right-0 mt-2 p-2 anim-pop bg-white">{sug.map((p) => <button key={p.id} onClick={() => go('/product/' + p.id)} className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-cream text-left"><Cup p={p} className="w-10 h-10" /><span className="flex-1 font-semibold">{p.name}</span><span className="text-sm">{priceText(p)}</span></button>)}</Card>}
      </div>
      <div className="col-span-full lg:col-span-5">
        <div className="bg-white rounded-full p-1 grid grid-cols-2 h-14" role="radiogroup" aria-label="Order type">
          {(['pickup', 'delivery'] as const).map((m) => <button key={m} role="radio" aria-checked={A.s.mode === m} onClick={() => { A.set({ mode: m }); A.toast(m === 'pickup' ? 'Self Pickup selected' : 'Delivery selected', 'info') }} className={`rounded-full font-display font-semibold flex items-center justify-center gap-2 transition ${A.s.mode === m ? 'bg-tang text-white shadow' : ''}`}><Icon n={m === 'pickup' ? 'bag' : 'truck'} className="w-5 h-5" />{m === 'pickup' ? 'Self Pickup' : 'Delivery'}</button>)}
        </div>
      </div>
      <div className="col-span-full lg:col-span-8 relative overflow-hidden rounded-[2rem] bg-tang text-white p-6 md:p-10 flex items-center">
        <div className="relative z-10 max-w-[55%] md:max-w-[52%]">
          <span className="inline-block bg-blush text-cocoa text-xs font-bold px-3 py-1 rounded-full mb-3">THIS WEEK ONLY</span>
          <h2 className="text-3xl md:text-5xl font-extrabold">Thai Tea Original</h2><p className="mt-2 mb-5 opacity-90">Our signature Thai tea with creamy milk. Your daily dose of happiness.</p>
          <Btn v="secondary" onClick={() => go('/product/t1')}>Order Now</Btn>
        </div>
        <Cup p={prod('t1')} className="absolute inset-y-0 right-0 w-[42%] h-full rounded-none" /><span className="absolute inset-y-0 right-[42%] w-16 bg-gradient-to-r from-tang to-transparent" aria-hidden />
      </div>
      <div className="col-span-full lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
        {[['receipt', 'Order Status', '/orders'], ['gift', 'Rewards', '/rewards'], ['heart', 'Favorites', '/profile/favorites']].map(([i, t, to]) => (
          <button key={t} onClick={() => go(to)} className="bg-white rounded-3xl p-3 lg:p-4 flex flex-col lg:flex-row items-center gap-2 lg:gap-4 hover:bg-white/60 active:scale-95 transition"><span className="w-11 h-11 rounded-full bg-cream text-tang flex items-center justify-center"><Icon n={i} /></span><span className="font-display font-semibold text-sm lg:text-base">{t}</span></button>
        ))}
      </div>
      <div className="col-span-full"><h2 className="text-xl md:text-2xl font-bold mb-3">Categories</h2>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 lg:grid lg:grid-cols-4">
          {CATS.map((c) => { const ex = PRODUCTS.find((p) => p.cat === c.id)!; return <button key={c.id} onClick={() => go('/menu?cat=' + c.id)} className="shrink-0 w-32 lg:w-auto bg-white rounded-3xl p-3 flex flex-col items-center gap-1 hover:-translate-y-1 transition"><Cup p={ex} className="w-full aspect-square" /><span className="font-display font-semibold text-sm text-center leading-tight">{c.name}</span></button> })}
        </div></div>
      <SeeAll title="Popular Drinks" to="/menu" />{popular.map((p) => <ProductCard key={p.id} p={p} />)}
      <SeeAll title="Recommended Food" to="/menu?cat=food" />{food.map((p) => <ProductCard key={p.id} p={p} />)}
    </Page>
  )
}

export function Menu({ q, search = false }: { q: URLSearchParams; search?: boolean }) {
  const [text, setText] = useState(q.get('q') || ''); const [cat, setCat] = useState(q.get('cat') || 'all')
  const [sort, setSort] = useState('pop'); const [max, setMax] = useState(30000)
  const searching = norm(text) !== ''
  const key = (p: { price: number }) => p.price
  const list = [...PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && p.price <= max && matches(p, text))].sort((a, b) => (sort === 'pop' ? b.pop - a.pop : sort === 'low' ? key(a) - key(b) : sort === 'high' ? key(b) - key(a) : a.added - b.added))
  const groups = cat === 'all' && !searching ? CATS.map((c) => ({ c, items: list.filter((p) => p.cat === c.id) })).filter((g) => g.items.length) : [{ c: null, items: list }]
  return (
    <Page>
      <Title title={search ? 'Search Menu' : cat === 'all' ? 'Menu' : CATS.find((c) => c.id === cat)?.name || 'Menu'} sub={search ? 'Find drinks and food by name' : 'Fresh, handcrafted, made for you'} />
      <div className="col-span-full lg:col-span-5 relative"><Icon n="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-cocoa/50" />
        <input autoFocus={search} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search Thai Tea, Hainan, Choco..." aria-label="Search menu" className="w-full h-12 rounded-full bg-white pl-12 pr-12 [&::-webkit-search-cancel-button]:hidden" />
        {text && <button aria-label="Clear search" onClick={() => setText('')} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-cream flex items-center justify-center hover:text-tang"><Icon n="x" className="w-4 h-4" /></button>}</div>
      <div className="col-span-full md:col-span-4 lg:col-span-4 flex items-center gap-3 bg-white rounded-full px-4 h-12"><span className="text-sm font-semibold whitespace-nowrap">Max {rp(max)}</span><input type="range" min={15000} max={30000} step={1000} value={max} onChange={(e) => setMax(+e.target.value)} className="flex-1 accent-[#F47A18]" aria-label="Maximum price" /></div>
      <div className="col-span-full md:col-span-4 lg:col-span-3"><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="w-full h-12 rounded-full bg-white px-4 font-semibold"><option value="pop">Sort: Popularity</option><option value="low">Sort: Price low to high</option><option value="high">Sort: Price high to low</option><option value="new">Sort: Newest</option></select></div>
      <div className="col-span-full flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 md:mx-0 md:px-0">
        <Chip on={cat === 'all'} onClick={() => setCat('all')}>All</Chip>{CATS.map((c) => <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>)}
      </div>
      {searching && <p className="col-span-full text-sm text-cocoa/70" aria-live="polite">{list.length} result{list.length === 1 ? '' : 's'} for "{text.trim()}"</p>}
      {search && !searching && <Card className="col-span-full p-6 text-center"><p className="font-semibold mb-3">Type a product name to search. Try:</p><div className="flex flex-wrap gap-2 justify-center">{['Thai Tea', 'Green Tea', 'Coffee', 'Choco', 'Hainan', 'Charsiu', 'Miso', 'Japanese Curry'].map((x) => <Chip key={x} on={false} onClick={() => setText(x)}>{x}</Chip>)}</div></Card>}
      {groups.map((g) => (
        <Fragment key={g.c?.id || 'all'}>
          {g.c && <h2 className="col-span-full text-xl md:text-2xl font-bold mt-2">{g.c.name}</h2>}
          {g.items.map((p) => <ProductCard key={p.id} p={p} />)}
        </Fragment>
      ))}
      {list.length === 0 && <Empty icon="search" title="No matches found" body={searching ? `Nothing matches "${text.trim()}"${cat !== 'all' ? ' in this category' : ''}. Check the spelling or clear filters.` : 'No products match your filters. Try a higher price limit.'} cta="Reset filters" to={search ? '/search' : '/menu'} />}
    </Page>
  )
}

const defaults = (pid: string): Omit<CartItem, 'id'> => ({ pid, size: 'Regular', sugar: 50, ice: 'Normal Ice', toppings: [], addons: [], qty: 1 })
const Group = ({ title, extra, children }: { title: string; extra?: string; children: React.ReactNode }) => (
  <section><div className="flex items-baseline justify-between mb-2"><h3 className="text-lg font-bold">{title}</h3>{extra && <span className="text-xs text-cocoa/60">{extra}</span>}</div><div className="flex flex-wrap gap-2">{children}</div></section>
)
const Opt = ({ on, onClick, children, price, img }: { on: boolean; onClick: () => void; children: React.ReactNode; price?: number; img?: string }) => (
  <button onClick={onClick} aria-pressed={on} className={`h-11 px-4 rounded-2xl font-semibold text-sm flex items-center gap-2 border-2 transition active:scale-95 ${on ? 'bg-tang text-white border-tang' : 'bg-white border-transparent hover:border-tang/50'}`}>
    {img && <img src={img} alt="" className="w-7 h-7 rounded-full object-cover -ml-2" />}{on && <Icon n="check" className="w-4 h-4" />}{children}{price ? <span className={on ? 'opacity-90' : 'text-tang'}>+{rp(price)}</span> : null}
  </button>
)
function useDraft(pid: string, edit: string | null) {
  const A = useApp(); const key = pid + ':' + (edit || '')
  const ex = edit ? A.s.cart.find((i) => i.id === edit) : null
  const d = A.drafts[key] || (ex ? { ...ex } : defaults(pid))
  const upd = (p: Partial<typeof d>) => A.setDraft(key, { ...d, ...p })
  return { d, upd, clear: () => A.setDraft(key, null) }
}
const tog = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
function Options({ d, upd }: { d: Omit<CartItem, 'id'>; upd: (p: Partial<CartItem>) => void }) {
  return (
    <div className="flex flex-col gap-6">
      <Group title="Size" extra="Large adds Rp5.000">{(['Regular', 'Large'] as const).map((s) => <Opt key={s} on={d.size === s} onClick={() => upd({ size: s })} price={s === 'Large' ? LARGE_EXTRA : 0}>{s}</Opt>)}</Group>
      <Group title="Sweetness">{SUGARS.map((s) => <Opt key={s} on={d.sugar === s} onClick={() => upd({ sugar: s })}>{s}%</Opt>)}</Group>
      <Group title="Ice Level">{ICES.map((s) => <Opt key={s} on={d.ice === s} onClick={() => upd({ ice: s })}>{s}</Opt>)}</Group>
      <Group title="Toppings" extra="Choose any">{TOPPINGS.map((t) => <Opt key={t.name} on={d.toppings.includes(t.name)} price={t.price} img={t.name.startsWith('Boba') ? BOBA_IMG : undefined} onClick={() => upd({ toppings: tog(d.toppings, t.name) })}>{t.name}</Opt>)}</Group>
      <Group title="Add-ons" extra="Choose any">{ADDONS.map((t) => <Opt key={t.name} on={d.addons.includes(t.name)} price={t.price} onClick={() => upd({ addons: tog(d.addons, t.name) })}>{t.name}</Opt>)}</Group>
    </div>
  )
}

export function Detail({ id }: { id: string }) {
  const A = useApp(); const p = PRODUCTS.find((x) => x.id === id)
  const { d, upd, clear } = useDraft(id, null)
  if (!p) return <Page><Empty icon="search" title="Product not found" body="This item is no longer on the menu." cta="Back to Menu" to="/menu" /></Page>
  const drink = p.kind === 'drink'; const fav = A.s.favs.includes(id); const unit = unitPrice(d)
  return (
    <Page>
      <Title title={p.name} back="back" />
      <div className="col-span-full lg:col-span-6"><Card className="p-6 relative"><Cup p={p} className="w-full max-w-md mx-auto aspect-square" />
        <button onClick={() => A.toggleFav(id)} aria-pressed={fav} aria-label="Toggle favorite" className={`absolute top-4 right-4 w-11 h-11 rounded-full bg-white shadow flex items-center justify-center ${fav ? 'text-blush' : 'text-cocoa/50'}`}><Icon n="heart" fill={fav} /></button></Card></div>
      <div className="col-span-full lg:col-span-6 flex flex-col gap-5">
        <div><span className="text-xs font-bold bg-olive/20 text-olive px-3 py-1 rounded-full">{CATS.find((c) => c.id === p.cat)!.name}</span><p className="mt-3 text-lg text-cocoa/80">{p.desc}</p><p className="font-display text-3xl font-extrabold text-tang mt-2">{priceText(p)}</p></div>
        {drink && <Options d={d} upd={upd} />}
        {!drink && <label className="block"><span className="block font-bold text-lg mb-2">Notes for your order <span className="text-sm font-normal text-cocoa/60">(optional)</span></span><textarea value={d.note || ''} maxLength={120} onChange={(e) => upd({ note: e.target.value })} placeholder="e.g. less spicy, no chili sauce" className="w-full rounded-2xl bg-white p-4 min-h-24" /></label>}
        <div className="flex items-center justify-between"><span className="font-bold text-lg">Quantity</span><Qty v={d.qty} onChange={(x) => upd({ qty: d.qty + x })} /></div>
        <div className="flex flex-col sm:flex-row gap-3">
          {drink && <Btn v="secondary" full onClick={() => go('/customize/' + id)}><Icon n="settings" className="w-5 h-5" />Customize Drink</Btn>}
          <Btn full disabled={!p.available} onClick={() => { const { qty, ...c } = d; A.addToCart(c, qty); clear() }}>{'Add to Cart - ' + rp(unit * d.qty)}</Btn>
        </div>
      </div>
    </Page>
  )
}

export function Customize({ id, edit }: { id: string; edit: string | null }) {
  const A = useApp(); const p = prod(id); const { d, upd, clear } = useDraft(id, edit)
  if (!p || p.kind !== 'drink') return <Page><Empty icon="menu" title="Nothing to customize" body="Only drinks can be customized." cta="Back to Menu" to="/menu" /></Page>
  const unit = unitPrice(d)
  const lines: [string, number][] = [[p.name + ' (' + d.size + ')', p.price + (d.size === 'Large' ? LARGE_EXTRA : 0)], ...d.toppings.map((t) => [t, TOPPINGS.find((x) => x.name === t)!.price] as [string, number]), ...d.addons.map((t) => [t, ADDONS.find((x) => x.name === t)!.price] as [string, number])]
  return (
    <Page>
      <Title title={edit ? 'Edit Customization' : 'Customize Drink'} sub={p.name} back="back" />
      <div className="col-span-full lg:col-span-7"><Card className="p-5 md:p-8"><Options d={d} upd={upd} /></Card></div>
      <div className="col-span-full lg:col-span-5"><div className="lg:sticky lg:top-24"><Card className="p-6 flex flex-col gap-4">
        <div className="flex items-center gap-4"><Cup p={p} className="w-20 h-20" /><div><h2 className="text-xl font-bold">{p.name}</h2><p className="text-sm text-cocoa/70">{d.sugar}% sugar, {d.ice}</p></div></div>
        <ul className="text-sm flex flex-col gap-1.5 border-y border-cocoa/10 py-3">{lines.map(([n, v], k) => <li key={n} className="flex justify-between"><span>{n}</span><span>{rp(v)}</span></li>)}</ul>
        <div className="flex items-center justify-between"><span className="font-bold">Quantity</span><Qty v={d.qty} onChange={(x) => upd({ qty: d.qty + x })} /></div>
        <div className="flex justify-between items-baseline"><span className="font-bold">Total</span><span className="font-display text-3xl font-extrabold text-tang">{rp(unit * d.qty)}</span></div>
        {edit ? <Btn onClick={() => { A.updateItem(edit, d as CartItem); clear(); go('/cart') }}>Save Changes</Btn> : <Btn onClick={() => { const { qty, ...c } = d; A.addToCart(c, qty); clear(); go('/cart') }}>Add to Cart</Btn>}
        <Btn v="ghost" onClick={() => { clear() }}>Reset options</Btn>
      </Card></div></div>
    </Page>
  )
}
