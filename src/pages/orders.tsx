import { useState } from 'react'
import { lineText, prod, rp } from '../data'
import { go, useApp, type Order } from '../store'
import { Btn, Card, Chip, Cup, Empty, FakeQR, fmtDate, Icon, Page, StatusBadge, Title } from '../ui'
import { Custom, Summary } from './checkout'

const STEPS = [['received', 'Order Received'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['completed', 'Completed']] as const
const idx = (s: Order['status']) => STEPS.findIndex((x) => x[0] === s)
const when = (o: Order) => (o.mode === 'pickup' ? `${o.pickupTime || 'ASAP'}, ${o.pickupDate === new Date().toDateString() ? 'today' : o.pickupDate}` : 'Delivery')

export function OrderStatus({ id }: { id: string | null }) {
  const A = useApp(); const L = A.s.orders
  const o = L.find((x) => x.id === id) || L.find((x) => x.id === A.s.latestOrderId) || L.find((x) => ['received', 'preparing', 'ready'].includes(x.status)) || L[0]
  if (!o) return <Page><Title title="Order Status" /><Empty icon="receipt" title="No orders yet" body="Place your first order and you'll be able to track it here." cta="Order Now" to="/menu" /></Page>
  const cur = idx(o.status); const cancelled = o.status === 'cancelled'
  const notes = A.s.notifs.filter((n) => n.cat === 'order' && n.link?.includes(o.id)).slice(0, 3)
  const text = { received: 'We got your order and the crew will start soon.', preparing: 'Your order is being freshly prepared.', ready: 'Your order is ready! Show your QR code at the counter.', completed: 'Collected. We hope you enjoyed it!', cancelled: 'This order was cancelled.' }[o.status]
  return (
    <Page>
      <Title title="Order Status" sub={o.id} action={<Btn sm v="secondary" onClick={() => go('/orders/history')}><Icon n="receipt" className="w-4 h-4" />History</Btn>} />
      <div className="col-span-full lg:col-span-8 flex flex-col gap-5">
        <Card className="p-6 md:p-8 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-3"><div><p className="text-sm text-cocoa/70">Current status</p><h2 className="text-2xl md:text-3xl font-extrabold">{cancelled ? 'Cancelled' : o.status === 'ready' ? 'Ready for Pickup' : STEPS[cur][1]}</h2><p className="text-cocoa/80 mt-1">{text}</p></div><StatusBadge s={o.status} /></div>
          {!cancelled && <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
            {STEPS.map(([k, label], i) => { const done = i < cur || o.status === 'completed'; const now = i === cur && o.status !== 'completed'; return (
              <li key={k} className="flex flex-col items-center text-center gap-2 relative">
                {i > 0 && <span className={`absolute top-5 right-1/2 w-full h-1 rounded ${done || now ? (done ? 'bg-olive' : 'bg-tang') : 'bg-cocoa/10'}`} />}
                <span className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-white ${done ? 'bg-olive' : now ? 'bg-tang ring-4 ring-tang/25' : 'bg-cocoa/15 text-cocoa/50'}`}>{done ? <Icon n="check" className="w-5 h-5" /> : i + 1}</span>
                <span className={`text-xs md:text-sm font-display font-semibold ${!done && !now ? 'opacity-50' : ''}`}>{label}</span></li>) })}
          </ol>}
          {!cancelled && <div className="rounded-2xl bg-olive/15 p-4 text-sm flex gap-3"><Icon n="info" className="shrink-0" /><div><b>Pickup instructions:</b> {o.mode === 'pickup' ? 'Come to President University Canteen. Show your Pickup QR Code at the counter and mention your order ID.' : 'Our rider will contact ' + o.recipient.phone + ' on arrival.'} Estimated preparation: ~{o.prep} minutes.</div></div>}
          <div className="flex flex-col sm:flex-row gap-3">
            <Btn full disabled={cancelled} onClick={() => go('/orders/qr/' + o.id)}><Icon n="qr" className="w-5 h-5" />View Pickup QR Code</Btn>
            <Btn full v="secondary" onClick={() => go('/orders/history')}>View Order History</Btn>
          </div>
          {o.status === 'ready' && o.mode === 'pickup' && <div className="flex flex-col items-center gap-4 rounded-2xl bg-cream p-5 pb-8"><p className="font-display font-bold text-olive">Ready for pickup! Show this code at the counter</p><FakeQR seed={o.id} size="w-44 h-44" /></div>}
          {o.status === 'ready' && <button onClick={() => A.advance(o.id)} className="text-sm font-semibold text-tang hover:underline self-start">I have collected my order</button>}
        </Card>
        <Card className="p-6"><h3 className="text-lg font-bold mb-3">Order notifications</h3>{notes.length ? <ul className="flex flex-col gap-2">{notes.map((n) => <li key={n.id} className="flex gap-3 text-sm bg-cream rounded-2xl p-3"><Icon n="bell" className="w-5 h-5 text-tang shrink-0" /><div><b>{n.title}</b><br />{n.body}</div></li>)}</ul> : <p className="text-sm text-cocoa/70">Updates for this order will appear here.</p>}<button onClick={() => go('/notifications')} className="text-tang font-semibold text-sm mt-3 hover:underline">Open all notifications</button></Card>
      </div>
      <div className="col-span-full lg:col-span-4"><OrderBox o={o} /></div>
    </Page>
  )
}

const OrderBox = ({ o }: { o: Order }) => (
  <Card className="p-6 flex flex-col gap-3">
    <h3 className="text-lg font-bold">Order details</h3>
    <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-1"><dt className="text-cocoa/70">Order ID</dt><dd className="font-semibold text-right">{o.id}</dd><dt className="text-cocoa/70">Placed</dt><dd className="text-right">{fmtDate(o.createdAt)}</dd><dt className="text-cocoa/70">Customer</dt><dd className="text-right">{o.recipient.name}</dd><dt className="text-cocoa/70">{o.mode === 'pickup' ? 'Pickup' : 'Delivery'}</dt><dd className="text-right">{when(o)}</dd></dl>
    <ul className="flex flex-col gap-3 border-y border-cocoa/10 py-3">{o.items.map((i) => <li key={i.id} className="flex gap-3"><Cup p={prod(i.pid)} className="w-12 h-12 shrink-0" /><div className="flex-1 text-sm"><b>{i.qty}x {i.name}</b><Custom i={i} /></div><span className="text-sm">{lineText(i)}</span></li>)}</ul>
    <Summary o={o} />
  </Card>
)

export function PickupQR({ id }: { id: string }) {
  const A = useApp(); const o = A.s.orders.find((x) => x.id === id)
  if (!o) return <Page><Empty icon="qr" title="Order not found" body="No order matches this QR code." cta="Order Status" to="/orders" /></Page>
  const ready = o.status === 'ready'
  return (
    <Page>
      <Title title="Pickup QR Code" back={'/orders?o=' + o.id} />
      <div className="col-span-full lg:col-span-6 lg:col-start-4"><Card className="p-6 md:p-10 flex flex-col items-center gap-6 text-center">
        <div className={`px-5 py-2 rounded-full font-display font-bold flex items-center gap-2 ${ready ? 'bg-olive text-white' : o.status === 'completed' ? 'bg-olive/20 text-olive' : o.status === 'cancelled' ? 'bg-blush/40' : 'bg-tang/20 text-tang'}`}>{ready && <Icon n="check" className="w-5 h-5" />}{ready ? 'Ready for Pickup' : o.status === 'completed' ? 'Already collected' : o.status === 'cancelled' ? 'Order cancelled' : 'Not ready yet: ' + (o.status === 'received' ? 'Order Received' : 'Preparing')}</div>
        <div className={`pb-3 ${o.status === 'cancelled' ? 'opacity-30' : ''}`}><FakeQR seed={o.id} size="w-64 h-64 md:w-72 md:h-72" /></div>
        <div><p className="text-sm text-cocoa/70">Order ID</p><p className="font-display text-2xl font-bold">{o.id}</p></div>
        <div className="grid grid-cols-2 gap-3 w-full text-left"><div className="bg-cream rounded-2xl p-3"><p className="text-xs text-cocoa/70">Customer</p><p className="font-semibold">{o.recipient.name}</p></div><div className="bg-cream rounded-2xl p-3"><p className="text-xs text-cocoa/70">Pickup time</p><p className="font-semibold">{when(o)}</p></div></div>
        <p className="text-sm bg-cream rounded-2xl p-3 w-full text-left"><b>Items:</b> {o.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}</p>
        <p className="text-sm text-cocoa/70">Show this screen to the crew at the stall counter to collect your order.</p>
        <Btn full v="secondary" onClick={() => go('/orders?o=' + o.id)}>Back to Order Status</Btn>
      </Card></div>
    </Page>
  )
}

export function History() {
  const A = useApp(); const [f, setF] = useState('all')
  const list = A.s.orders.filter((o) => f === 'all' || (f === 'processing' ? ['received', 'preparing', 'ready'].includes(o.status) : o.status === f))
  return (
    <Page>
      <Title title="Order History" back="/orders" />
      <div className="col-span-full flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">{[['all', 'All'], ['processing', 'Processing'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([k, l]) => <Chip key={k} on={f === k} onClick={() => setF(k)}>{l}</Chip>)}</div>
      {list.length === 0 && <Empty icon="receipt" title="No orders here" body={f === 'all' ? "You haven't placed any orders yet." : 'No orders match this filter.'} cta="Browse Menu" to="/menu" />}
      {list.map((o) => { const first = o.items[0]; const n = o.items.reduce((a, i) => a + i.qty, 0); return (
        <Card key={o.id} className="col-span-full md:col-span-4 lg:col-span-6 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2"><div><p className="font-display font-bold">{o.id}</p><p className="text-xs text-cocoa/70">{fmtDate(o.createdAt)}</p></div><StatusBadge s={o.status} /></div>
          <div className="flex gap-3 items-center"><Cup p={prod(first.pid)} className="w-16 h-16 bg-cream rounded-2xl" /><div className="flex-1 min-w-0"><p className="font-bold truncate">{first.name}{o.items.length > 1 ? ` +${o.items.length - 1} more` : ''}</p><p className="text-sm text-cocoa/70 truncate">{n} item{n > 1 ? 's' : ''}: {o.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}</p></div><p className="font-display font-bold">{rp(o.total)}</p></div>
          <div className="grid grid-cols-3 gap-2"><Btn sm v="secondary" onClick={() => go('/orders/view/' + o.id)}>Details</Btn><Btn sm v="secondary" disabled={o.status === 'cancelled'} onClick={() => go('/orders?o=' + o.id)}>Track</Btn><Btn sm onClick={() => A.reorder(o.id)}>Reorder</Btn></div>
        </Card>) })}
    </Page>
  )
}

export function OrderDetails({ id }: { id: string }) {
  const A = useApp(); const o = A.s.orders.find((x) => x.id === id)
  if (!o) return <Page><Empty icon="receipt" title="Order not found" body="This order doesn't exist." cta="Order History" to="/orders/history" /></Page>
  return (
    <Page>
      <Title title="Order Details" sub={o.id} back="/orders/history" action={<StatusBadge s={o.status} />} />
      <div className="col-span-full lg:col-span-7"><OrderBox o={o} /></div>
      <div className="col-span-full lg:col-span-5 flex flex-col gap-3"><Card className="p-6 flex flex-col gap-3"><h3 className="text-lg font-bold">Payment & fulfilment</h3><p className="text-sm">Payment: <b>{o.paid ? 'Paid via QRIS' : 'Not paid'}</b></p><p className="text-sm">{o.mode === 'pickup' ? 'Self Pickup' : 'Delivery to ' + o.address?.street}</p>{o.voucher && <p className="text-sm">Voucher used: <b>{o.voucher}</b></p>}</Card>
        <Btn onClick={() => A.reorder(o.id)}><Icon n="refresh" className="w-5 h-5" />Reorder</Btn>
        {o.status !== 'cancelled' && <Btn v="secondary" onClick={() => go('/orders?o=' + o.id)}>Track Order</Btn>}</div>
    </Page>
  )
}
