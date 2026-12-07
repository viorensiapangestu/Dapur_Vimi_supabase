import { supabase } from './supabase'
import type { Address, Entry, Notif, Order, State } from './store'

type Row = Record<string, unknown>
const db = () => supabase!
const iso = (ms: number) => new Date(ms).toISOString()
const ms = (t: unknown) => Date.parse(String(t))
const must = <T extends { error: { message: string } | null }>(r: T): T => {
  if (r.error) throw new Error(r.error.message)
  return r
}

/** State kosong untuk mode database (tanpa akun/data contoh). */
export const blank = (base: State): State => ({
  ...base, auth: 'none', accounts: [], profile: { name: '', email: '', phone: '', photo: '' }, recipient: { name: '', phone: '' },
  favs: [], addresses: [], addressId: null, orders: [], latestOrderId: null, points: 0, lifetime: 0, wallet: [], history: [], notifs: [], voucherId: null, payment: null,
})

// ---------- baca dari database ----------
export async function fetchAll(uid: string): Promise<Partial<State>> {
  const q = (t: string) => db().from(t).select('*')
  const [pr, fv, ad, od, oi, wl, hs, nt] = await Promise.all([
    db().from('profiles').select('*').eq('id', uid).single(),
    q('favorites'), q('addresses'), q('orders').order('created_at', { ascending: false }), q('order_items'),
    q('wallet_vouchers').order('created_at'), q('points_history').order('created_at', { ascending: false }), q('notifications').order('created_at', { ascending: false }),
  ])
  for (const r of [pr, fv, ad, od, oi, wl, hs, nt]) must(r)
  const p = pr.data as Row
  const items = new Map<string, Order['items']>()
  for (const r of (oi.data as Row[])) {
    const list = items.get(r.order_id as string) ?? []
    list.push({ id: r.item_id as string, pid: r.product_id as string, size: r.size as 'Regular' | 'Large', sugar: r.sugar as number, ice: r.ice as string, toppings: r.toppings as string[], addons: r.addons as string[], note: (r.note as string | null) ?? undefined, qty: r.qty as number, name: r.name as string, unit: r.unit_price as number })
    items.set(r.order_id as string, list)
  }
  const profile = { name: p.name as string, email: p.email as string, phone: p.phone as string, photo: p.photo as string }
  return {
    profile, recipient: { name: profile.name, phone: profile.phone }, points: p.points as number, lifetime: p.lifetime as number, lang: p.lang as string, prefs: p.prefs as Record<string, boolean>,
    favs: (fv.data as Row[]).map((r) => r.product_id as string),
    addresses: (ad.data as Row[]).map((r): Address => ({ id: r.id as string, label: r.label as string, street: r.street as string, area: r.area as string, km: Number(r.km), lat: (r.lat as number | null) ?? undefined, lng: (r.lng as number | null) ?? undefined })),
    orders: (od.data as Row[]).map((r): Order => ({
      id: r.id as string, items: items.get(r.id as string) ?? [], subtotal: r.subtotal as number, fee: r.fee as number, discount: r.discount as number, total: r.total as number,
      mode: r.mode as Order['mode'], address: (r.address as Address | null) ?? undefined, recipient: { name: r.recipient_name as string, phone: r.recipient_phone as string },
      pickupDate: r.pickup_date as string, pickupTime: r.pickup_time as string, createdAt: ms(r.created_at), statusAt: ms(r.status_at), status: r.status as Order['status'],
      paid: r.paid as boolean, voucher: (r.voucher as string | null) ?? undefined, prep: r.prep as number,
    })),
    wallet: (wl.data as Row[]).map((r) => ({ uid: r.id as string, vid: r.voucher_id as string, at: ms(r.created_at), status: r.status as 'Active' | 'Used' })),
    history: (hs.data as Row[]).map((r): Entry => ({ id: r.id as string, type: r.type as Entry['type'], title: r.title as string, points: r.points as number, at: ms(r.created_at), status: r.status as string, wid: (r.wallet_id as string | null) ?? undefined })),
    notifs: (nt.data as Row[]).map((r): Notif => ({ id: r.id as string, cat: r.cat as Notif['cat'], title: r.title as string, body: r.body as string, at: ms(r.created_at), read: r.read as boolean, link: (r.link as string | null) ?? undefined })),
  }
}

// ---------- tulis ke database (hanya bagian yang berubah) ----------
async function syncList<T>(table: string, uid: string, prev: T[], next: T[], key: (x: T) => string, row: (x: T) => Row) {
  const old = new Map(prev.map((x) => [key(x), x]))
  const live = new Set(next.map(key))
  const up = next.filter((x) => old.get(key(x)) !== x)
  const del = prev.filter((x) => !live.has(key(x))).map(key)
  if (up.length) must(await db().from(table).upsert(up.map((x) => ({ user_id: uid, ...row(x) })), { onConflict: 'user_id,id' }))
  if (del.length) must(await db().from(table).delete().eq('user_id', uid).in('id', del))
}

export async function syncDiff(uid: string, p: State, n: State) {
  const patch: Row = {}
  if (p.profile.name !== n.profile.name) patch.name = n.profile.name
  if (p.profile.phone !== n.profile.phone) patch.phone = n.profile.phone
  if (p.profile.photo !== n.profile.photo) patch.photo = n.profile.photo
  if (p.points !== n.points) patch.points = n.points
  if (p.lifetime !== n.lifetime) patch.lifetime = n.lifetime
  if (p.lang !== n.lang) patch.lang = n.lang
  if (p.prefs !== n.prefs) patch.prefs = n.prefs
  if (Object.keys(patch).length) must(await db().from('profiles').update(patch).eq('id', uid))

  const add = n.favs.filter((x) => !p.favs.includes(x)), del = p.favs.filter((x) => !n.favs.includes(x))
  if (add.length) must(await db().from('favorites').upsert(add.map((product_id) => ({ user_id: uid, product_id })), { onConflict: 'user_id,product_id' }))
  if (del.length) must(await db().from('favorites').delete().eq('user_id', uid).in('product_id', del))

  await syncList<Address>('addresses', uid, p.addresses, n.addresses, (a) => a.id, (a) => ({ id: a.id, label: a.label, street: a.street, area: a.area, km: a.km, lat: a.lat ?? null, lng: a.lng ?? null }))

  await syncList<Order>('orders', uid, p.orders, n.orders, (o) => o.id, (o) => ({
    id: o.id, mode: o.mode, subtotal: o.subtotal, fee: o.fee, discount: o.discount, total: o.total, recipient_name: o.recipient.name, recipient_phone: o.recipient.phone,
    pickup_date: o.pickupDate, pickup_time: o.pickupTime, address: o.address ?? null, voucher: o.voucher ?? null, prep: o.prep, status: o.status, paid: o.paid, status_at: iso(o.statusAt), created_at: iso(o.createdAt),
  }))
  const seen = new Set(p.orders.map((o) => o.id))
  const rows = n.orders.filter((o) => !seen.has(o.id)).flatMap((o) => o.items.map((i) => ({
    user_id: uid, order_id: o.id, item_id: i.id, product_id: i.pid, name: i.name, size: i.size, sugar: i.sugar, ice: i.ice, toppings: i.toppings, addons: i.addons, note: i.note ?? null, qty: i.qty, unit_price: i.unit,
  })))
  if (rows.length) must(await db().from('order_items').upsert(rows, { onConflict: 'user_id,order_id,item_id' }))

  await syncList('wallet_vouchers', uid, p.wallet, n.wallet, (w) => w.uid, (w) => ({ id: w.uid, voucher_id: w.vid, status: w.status, created_at: iso(w.at) }))
  await syncList<Entry>('points_history', uid, p.history, n.history, (h) => h.id, (h) => ({ id: h.id, type: h.type, title: h.title, points: h.points, status: h.status, wallet_id: h.wid ?? null, created_at: iso(h.at) }))
  await syncList<Notif>('notifications', uid, p.notifs, n.notifs, (x) => x.id, (x) => ({ id: x.id, cat: x.cat, title: x.title, body: x.body, link: x.link ?? null, read: x.read, created_at: iso(x.at) }))
}
