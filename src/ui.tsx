import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { PRODUCTS, priceText, type Product } from './data'
import { go, useApp } from './store'

const PATHS: Record<string, string> = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', menu: 'M6 3h12l-1.5 17a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2L6 3zM5 8h14',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01', heart: 'M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6', bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', check: 'M5 12l5 5L20 6', x: 'M6 6l12 12M18 6L6 18',
  right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', down: 'M5 9l7 7 7-7',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeoff: 'M3 3l18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3 3.5M6.5 7.5C3.8 9.3 2 12 2 12s4 7 10 7c1.5 0 2.8-.4 4-1',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', pin: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S10 3 8 3.5 8 7 12 7zM12 7s2-4 4-3.5S16 7 12 7z',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.7l6.2-.9z', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v6h-4M14 18h2', settings: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01', logout: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01', mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  chat: 'M4 5h16v11H9l-5 4z', truck: 'M2 6h11v10H2zM13 9h4l3 3v4h-7M6 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', refresh: 'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5',
}
export const Icon = ({ n, className = '', fill = false }: { n: string; className?: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" className={`${/(^|\s)w-/.test(className) ? '' : 'w-5 h-5'} ${className}`} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={PATHS[n]} /></svg>
)

const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#F7E8D4"/><path d="M38 40h44l-5 54a5 5 0 0 1-5 4H48a5 5 0 0 1-5-4z" fill="none" stroke="#743D28" stroke-width="4" stroke-linejoin="round"/><rect x="34" y="32" width="52" height="8" rx="4" fill="#743D28"/><text x="60" y="112" font-size="9" text-anchor="middle" fill="#743D28" font-family="sans-serif">Photo unavailable</text></svg>')
export const Cup = ({ p, className = '' }: { p: Pick<Product, 'img' | 'name'>; className?: string }) => {
  const [bad, setBad] = useState(false)
  return <img src={bad ? FALLBACK : p.img} alt={p.name} loading="lazy" onError={() => setBad(true)} className={`object-cover ${className.includes('rounded') ? '' : 'rounded-2xl'} ${className}`} />
}

export const Logo = ({ small = false, size }: { small?: boolean; light?: boolean; size?: string }) => (
  <img src="/logo.png" alt="DAPUR VIMI" draggable={false} className={`w-auto select-none ${size || (small ? 'h-12 lg:h-14' : 'h-32')}`} />
)

type BP = ButtonHTMLAttributes<HTMLButtonElement> & { v?: 'primary' | 'secondary' | 'olive' | 'ghost' | 'danger'; loading?: boolean; full?: boolean; sm?: boolean }
export const Btn = ({ v = 'primary', loading, full, sm, className = '', children, disabled, ...r }: BP) => {
  const c = { primary: 'bg-tang text-white hover:bg-[#dd6a0c] shadow-[0_6px_14px_-4px_rgba(244,122,24,.6)]', secondary: 'bg-white text-cocoa border-2 border-cocoa/15 hover:border-tang hover:text-tang', olive: 'bg-olive text-white hover:bg-[#6d7439]', ghost: 'text-cocoa hover:bg-cocoa/10', danger: 'bg-white text-[#c0392b] border-2 border-[#c0392b]/30 hover:bg-[#c0392b]/10' }[v]
  return (
    <button {...r} disabled={disabled || loading} className={`inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold transition active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${sm ? 'h-10 px-4 text-sm' : 'h-12 px-6 text-base'} ${full ? 'w-full' : ''} ${c} ${className}`}>
      {loading && <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />}{children}
    </button>
  )
}
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`bg-white/80 rounded-3xl shadow-[0_8px_24px_-12px_rgba(116,61,40,.35)] ${className}`}>{children}</div>

export const Field = ({ label, error, children }: { label: string; error?: string; children: ReactNode }) => (
  <label className="block"><span className="block text-sm font-semibold mb-1.5">{label}</span>{children}{error && <span className="block text-sm text-[#c0392b] mt-1" role="alert">{error}</span>}</label>
)
export const inputCls = (err?: string) => `w-full h-12 rounded-2xl bg-white px-4 border-2 ${err ? 'border-[#c0392b]' : 'border-transparent'} placeholder:text-cocoa/40`

export const Page = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto w-full max-w-[1280px] px-4 md:px-8 pt-4 lg:pt-8">
    <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-4 md:gap-6">{children}</div>
  </div>
)
export const Title = ({ title, sub, back, action }: { title: string; sub?: string; back?: string; action?: ReactNode }) => (
  <div className="col-span-full flex items-end justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      {back && <button aria-label="Back" onClick={() => (back === 'back' ? history.back() : go(back))} className="shrink-0 w-10 h-10 rounded-full bg-white flex items-center justify-center hover:text-tang"><Icon n="left" /></button>}
      <div className="min-w-0"><h1 className="text-2xl md:text-4xl font-bold">{title}</h1>{sub && <p className="text-cocoa/70 text-sm md:text-base">{sub}</p>}</div>
    </div>{action}
  </div>
)
export const SeeAll = ({ title, to }: { title: string; to: string }) => (
  <div className="col-span-full flex items-center justify-between"><h2 className="text-xl md:text-2xl font-bold">{title}</h2><button onClick={() => go(to)} className="text-tang font-display font-semibold flex items-center gap-1 hover:underline">See All<Icon n="right" className="w-4 h-4" /></button></div>
)
export const Empty = ({ icon, title, body, cta, to }: { icon: string; title: string; body: string; cta?: string; to?: string }) => (
  <Card className="col-span-full p-10 text-center flex flex-col items-center gap-3">
    <div className="w-20 h-20 rounded-full bg-cream flex items-center justify-center text-tang"><Icon n={icon} className="w-9 h-9" /></div>
    <h3 className="text-xl font-bold">{title}</h3><p className="text-cocoa/70 max-w-sm">{body}</p>{cta && to && <Btn onClick={() => go(to)}>{cta}</Btn>}
  </Card>
)
export const Chip = ({ on, children, ...r }: { on: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...r} aria-pressed={on} className={`shrink-0 h-10 px-4 rounded-full font-display font-semibold text-sm transition active:scale-95 ${on ? 'bg-tang text-white shadow' : 'bg-white hover:bg-white/60'}`}>{children}</button>
)
export const Qty = ({ v, onChange, min = 1 }: { v: number; onChange: (d: number) => void; min?: number }) => (
  <div className="inline-flex items-center bg-cream rounded-full">
    <button aria-label="Decrease" disabled={v <= min} onClick={() => onChange(-1)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white disabled:opacity-40"><Icon n="minus" className="w-4 h-4" /></button>
    <span className="w-8 text-center font-display font-bold" aria-live="polite">{v}</span>
    <button aria-label="Increase" onClick={() => onChange(1)} className="w-9 h-9 rounded-full flex items-center justify-center bg-tang text-white"><Icon n="plus" className="w-4 h-4" /></button>
  </div>
)
export const Bar = ({ pct, color = 'bg-tang' }: { pct: number; color?: string }) => (
  <div className="h-3 rounded-full bg-cocoa/10 overflow-hidden"><div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: Math.min(100, pct) + '%' }} /></div>
)
export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`w-12 h-7 rounded-full p-0.5 transition ${on ? 'bg-olive' : 'bg-cocoa/20'}`}><span className={`block w-6 h-6 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} /></button>
)

export const StatusBadge = ({ s }: { s: string }) => {
  const m: Record<string, [string, string]> = { received: ['Order Received', 'bg-tang/15 text-tang'], preparing: ['Preparing', 'bg-tang/15 text-tang'], ready: ['Ready for Pickup', 'bg-olive/20 text-olive'], completed: ['Completed', 'bg-olive/20 text-olive'], cancelled: ['Cancelled', 'bg-blush/30 text-[#b03a3a]'] }
  return <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${m[s][1]}`}>{m[s][0]}</span>
}

export const FakeQR = ({ seed, size = 'w-56 h-56' }: { seed: string; size?: string }) => {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296 }
  const N = 25; const cells: ReactNode[] = []
  const corner = (x: number, y: number): [number, number] | null => (x < 7 && y < 7 ? [x, y] : x > 17 && y < 7 ? [x - 18, y] : x < 7 && y > 17 ? [x, y - 18] : null)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let on = rnd() > 0.52
    const c = corner(x, y)
    if (c) on = Math.max(Math.abs(c[0] - 3), Math.abs(c[1] - 3)) !== 2
    else if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) on = false
    if (on) cells.push(<rect key={x + '-' + y} x={x} y={y} width="1" height="1" />)
  }
  return (
    <div className={`relative bg-white rounded-2xl p-3 ${size}`}>
      <svg viewBox={`0 0 ${N} ${N}`} className="w-full h-full" fill="#743D28" shapeRendering="crispEdges">{cells}</svg>
      <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-blush text-cocoa text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap">SCAN ME</span>
    </div>
  )
}

export const ProductCard = ({ p }: { p: Product }) => {
  const A = useApp(); const fav = A.s.favs.includes(p.id)
  return (
    <Card className="col-span-2 lg:col-span-3 p-3 md:p-4 flex flex-col group hover:-translate-y-1 transition">
      <div className="relative">
        <button onClick={() => go('/product/' + p.id)} aria-label={'Open ' + p.name} className="block w-full bg-cream/70 rounded-2xl"><Cup p={p} className="w-full aspect-square group-hover:scale-105 transition" /></button>
        <button onClick={() => A.toggleFav(p.id)} aria-label={fav ? 'Remove favorite' : 'Add favorite'} aria-pressed={fav} className={`absolute top-2 right-2 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center active:scale-90 transition ${fav ? 'text-blush' : 'text-cocoa/50'}`}><Icon n="heart" fill={fav} /></button>
      </div>
      <button onClick={() => go('/product/' + p.id)} className="text-left mt-3 flex-1"><h3 className="font-bold text-base md:text-lg leading-tight">{p.name}</h3><p className="text-xs md:text-sm text-cocoa/70 mt-1 line-clamp-2">{p.desc}</p></button>
      <div className="flex items-center justify-between mt-3 gap-2">
        <span className="font-display font-bold text-base md:text-lg">{priceText(p)}</span>
        <button disabled={!p.available} onClick={() => A.quickAdd(p.id)} aria-label={'Add ' + p.name + ' to cart'} className="h-10 px-3 md:px-4 rounded-full bg-tang text-white font-display font-semibold text-sm flex items-center gap-1 hover:bg-[#dd6a0c] active:scale-90 transition disabled:opacity-40"><Icon n="plus" className="w-4 h-4" />{p.available ? 'Add' : 'Sold out'}</button>
      </div>
    </Card>
  )
}

export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t) }, [ms]); return n }
export const fmtDate = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const prodsOf = (ids: string[]) => ids.map((i) => PRODUCTS.find((p) => p.id === i)!).filter(Boolean)

export const Modal = ({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-cocoa/50" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
    <div onClick={(e) => e.stopPropagation()} className="bg-cream w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] p-6 anim-pop">
      <div className="flex items-center justify-between mb-4"><h2 className="text-2xl font-bold">{title}</h2>{onClose && <button aria-label="Close" onClick={onClose} className="w-9 h-9 rounded-full bg-white flex items-center justify-center"><Icon n="x" className="w-4 h-4" /></button>}</div>
      {children}
    </div>
  </div>
)
