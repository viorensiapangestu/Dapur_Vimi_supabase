import { useEffect, useState } from 'react'
import { deliveryFee, lineText, lineTotal, prod, rp, TOPPINGS, VOUCHERS, type CartItem } from '../data'
import { Address, go, uid, useApp } from '../store'
import { distKm, MapPicker, STORE, type LatLng } from '../MapPicker'
import { Btn, Card, Cup, Empty, Field, fmtDate, Icon, inputCls, Modal, Page, Qty, StatusBadge, Title, useNow } from '../ui'

const Steps = ({ at }: { at: number }) => (
  <div className="col-span-full flex items-center justify-between gap-1 text-xs md:text-sm font-display font-semibold">
    {['Cart', 'Pickup Time', 'QRIS Payment', 'Confirmation'].map((s, i) => (
      <div key={s} className="flex items-center gap-2 flex-1 last:flex-none"><span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${i < at ? 'bg-olive text-white' : i === at ? 'bg-tang text-white' : 'bg-cocoa/15'}`}>{i < at ? <Icon n="check" className="w-4 h-4" /> : i + 1}</span><span className={`hidden sm:inline ${i === at ? '' : 'opacity-60'}`}>{s}</span>{i < 3 && <span className="flex-1 h-0.5 bg-cocoa/15" />}</div>
    ))}
  </div>
)
export const Summary = ({ o }: { o: { subtotal: number; fee: number; discount: number; total: number } }) => (
  <div className="flex flex-col gap-2 text-sm">
    <div className="flex justify-between"><span>Subtotal</span><span>{rp(o.subtotal)}</span></div>
    {o.fee > 0 && <div className="flex justify-between"><span>Delivery fee</span><span>{rp(o.fee)}</span></div>}
    {o.discount > 0 && <div className="flex justify-between text-olive font-semibold"><span>Voucher discount</span><span>-{rp(o.discount)}</span></div>}
    <div className="flex justify-between items-baseline border-t border-cocoa/10 pt-3 mt-1"><span className="font-bold text-base">Total</span><span className="font-display text-2xl font-extrabold text-tang">{rp(o.total)}</span></div>
  </div>
)
export const Custom = ({ i }: { i: Pick<CartItem, 'pid' | 'size' | 'sugar' | 'ice' | 'toppings' | 'addons' | 'note'> }) =>
  prod(i.pid).kind !== 'drink' ? (i.note ? <p className="text-xs text-cocoa/70">Note: {i.note}</p> : null) : (
    <p className="text-xs text-cocoa/70 leading-relaxed">{i.size} | {i.sugar}% sugar | {i.ice}{i.toppings.length ? ' | Toppings: ' + i.toppings.join(', ') : ''}{i.addons.length ? ' | Add-ons: ' + i.addons.join(', ') : ''}</p>
  )

export function Cart() {
  const A = useApp(); const { cart } = A.s; const t = A.totals
  if (!cart.length) return <Page><Title title="Your Cart" /><Empty icon="cart" title="Your cart is empty" body="Pick something yummy from the menu and it will show up here." cta="Browse Menu" to="/menu" /></Page>
  return (
    <Page>
      <Title title="Cart Review" sub={`${A.cartCount} item${A.cartCount > 1 ? 's' : ''}`} />
      <Steps at={0} />
      <div className="col-span-full lg:col-span-8 flex flex-col gap-4">
        {cart.map((i) => {
          const p = prod(i.pid)
          return (
            <Card key={i.id} className="p-4 flex gap-4">
              <button onClick={() => go('/product/' + p.id)} className="shrink-0 bg-cream rounded-2xl"><Cup p={p} className="w-20 h-20 md:w-28 md:h-28" /></button>
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex justify-between gap-2"><h3 className="font-bold text-lg leading-tight">{p.name}</h3><button aria-label={'Remove ' + p.name} onClick={() => A.remove(i.id)} className="text-cocoa/50 hover:text-[#c0392b] shrink-0"><Icon n="trash" /></button></div>
                <Custom i={i} />
                {p.kind === 'drink' && <button onClick={() => go(`/customize/${p.id}?edit=${i.id}`)} className="self-start text-tang text-sm font-semibold flex items-center gap-1 hover:underline"><Icon n="edit" className="w-4 h-4" />Edit customization</button>}
                <div className="flex items-center justify-between mt-auto pt-2"><Qty v={i.qty} onChange={(d) => A.qty(i.id, d)} /><span className="font-display font-bold text-lg">{lineText(i)}</span></div>
              </div>
            </Card>
          )
        })}
      </div>
      <div className="col-span-full lg:col-span-4"><Card className="p-6 flex flex-col gap-4 lg:sticky lg:top-24"><h2 className="text-xl font-bold">Order Total</h2><Summary o={{ ...t, fee: 0, total: t.subtotal }} /><p className="text-xs text-cocoa/60">Delivery fee and vouchers are applied at the next step.</p><Btn full onClick={() => go('/checkout')}>Checkout</Btn><Btn v="ghost" full onClick={() => go('/menu')}>Add more items</Btn></Card></div>
    </Page>
  )
}

const AddrForm = ({ init, onSave, onClose }: { init?: Address; onSave: (a: Omit<Address, 'id'>) => void; onClose: () => void }) => {
  const A = useApp()
  const [f, setF] = useState({ label: init?.label || '', street: init?.street || '' })
  const [pos, setPos] = useState<LatLng | null>(init?.lat != null ? { lat: init.lat, lng: init.lng! } : null)
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(''); const [er, setEr] = useState<Record<string, string>>({})
  const km = pos ? distKm(STORE, pos) : null
  const reverse = async (p: LatLng) => {
    setPos(p); setBusy('Finding address...')
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${p.lat}&lon=${p.lng}`); const j = await r.json()
      if (j.display_name) setF((x) => ({ ...x, street: j.display_name }))
    } catch { A.toast('Could not look up the address. Please type it manually.', 'err') }
    setBusy('')
  }
  const search = async () => {
    if (!q.trim()) return
    setBusy('Searching...')
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`); const j = await r.json()
      if (j[0]) { const p = { lat: +j[0].lat, lng: +j[0].lon }; setPos(p); setF((x) => ({ ...x, street: j[0].display_name })) } else A.toast('Place not found. Try another name or tap the map.', 'err')
    } catch { A.toast('Search is unavailable right now. Tap the map instead.', 'err') }
    setBusy('')
  }
  const locate = () => {
    if (!navigator.geolocation) { A.toast('Location is not supported on this device', 'err'); return }
    setBusy('Locating you...')
    navigator.geolocation.getCurrentPosition((g) => { setBusy(''); reverse({ lat: g.coords.latitude, lng: g.coords.longitude }) }, () => { setBusy(''); A.toast('Location permission denied. Search or tap the map instead.', 'err') }, { timeout: 8000 })
  }
  return (
    <Modal title={init ? 'Edit Address' : 'Add New Address'} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="Search a place or address" aria-label="Search place" className={inputCls() + ' flex-1 min-w-0'} />
          <Btn sm className="!h-12" onClick={search}><Icon n="search" className="w-4 h-4" /></Btn>
        </div>
        <MapPicker value={pos} onChange={reverse} />
        <div className="flex items-center justify-between gap-2 text-sm"><button type="button" onClick={locate} className="text-tang font-semibold flex items-center gap-1 hover:underline"><Icon n="pin" className="w-4 h-4" />Use my current location</button><span className="text-cocoa/70" aria-live="polite">{busy || (pos ? 'Pin placed. Drag to adjust.' : 'Tap the map to drop a pin')}</span></div>
        {er.pos && <p className="text-sm text-[#c0392b]" role="alert">{er.pos}</p>}
        <Field label="Label (e.g. Dorm, Office)" error={er.label}><input className={inputCls(er.label)} value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field>
        <Field label="Full address / delivery notes" error={er.street}><textarea className={'w-full rounded-2xl bg-white p-3 min-h-20 border-2 ' + (er.street ? 'border-[#c0392b]' : 'border-transparent')} value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} placeholder="Building, room, landmark..." /></Field>
        <p className="text-sm bg-white rounded-2xl p-3">{km !== null ? <>Distance from DAPUR VIMI: <b>{km} km</b>. Delivery fee: <b>{rp(deliveryFee(km))}</b></> : 'Drop a pin to see the delivery fee.'}</p>
        <Btn onClick={() => { const x: Record<string, string> = {}; if (!pos) x.pos = 'Please choose your location on the map.'; if (!f.label.trim()) x.label = 'Give this address a label.'; if (f.street.trim().length < 5) x.street = 'Please enter the address details.'; setEr(x); if (!Object.keys(x).length) { onSave({ label: f.label, street: f.street, area: '', km: km!, lat: pos!.lat, lng: pos!.lng }); onClose() } }}>Save Address</Btn>
      </div>
    </Modal>
  )
}

export function Checkout() {
  const A = useApp(); const s = A.s; const t = A.totals; const [form, setForm] = useState<null | { a?: Address }>(null); const [er, setEr] = useState<Record<string, string>>({})
  const dates = [0, 1, 2].map((n) => new Date(Date.now() + n * 86400000))
  const dKeys = dates.map((d) => d.toDateString()); const date = dKeys.includes(s.pickup.date) ? s.pickup.date : dKeys[0]
  const slots: string[] = []; for (let m = 10 * 60; m <= 20 * 60 + 30; m += 30) slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes() + 15
  const past = (sl: string) => date === dKeys[0] && +sl.slice(0, 2) * 60 + +sl.slice(3) < nowMin
  const prep = 8 + Math.min(12, A.cartCount * 2)
  const active = s.wallet.filter((w) => w.status === 'Active')
  if (!s.cart.length) return <Page><Title title="Pickup Time" /><Empty icon="cart" title="Nothing to check out" body="Your cart is empty." cta="Browse Menu" to="/menu" /></Page>
  const next = () => {
    const x: Record<string, string> = {}
    if (s.mode === 'pickup') { if (!s.pickup.time || past(s.pickup.time)) x.time = 'Please choose an available pickup time.' }
    else {
      if (!t.addr) x.addr = 'Select or add a delivery address.'
      if (!s.recipient.name.trim()) x.name = 'Recipient name is required.'
      if (!/^\+?[0-9\s-]{8,15}$/.test(s.recipient.phone)) x.phone = 'Enter a valid phone number.'
    }
    setEr(x); if (Object.keys(x).length) { A.toast('Please complete the highlighted details', 'err'); return }
    A.set({ pickup: { date, time: s.pickup.time } }); A.startPayment()
  }
  return (
    <Page>
      <Title title="Pickup Time" sub="Choose how you'd like to get your order" back="/cart" />
      <Steps at={1} />
      <div className="col-span-full lg:col-span-8 flex flex-col gap-5">
        <Card className="p-2 grid grid-cols-2 gap-2">
          {(['pickup', 'delivery'] as const).map((m) => <button key={m} aria-pressed={s.mode === m} onClick={() => A.set({ mode: m })} className={`h-14 rounded-3xl font-display font-semibold flex items-center justify-center gap-2 transition ${s.mode === m ? 'bg-tang text-white' : 'hover:bg-cream'}`}><Icon n={m === 'pickup' ? 'bag' : 'truck'} />{m === 'pickup' ? 'Self Pickup' : 'Delivery'}</button>)}
        </Card>
        {s.mode === 'pickup' ? (
          <Card className="p-5 md:p-6 flex flex-col gap-5">
            <div><h2 className="text-lg font-bold mb-2">Pickup date</h2><div className="flex gap-2 flex-wrap">{dates.map((d, i) => <button key={i} aria-pressed={date === dKeys[i]} onClick={() => A.set({ pickup: { date: dKeys[i], time: '' } })} className={`px-4 h-14 rounded-2xl font-semibold text-sm ${date === dKeys[i] ? 'bg-tang text-white' : 'bg-cream'}`}>{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : ''} {d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</button>)}</div></div>
            <div><h2 className="text-lg font-bold mb-2">Available pickup time</h2><div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">{slots.map((sl) => { const d = past(sl); return <button key={sl} disabled={d} aria-pressed={s.pickup.time === sl} onClick={() => A.set({ pickup: { date, time: sl } })} className={`h-11 rounded-xl font-semibold text-sm ${s.pickup.time === sl ? 'bg-tang text-white' : 'bg-cream hover:bg-tang/20'} disabled:opacity-30 disabled:line-through`}>{sl}</button> })}</div>{er.time && <p className="text-sm text-[#c0392b] mt-2" role="alert">{er.time}</p>}</div>
            <div className="rounded-2xl bg-olive/15 p-4 text-sm flex gap-3"><Icon n="clock" className="shrink-0" /><div><b>Estimated preparation: about {prep} minutes.</b><br />Pickup at President University Canteen. Show your Pickup QR Code to the crew at the counter. Open daily 10:00 - 21:00.</div></div>
          </Card>
        ) : (
          <Card className="p-5 md:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Delivery address</h2><Btn sm v="secondary" onClick={() => setForm({})}><Icon n="plus" className="w-4 h-4" />Add new</Btn></div>
            {s.addresses.length === 0 && <p className="text-cocoa/70 text-sm">No saved addresses yet. Add one to continue.</p>}
            <div className="flex flex-col gap-3">{s.addresses.map((a) => (
              <div key={a.id} className={`rounded-2xl p-4 flex items-start gap-3 border-2 ${s.addressId === a.id ? 'border-tang bg-tang/5' : 'border-transparent bg-cream'}`}>
                <button role="radio" aria-checked={s.addressId === a.id} aria-label={'Select ' + a.label} onClick={() => A.set({ addressId: a.id })} className={`mt-1 w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${s.addressId === a.id ? 'border-tang' : 'border-cocoa/40'}`}>{s.addressId === a.id && <span className="w-2.5 h-2.5 rounded-full bg-tang" />}</button>
                <div className="flex-1 min-w-0"><p className="font-bold">{a.label} <span className="text-xs font-normal text-cocoa/60">{a.km} km away</span></p><p className="text-sm">{a.street}</p><p className="text-xs text-olive font-semibold mt-1">Fee {rp(deliveryFee(a.km))}{a.lat != null && <> - <a className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}`}>View on map</a></>}</p></div>
                <button aria-label="Edit address" onClick={() => setForm({ a })} className="p-1 hover:text-tang"><Icon n="edit" className="w-5 h-5" /></button>
                <button aria-label="Delete address" onClick={() => A.ask({ title: 'Delete address?', body: `Remove "${a.label}" from your saved addresses?`, yes: 'Delete', onYes: () => A.delAddress(a.id) })} className="p-1 hover:text-[#c0392b]"><Icon n="trash" className="w-5 h-5" /></button>
              </div>))}</div>
            {er.addr && <p className="text-sm text-[#c0392b]" role="alert">{er.addr}</p>}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Recipient name" error={er.name}><input className={inputCls(er.name)} value={s.recipient.name} onChange={(e) => A.set({ recipient: { ...s.recipient, name: e.target.value } })} /></Field>
              <Field label="Recipient phone" error={er.phone}><input className={inputCls(er.phone)} value={s.recipient.phone} onChange={(e) => A.set({ recipient: { ...s.recipient, phone: e.target.value } })} /></Field>
            </div>
            <p className="text-sm bg-olive/15 rounded-2xl p-4">Delivery fee = Rp5.000 base + Rp2.000 per km beyond 2 km. {t.addr ? <>Your fee: <b>{rp(t.fee)}</b>.</> : 'Select an address to see your fee.'}</p>
          </Card>
        )}
        {active.length > 0 && <Card className="p-5"><h2 className="text-lg font-bold mb-3">Apply voucher</h2><div className="flex flex-wrap gap-2">
          <button aria-pressed={!s.voucherId} onClick={() => A.set({ voucherId: null })} className={`px-4 h-11 rounded-2xl text-sm font-semibold ${!s.voucherId ? 'bg-tang text-white' : 'bg-cream'}`}>None</button>
          {active.map((w) => <button key={w.uid} aria-pressed={s.voucherId === w.uid} onClick={() => A.set({ voucherId: w.uid })} className={`px-4 h-11 rounded-2xl text-sm font-semibold flex items-center gap-2 ${s.voucherId === w.uid ? 'bg-tang text-white' : 'bg-cream'}`}><Icon n="gift" className="w-4 h-4" />{VOUCHERS.find((v) => v.id === w.vid)!.name}</button>)}
        </div></Card>}
        <Card className="p-5"><h2 className="text-lg font-bold mb-3">Payment method</h2><div className="rounded-2xl border-2 border-tang bg-tang/5 p-4 flex items-center gap-3"><span className="w-10 h-10 rounded-full bg-tang text-white flex items-center justify-center"><Icon n="qr" /></span><div className="flex-1"><p className="font-bold">QRIS</p><p className="text-xs text-cocoa/70">Scan with any banking or e-wallet app.</p></div><Icon n="check" className="text-tang" /></div></Card>
      </div>
      <div className="col-span-full lg:col-span-4"><Card className="p-6 flex flex-col gap-4 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">Order Summary</h2>
        <ul className="flex flex-col gap-2 text-sm">{s.cart.map((i) => <li key={i.id} className="flex justify-between gap-2"><span>{i.qty}x {prod(i.pid).name}</span><span>{lineText(i)}</span></li>)}</ul>
        <div className="border-t border-cocoa/10 pt-3"><Summary o={t} /></div>
        <p className="text-xs text-cocoa/60">{s.mode === 'pickup' ? `Pickup: ${s.pickup.time ? s.pickup.time + ', ' + (date === dKeys[0] ? 'today' : date) : 'choose a time'}` : t.addr ? `Deliver to ${t.addr.label} (${t.addr.km} km)` : 'Choose an address'}</p>
        <Btn full onClick={next}>Continue to QRIS Payment</Btn>
      </Card></div>
      {form && <AddrForm init={form.a} onClose={() => setForm(null)} onSave={(a) => A.addAddress(a, form.a?.id)} />}
    </Page>
  )
}

export function Payment() {
  const A = useApp(); const pay = A.s.payment; const now = useNow(); const [busy, setBusy] = useState(false)
  useEffect(() => { if (!pay) go(A.s.cart.length ? '/checkout' : '/cart') }, [pay])
  if (!pay) return null
  const left = Math.max(0, 300 - Math.floor((now - pay.startedAt) / 1000)); const exp = left === 0; const t = A.totals
  return (
    <Page>
      <Title title="QRIS Payment" back="/checkout" />
      <Steps at={2} />
      <div className="col-span-full lg:col-span-6 lg:col-start-2"><Card className="p-6 md:p-8 flex flex-col items-center gap-5 text-center">
        <span className="bg-blush/40 text-cocoa text-xs font-bold px-3 py-1 rounded-full">SCAN WITH QRIS</span>
        <div className={exp ? 'opacity-30' : ''}><div className="mb-4"><FakeQRWrap id={pay.orderId} /></div></div>
        <div><p className="text-sm text-cocoa/70">Order ID</p><p className="font-display font-bold text-xl">{pay.orderId}</p></div>
        <div><p className="text-sm text-cocoa/70">Total amount</p><p className="font-display font-extrabold text-4xl text-tang">{rp(t.total)}</p></div>
        <div className={`rounded-full px-5 py-2 font-display font-bold flex items-center gap-2 ${exp ? 'bg-blush/40' : left < 60 ? 'bg-tang/20 text-tang' : 'bg-olive/20 text-olive'}`}><Icon n="clock" className="w-5 h-5" />{exp ? 'Payment expired' : `Pay within ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</div>
        {exp ? <Btn full onClick={() => A.set({ payment: { ...pay, startedAt: Date.now() } })}><Icon n="refresh" className="w-5 h-5" />Generate new QR</Btn>
          : <Btn full loading={busy} onClick={() => { setBusy(true); setTimeout(() => A.confirmPayment(), 1400) }}>Confirm Payment</Btn>}
        <Btn full v="danger" disabled={busy} onClick={() => A.ask({ title: 'Cancel payment?', body: 'This order will be marked as cancelled. Your cart items stay saved.', yes: 'Cancel payment', onYes: A.cancelPayment })}>Cancel Payment</Btn>
      </Card></div>
      <div className="col-span-full lg:col-span-4"><Card className="p-6 flex flex-col gap-3"><h2 className="text-xl font-bold">How to pay</h2>
        <ol className="list-decimal pl-5 text-sm flex flex-col gap-2"><li>Open any QRIS-enabled banking or e-wallet app.</li><li>Scan the QR code shown on this page.</li><li>Check the amount and merchant: DAPUR VIMI.</li><li>Approve the payment, then tap "Confirm Payment".</li></ol>
        </Card></div>
    </Page>
  )
}
import { FakeQR } from '../ui'
const FakeQRWrap = ({ id }: { id: string }) => <FakeQR seed={id} size="w-60 h-60 mx-auto" />

export function Confirmation({ id }: { id: string }) {
  const A = useApp(); const o = A.s.orders.find((x) => x.id === id)
  if (!o) return <Page><Empty icon="receipt" title="Order not found" body="We couldn't find this order." cta="Go Home" to="/home" /></Page>
  return (
    <Page>
      <Steps at={4} />
      <div className="col-span-full lg:col-span-8 lg:col-start-3"><Card className="p-6 md:p-10 flex flex-col items-center text-center gap-4">
        <div className="relative"><Cup p={prod(o.items[0].pid)} className="w-32 h-32 anim-float" /><span className="absolute -right-1 bottom-2 w-12 h-12 rounded-full bg-olive text-white flex items-center justify-center anim-pop"><Icon n="check" className="w-7 h-7" /></span></div>
        <h1 className="text-3xl md:text-4xl font-extrabold">Order confirmed!</h1><p className="text-cocoa/70">Thank you, {o.recipient.name.split(' ')[0]}. Your drinks are on the way to being made.</p>
        <div className="grid sm:grid-cols-2 gap-3 w-full text-left">
          <div className="bg-cream rounded-2xl p-4"><p className="text-xs text-cocoa/70">Order number</p><p className="font-display font-bold">{o.id}</p></div>
          <div className="bg-cream rounded-2xl p-4"><p className="text-xs text-cocoa/70">Payment</p><p className="font-display font-bold text-olive">QRIS - Paid</p></div>
          <div className="bg-cream rounded-2xl p-4"><p className="text-xs text-cocoa/70">Order date & time</p><p className="font-display font-bold">{fmtDate(o.createdAt)}</p></div>
          <div className="bg-cream rounded-2xl p-4"><p className="text-xs text-cocoa/70">Order status</p><p className="mt-1"><StatusBadge s={o.status} /></p></div>
          <div className="bg-cream rounded-2xl p-4"><p className="text-xs text-cocoa/70">Estimated preparation</p><p className="font-display font-bold">~{o.prep} minutes</p></div>
        </div>
        <div className="w-full text-left bg-cream rounded-2xl p-4 flex flex-col gap-2">{o.items.map((i) => <div key={i.id} className="flex justify-between gap-3 text-sm"><div><b>{i.qty}x {i.name}</b><Custom i={i} /></div><span>{lineText(i)}</span></div>)}<div className="border-t border-cocoa/10 pt-3"><Summary o={o} /></div>
          <p className="text-xs text-cocoa/70">{o.mode === 'pickup' ? `Pickup ${o.pickupTime} at the stall` : `Delivery to ${o.address?.street}`}</p></div>
        <div className="flex flex-col sm:flex-row gap-3 w-full"><Btn full onClick={() => go('/orders?o=' + o.id)}>Track Order</Btn><Btn full v="secondary" onClick={() => go('/orders/view/' + o.id)}>View Order Details</Btn><Btn full v="secondary" onClick={() => go('/home')}>Back to Home</Btn></div>
      </Card></div>
    </Page>
  )
}
export { uid, StatusBadge, TOPPINGS }
