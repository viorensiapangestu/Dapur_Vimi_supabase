import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { CartItem, VOUCHERS, deliveryFee, AREAS, lineTotal, prod, unitPrice, levelOf } from './data'
import { supabase } from './supabase'
import { blank, fetchAll, syncDiff } from './remote'

// ---------- router ----------
export const parseHash = () => {
  const h = window.location.hash.replace(/^#/, '') || '/'
  const [path, qs] = h.split('?')
  return { path, q: new URLSearchParams(qs || '') }
}
export const go = (to: string) => { window.location.hash = to }
export const useRoute = () => {
  const [r, setR] = useState(parseHash())
  useEffect(() => {
    const f = () => { setR(parseHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return r
}

// ---------- types ----------
export type Address = { id: string; label: string; street: string; area: string; km: number; lat?: number; lng?: number }
export type Order = {
  id: string; items: (CartItem & { name: string; unit: number })[]; subtotal: number; fee: number; discount: number; total: number
  mode: 'pickup' | 'delivery'; address?: Address; recipient: { name: string; phone: string }; pickupDate: string; pickupTime: string
  createdAt: number; statusAt: number; status: 'received' | 'preparing' | 'ready' | 'completed' | 'cancelled'; paid: boolean; voucher?: string; prep: number
}
export type Notif = { id: string; cat: 'order' | 'promo' | 'reward' | 'general'; title: string; body: string; at: number; read: boolean; link?: string }
export type Entry = { id: string; type: 'earn' | 'redeem'; title: string; points: number; at: number; status: string; wid?: string }
type Wallet = { uid: string; vid: string; at: number; status: 'Active' | 'Used' }
type Account = { email: string; password: string; name: string; phone: string }
type Profile = { name: string; email: string; phone: string; photo: string }
export type State = {
  auth: 'none' | 'guest' | 'user'; accounts: Account[]; profile: Profile; cart: CartItem[]; favs: string[]
  mode: 'pickup' | 'delivery'; addresses: Address[]; addressId: string | null; recipient: { name: string; phone: string }
  pickup: { date: string; time: string }; voucherId: string | null; payment: null | { orderId: string; startedAt: number }
  orders: Order[]; latestOrderId: string | null; points: number; lifetime: number; wallet: Wallet[]; history: Entry[]
  notifs: Notif[]; prefs: Record<string, boolean>; lang: string
}

export const uid = () => Math.random().toString(36).slice(2, 9)
const day = 86400000
const now = Date.now()
const initial = (): State => ({
  auth: 'none', accounts: [{ email: 'vimi@example.com', password: 'vimi1234', name: 'Vimi Friend', phone: '+62 812 3456 7890' }],
  profile: { name: 'Vimi Friend', email: 'vimi@example.com', phone: '+62 812 3456 7890', photo: '' },
  cart: [], favs: ['t1', 'o3'], mode: 'pickup',
  addresses: [],
  addressId: null, recipient: { name: 'Vimi Friend', phone: '+62 812 3456 7890' }, pickup: { date: '', time: '' }, voucherId: null, payment: null,
  orders: [],
  latestOrderId: null, points: 320, lifetime: 320, wallet: [],
  history: [{ id: 'h3', type: 'earn', title: 'Welcome bonus', points: 320, at: now - 10 * day, status: 'Earned' }],
  notifs: [
    { id: 'n1', cat: 'promo', title: 'Weekend Happiness Deal', body: 'Get a free topping on any Thai Tea this weekend.', at: now - 3600000, read: false, link: '/product/t1' },
    { id: 'n2', cat: 'reward', title: 'You have a new voucher', body: 'Redeem Free Topping with just 100 points.', at: now - 7200000, read: false, link: '/rewards/vouchers' },
    { id: 'n3', cat: 'general', title: 'New stall hours', body: 'We are now open daily 10:00 - 21:00.', at: now - day, read: true },
  ],
  prefs: { order: true, promo: true, reward: true, general: false, email: true }, lang: 'English',
})
const KEY = 'vimi-state-v4'
const load = (): State => {
  const base = supabase ? blank(initial()) : initial()
  try { const s = localStorage.getItem(KEY); if (s) return { ...base, ...JSON.parse(s) } } catch { /* ignore */ }
  return base
}

export const PROTECTED = ['/cart', '/checkout', '/payment', '/confirmation', '/orders', '/rewards', '/profile', '/notifications']

export const totalsOf = (s: State) => {
  const subtotal = s.cart.reduce((a, i) => a + lineTotal(i), 0)
  const addr = s.addresses.find((a) => a.id === s.addressId)
  const fee = s.mode === 'delivery' && s.cart.length && addr ? deliveryFee(addr.km) : 0
  const w = s.wallet.find((x) => x.uid === s.voucherId && x.status === 'Active')
  let discount = 0
  if (w) {
    const k = VOUCHERS.find((v) => v.id === w.vid)!.kind
    const drinks = s.cart.filter((i) => prod(i.pid).kind === 'drink')
    if (k === 'pct') discount = Math.round(subtotal * 0.1)
    if (k === 'flat') discount = Math.min(15000, subtotal)
    if (k === 'topping') discount = drinks.length ? 4000 : 0
    if (k === 'drink') { const pr = drinks.map((i) => prod(i.pid).price).filter((x) => x > 0); discount = pr.length ? Math.min(...pr) : 0 }
  }
  return { subtotal, fee, discount, total: Math.max(0, subtotal - discount + fee), addr }
}

type Toast = { id: string; msg: string; type: 'ok' | 'err' | 'info' }
type Confirm = { title: string; body: string; yes: string; onYes: () => void } | null
type Draft = Omit<CartItem, 'id'>

let confirming = false
const Ctx = createContext<ReturnType<typeof build> | null>(null)
export const useApp = () => useContext(Ctx)!

function build(s: State, set: (f: (s: State) => State) => void, ui: { toast: (m: string, t?: Toast['type']) => void; ask: (c: Confirm) => void; confirm: Confirm; toasts: Toast[]; drafts: Record<string, Draft>; setDraft: (k: string, d: Draft | null) => void; hydrate: (id: string) => Promise<void>; logoutRemote: () => Promise<void> }) {
  const push = (st: State, n: Omit<Notif, 'id' | 'at' | 'read'>): State => (st.prefs[n.cat] === false ? st : { ...st, notifs: [{ ...n, id: uid(), at: Date.now(), read: false }, ...st.notifs] })
  const sameCfg = (a: CartItem, b: Omit<CartItem, 'id' | 'qty'>) => a.pid === b.pid && a.size === b.size && a.sugar === b.sugar && a.ice === b.ice && a.toppings.join() === b.toppings.join() && a.addons.join() === b.addons.join() && (a.note || '') === (b.note || '')
  const A = {
    s, ...ui, totals: totalsOf(s),
    unread: s.notifs.filter((n) => !n.read).length,
    cartCount: s.cart.reduce((a, i) => a + i.qty, 0),
    isUser: s.auth === 'user',
    remote: !!supabase,
    async changePassword(cur: string, next: string) {
      const { error: bad } = await supabase!.auth.signInWithPassword({ email: s.profile.email, password: cur })
      if (bad) return 'Current password is incorrect.'
      const { error } = await supabase!.auth.updateUser({ password: next })
      return error ? error.message : null
    },
    async login(email: string, password: string) {
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) return /invalid login/i.test(error.message) ? 'Incorrect email or password. Please try again.' : error.message
        try { await ui.hydrate(data.user.id) } catch (e) { await supabase.auth.signOut(); return 'Could not load your data: ' + (e as Error).message }
        ui.toast('Welcome back, ' + String(data.user.user_metadata?.name || 'friend').split(' ')[0] + '!'); return null
      }
      const a = s.accounts.find((x) => x.email.toLowerCase() === email.toLowerCase())
      if (!a) return 'No account found for this email. Please sign up first.'
      if (a.password !== password) return 'Incorrect password. Please try again.'
      set((st) => ({ ...st, auth: 'user', profile: { ...st.profile, name: a.name, email: a.email, phone: a.phone } }))
      ui.toast('Welcome back, ' + a.name.split(' ')[0] + '!'); return null
    },
    async signup(name: string, email: string, phone: string, password: string) {
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name, phone } } })
        if (error) return /already registered/i.test(error.message) ? 'An account with this email already exists.' : error.message
        if (data.user?.identities?.length === 0) return 'An account with this email already exists.'
        if (!data.session || !data.user) return 'Account created. Please confirm your email, then log in.'
        try { await ui.hydrate(data.user.id) } catch (e) { return 'Account created, but your data could not be loaded: ' + (e as Error).message }
        ui.toast('Account created. Welcome to DAPUR VIMI!'); return null
      }
      if (s.accounts.some((x) => x.email.toLowerCase() === email.toLowerCase())) return 'An account with this email already exists.'
      set((st) => ({ ...st, auth: 'user', accounts: [...st.accounts, { email, password, name, phone }], profile: { name, email, phone, photo: '' }, recipient: { name, phone }, points: 100, lifetime: 100, orders: [], history: [{ id: uid(), type: 'earn', title: 'Welcome bonus', points: 100, at: Date.now(), status: 'Earned' }] }))
      ui.toast('Account created. Welcome to DAPUR VIMI!'); return null
    },
    guest() { set((st) => ({ ...st, auth: 'guest' })) },
    logout() { if (supabase) void ui.logoutRemote(); else set((st) => ({ ...st, auth: 'none' })); ui.toast('You have been logged out', 'info'); go('/onboarding') },
    addToCart(cfg: Omit<CartItem, 'id' | 'qty'>, qty = 1) {
      set((st) => {
        const ex = st.cart.find((i) => sameCfg(i, cfg))
        return { ...st, cart: ex ? st.cart.map((i) => (i === ex ? { ...i, qty: i.qty + qty } : i)) : [...st.cart, { ...cfg, id: uid(), qty }] }
      })
      ui.toast(prod(cfg.pid).name + ' added to cart')
    },
    quickAdd(pid: string) { A.addToCart({ pid, size: 'Regular', sugar: 50, ice: 'Normal Ice', toppings: [], addons: [] }) },
    qty(id: string, d: number) { set((st) => ({ ...st, cart: st.cart.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + d) } : i)) })) },
    remove(id: string) { set((st) => ({ ...st, cart: st.cart.filter((i) => i.id !== id) })); ui.toast('Item removed from cart', 'info') },
    updateItem(id: string, d: Draft) { set((st) => ({ ...st, cart: st.cart.map((i) => (i.id === id ? { ...d, id } : i)) })); ui.toast('Customization updated') },
    toggleFav(pid: string) {
      const has = s.favs.includes(pid)
      set((st) => ({ ...st, favs: has ? st.favs.filter((x) => x !== pid) : [...st.favs, pid] }))
      ui.toast(has ? 'Removed from favorites' : 'Added to favorites', has ? 'info' : 'ok')
    },
    set: (p: Partial<State>) => set((st) => ({ ...st, ...p })),
    addAddress(a: Omit<Address, 'id'>, id?: string) {
      set((st) => id ? { ...st, addresses: st.addresses.map((x) => (x.id === id ? { ...a, id } : x)) } : (() => { const n = uid(); return { ...st, addresses: [...st.addresses, { ...a, id: n }], addressId: n } })())
      ui.toast(id ? 'Address updated' : 'Address saved')
    },
    delAddress(id: string) { set((st) => { const l = st.addresses.filter((x) => x.id !== id); return { ...st, addresses: l, addressId: st.addressId === id ? l[0]?.id ?? null : st.addressId } }); ui.toast('Address deleted', 'info') },
    startPayment() {
      const d = new Date(); const p = (n: number) => String(n).padStart(2, '0')
      const orderId = `VM-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`
      set((st) => ({ ...st, payment: { orderId, startedAt: Date.now() } })); go('/payment')
    },
    buildOrder(status: Order['status'], paid: boolean): Order {
      const t = totalsOf(s); const orderId = s.payment!.orderId
      const items = s.cart.map((i) => ({ ...i, name: prod(i.pid).name, unit: unitPrice(i) }))
      const qty = items.reduce((a, i) => a + i.qty, 0)
      const w = s.wallet.find((x) => x.uid === s.voucherId)
      return { id: orderId, items, subtotal: t.subtotal, fee: t.fee, discount: t.discount, total: t.total, mode: s.mode, address: s.mode === 'delivery' ? t.addr : undefined, recipient: s.recipient, pickupDate: s.pickup.date, pickupTime: s.pickup.time, createdAt: Date.now(), statusAt: Date.now(), status, paid, voucher: w ? VOUCHERS.find((v) => v.id === w.vid)?.name : undefined, prep: 8 + Math.min(12, qty * 2) }
    },
    confirmPayment() {
      if (!s.payment || confirming) return
      confirming = true; setTimeout(() => { confirming = false }, 3000)
      const o = A.buildOrder('received', true); const pts = Math.floor(o.total / 1000)
      set((st) => {
        let n: State = { ...st, orders: [o, ...st.orders], cart: [], payment: null, latestOrderId: o.id, voucherId: null, points: st.points + pts, lifetime: st.lifetime + pts,
          wallet: st.wallet.map((w) => (w.uid === st.voucherId ? { ...w, status: 'Used' } : w)),
          history: [{ id: uid(), type: 'earn', title: 'Order ' + o.id, points: pts, at: Date.now(), status: 'Earned' }, ...st.history.map((h) => (h.wid && h.wid === st.voucherId ? { ...h, status: 'Used' } : h))] }
        n = push(n, { cat: 'order', title: 'Payment received', body: `Order ${o.id} is confirmed and waiting for the crew.`, link: '/orders?o=' + o.id })
        return push(n, { cat: 'reward', title: 'You earned loyalty points', body: `+${pts} points added from order ${o.id}.`, link: '/rewards' })
      })
      go('/confirmation/' + o.id)
    },
    cancelPayment() {
      const o = A.buildOrder('cancelled', false)
      set((st) => ({ ...st, payment: null, orders: [o, ...st.orders] })); ui.toast('Payment cancelled. Your cart is still saved.', 'info'); go('/cart')
    },
    advance(id: string) {
      set((st) => {
        const o = st.orders.find((x) => x.id === id); if (!o) return st
        const next = ({ received: 'preparing', preparing: 'ready', ready: 'completed' } as Record<string, Order['status']>)[o.status]; if (!next) return st
        const msg = ({ preparing: ['Your order is being prepared', `The crew started making order ${id}.`], ready: ['Your order is ready for pickup', `Order ${id} is ready. Show your pickup QR code at the counter.`], completed: ['Order completed', `Order ${id} was collected. Enjoy!`] } as Record<string, string[]>)[next]
        return push({ ...st, orders: st.orders.map((x) => (x.id === id ? { ...x, status: next, statusAt: Date.now() } : x)) }, { cat: 'order', title: msg[0], body: msg[1], link: '/orders?o=' + id })
      })
    },
    reorder(id: string) {
      const o = s.orders.find((x) => x.id === id)!
      set((st) => {
        let cart = st.cart
        o.items.forEach((it) => { const { name: _n, unit: _u, ...c } = it; const ex = cart.find((i) => sameCfg(i, c)); cart = ex ? cart.map((i) => (i === ex ? { ...i, qty: i.qty + c.qty } : i)) : [...cart, { ...c, id: uid() }] })
        return { ...st, cart }
      })
      ui.toast('Items from ' + id + ' added to cart'); go('/cart')
    },
    redeem(vid: string) {
      const v = VOUCHERS.find((x) => x.id === vid)!
      if (s.points < v.cost) { ui.toast(`Not enough points. You need ${v.cost - s.points} more for ${v.name}.`, 'err'); return }
      const w = uid()
      set((st) => push({ ...st, points: st.points - v.cost, wallet: [...st.wallet, { uid: w, vid, at: Date.now(), status: 'Active' }], history: [{ id: uid(), type: 'redeem', title: v.name, points: -v.cost, at: Date.now(), status: 'Active', wid: w }, ...st.history] }, { cat: 'reward', title: 'Voucher redeemed', body: `${v.name} is ready to use at checkout.`, link: '/rewards/history' }))
      ui.toast(`${v.name} redeemed! -${v.cost} points`)
    },
    readNotif(id: string) { set((st) => ({ ...st, notifs: st.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) })) },
    readAll() { set((st) => ({ ...st, notifs: st.notifs.map((n) => ({ ...n, read: true })) })); ui.toast('All notifications marked as read') },
    level: levelOf(s.lifetime),
  }
  return A
}

export function Provider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [confirm, ask] = useState<Confirm>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const sRef = useRef(s); sRef.current = s
  const userRef = useRef<string | null>(null)
  const lastRef = useRef<State>(s)
  const queue = useRef<Promise<void>>(Promise.resolve())
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const toast = (msg: string, type: Toast['type'] = 'ok') => {
    const id = uid(); setToasts((t) => [...t, { id, msg, type }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }
  // ---------- Supabase: muat data user, simpan perubahan ----------
  const hydrate = async (id: string) => {
    const d = await fetchAll(id)
    userRef.current = id
    const n: State = { ...sRef.current, ...d, auth: 'user' }
    lastRef.current = n; setS(n)
  }
  const reset = () => { userRef.current = null; setS((st) => ({ ...blank(st), cart: [] })) }
  const logoutRemote = async () => {
    const pending = queue.current; reset()
    await pending.catch(() => {}); await supabase!.auth.signOut()
  }
  useEffect(() => {
    const prev = lastRef.current; lastRef.current = s
    const id = userRef.current
    if (!supabase || !id || s.auth !== 'user' || prev === s) return
    queue.current = queue.current.then(() => syncDiff(id, prev, s)).catch((e) => { console.error('Supabase sync failed', e); toast('Could not save to the server. Check your connection.', 'err') })
  }, [s])
  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      if (data.session) { try { await hydrate(data.session.user.id) } catch (e) { console.error(e) } }
      else if (sRef.current.auth === 'user') reset()
    })
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && userRef.current) reset() })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [])
  const setDraft = (k: string, d: Draft | null) => setDrafts((p) => { const n = { ...p }; if (d) n[k] = d; else delete n[k]; return n })
  const A = build(s, setS, { toast, ask, confirm, toasts, drafts, setDraft, hydrate, logoutRemote })
  const aRef = useRef(A); aRef.current = A
  // automatic order progress
  useEffect(() => {
    const t = setInterval(() => {
      sRef.current.orders.forEach((o) => {
        const age = Date.now() - o.statusAt
        if ((o.status === 'received' && age > 10000) || (o.status === 'preparing' && age > 30000)) aRef.current.advance(o.id)
      })
    }, 3000)
    return () => clearInterval(t)
  }, [])
  return <Ctx.Provider value={A}>{children}</Ctx.Provider>
}
export { AREAS }
