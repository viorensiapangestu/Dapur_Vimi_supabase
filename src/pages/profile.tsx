import { useState } from 'react'
import { FAQS, PRODUCTS, rp } from '../data'
import { go, useApp, type Notif } from '../store'
import { Btn, Card, Chip, Cup, Empty, Field, fmtDate, Icon, inputCls, Page, Title, Toggle, Logo } from '../ui'

const Avatar = ({ size = 'w-24 h-24', text = 'text-4xl' }: { size?: string; text?: string }) => {
  const { profile } = useApp().s
  return profile.photo ? <img src={profile.photo} alt="Profile" className={`${size} rounded-full object-cover`} /> : <span className={`${size} ${text} rounded-full bg-tang text-white font-display font-bold flex items-center justify-center`}>{profile.name.trim()[0]?.toUpperCase() || 'V'}</span>
}
const Row = ({ icon, label, sub, to, onClick }: { icon: string; label: string; sub?: string; to?: string; onClick?: () => void }) => (
  <button onClick={() => (to ? go(to) : onClick?.())} className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-cream active:scale-[.99] text-left transition"><span className="w-11 h-11 rounded-full bg-cream text-tang flex items-center justify-center shrink-0"><Icon n={icon} /></span><span className="flex-1"><span className="block font-bold">{label}</span>{sub && <span className="block text-sm text-cocoa/70">{sub}</span>}</span><Icon n="right" className="w-5 h-5 text-cocoa/40" /></button>
)

export function Profile() {
  const A = useApp(); const p = A.s.profile
  return (
    <Page>
      <Title title="Profile" />
      <div className="col-span-full lg:col-span-4"><Card className="p-6 flex flex-col items-center text-center gap-2"><Avatar /><h2 className="text-2xl font-bold">{p.name}</h2><p className="text-cocoa/70">{p.email}</p><span className="bg-olive/20 text-olive text-xs font-bold px-3 py-1 rounded-full">{A.level.name} - {A.s.points} pts</span>
        <Btn full v="danger" className="mt-3" onClick={() => A.ask({ title: 'Log out?', body: 'You will need to log in again to order.', yes: 'Log out', onYes: A.logout })}><Icon n="logout" className="w-5 h-5" />Logout</Btn></Card></div>
      <div className="col-span-full lg:col-span-8"><Card className="p-2">
        <Row icon="user" label="Account Info" sub="Name, email and phone" to="/profile/account" />
        <Row icon="heart" label="Favorite Drinks" sub={`${A.s.favs.length} saved`} to="/profile/favorites" />
        <Row icon="receipt" label="Order History" sub="Past orders and reorder" to="/orders/history" />
        <Row icon="gift" label="Rewards" sub="Points, vouchers and levels" to="/rewards" />
        <Row icon="settings" label="Settings" sub="Password, notifications, language" to="/profile/settings" />
        <Row icon="help" label="Help & Contact Stall" sub="FAQ, WhatsApp, location" to="/profile/help" />
      </Card></div>
    </Page>
  )
}

export function Account() {
  const A = useApp(); const p = A.s.profile; const [edit, setEdit] = useState(false); const [f, setF] = useState(p); const [er, setEr] = useState<Record<string, string>>({})
  const save = () => {
    const x: Record<string, string> = {}
    if (!f.name.trim()) x.name = 'Name is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) x.email = 'Enter a valid email.'
    if (!/^\+?[0-9\s-]{8,15}$/.test(f.phone)) x.phone = 'Enter a valid phone number.'
    setEr(x); if (Object.keys(x).length) return
    A.set({ profile: f, accounts: A.s.accounts.map((a) => (a.email === p.email ? { ...a, name: f.name, email: f.email, phone: f.phone } : a)), recipient: { name: f.name, phone: f.phone } }); setEdit(false); A.toast('Profile saved')
  }
  const photo = (file?: File) => { if (!file) return; const r = new FileReader(); r.onload = () => setF({ ...f, photo: String(r.result) }); r.readAsDataURL(file) }
  const v = edit ? f : p
  return (
    <Page>
      <Title title="Account Info" back="/profile" action={!edit && <Btn sm onClick={() => { setF(p); setEdit(true) }}><Icon n="edit" className="w-4 h-4" />Edit Profile</Btn>} />
      <div className="col-span-full lg:col-span-6 lg:col-start-4"><Card className="p-6 md:p-8 flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3">{v.photo ? <img src={v.photo} alt="Profile" className="w-28 h-28 rounded-full object-cover" /> : <span className="w-28 h-28 rounded-full bg-tang text-white font-display font-bold text-5xl flex items-center justify-center">{v.name.trim()[0]?.toUpperCase() || 'V'}</span>}
          {edit && <label className="text-tang font-semibold cursor-pointer hover:underline">Change photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files?.[0])} /></label>}</div>
        {(['name', 'email', 'phone'] as const).map((k) => <Field key={k} label={{ name: 'Full Name', email: 'Email', phone: 'Phone Number' }[k]} error={er[k]}><input className={inputCls(er[k]) + (edit ? '' : ' bg-white/60')} readOnly={!edit || (k === 'email' && A.remote)} value={v[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
        {edit && <div className="grid grid-cols-2 gap-3"><Btn v="secondary" onClick={() => { setEdit(false); setEr({}) }}>Cancel</Btn><Btn onClick={save}>Save Changes</Btn></div>}
      </Card></div>
    </Page>
  )
}

export function Favorites() {
  const A = useApp(); const list = A.s.favs.map((id) => PRODUCTS.find((p) => p.id === id)!).filter(Boolean)
  return (
    <Page>
      <Title title="Favorite Drinks" sub={`${list.length} saved`} back="/profile" />
      {list.length === 0 && <Empty icon="heart" title="No favorites yet" body="Tap the heart on any product to save it here." cta="Browse Menu" to="/menu" />}
      {list.map((p) => (
        <Card key={p.id} className="col-span-full md:col-span-4 lg:col-span-6 p-4 flex gap-4 items-center">
          <button onClick={() => go('/product/' + p.id)} className="shrink-0 bg-cream rounded-2xl"><Cup p={p} className="w-24 h-24" /></button>
          <div className="flex-1 min-w-0"><button onClick={() => go('/product/' + p.id)} className="font-bold text-lg text-left leading-tight hover:text-tang">{p.name}</button><p className="font-display font-bold text-tang">{rp(p.price)}</p>
            <div className="flex gap-2 mt-2"><Btn sm onClick={() => A.quickAdd(p.id)}><Icon n="cart" className="w-4 h-4" />Add</Btn><Btn sm v="secondary" onClick={() => A.toggleFav(p.id)}><Icon n="heart" fill className="w-4 h-4 text-blush" />Remove</Btn></div></div>
        </Card>))}
    </Page>
  )
}

const LEGAL: Record<string, [string, string[]]> = {
  privacy: ['Privacy Policy', ['We collect only the details needed to prepare and deliver your orders: name, phone, email and order history.', 'Your data is never sold. You can request deletion by contacting the stall.']],
  terms: ['Terms & Conditions', ['Orders are prepared fresh and cannot be changed once preparation has started.', 'Vouchers have no cash value and are valid until the date shown.', 'Loyalty points are earned at 1 point per Rp1.000 spent and may expire after 12 months of inactivity.', 'Prices include tax. Delivery fees are calculated by distance.']],
  about: ['About DAPUR VIMI', ['DAPUR VIMI is a neighbourhood bubble tea and comfort-food stall serving your daily dose of happiness since 2022.', 'We brew our tea in small batches, cook our rice dishes to order, and love seeing you smile at the counter.', 'App version 1.0.']],
}
export function Settings({ sub }: { sub: string | null }) {
  const A = useApp(); const s = A.s
  const [pw, setPw] = useState({ cur: '', n: '', c: '' }); const [er, setEr] = useState<Record<string, string>>({})
  if (!sub) return (
    <Page><Title title="Settings" back="/profile" />
      <div className="col-span-full lg:col-span-8 lg:col-start-3"><Card className="p-2">
        <Row icon="edit" label="Edit Account" to="/profile/account" />
        <Row icon="lock" label="Change Password" to="/profile/settings/password" />
        <Row icon="bell" label="Notification Preferences" to="/profile/settings/notifications" />
        <Row icon="globe" label="Language" sub={s.lang} to="/profile/settings/language" />
        <Row icon="shield" label="Privacy Policy" to="/profile/settings/privacy" />
        <Row icon="file" label="Terms & Conditions" to="/profile/settings/terms" />
        <Row icon="info" label="About DAPUR VIMI" to="/profile/settings/about" />
      </Card></div></Page>)
  const title = { password: 'Change Password', notifications: 'Notification Preferences', language: 'Language', ...Object.fromEntries(Object.entries(LEGAL).map(([k, v]) => [k, v[0]])) }[sub] || 'Settings'
  const acc = s.accounts.find((a) => a.email === s.profile.email)
  const changePw = async () => {
    const x: Record<string, string> = {}
    if (!A.remote && pw.cur !== acc?.password) x.cur = 'Current password is incorrect.'
    if (pw.n.length < 6) x.n = 'New password must be at least 6 characters.'
    if (pw.c !== pw.n) x.c = 'Passwords do not match.'
    setEr(x); if (Object.keys(x).length) return
    if (A.remote) { const bad = await A.changePassword(pw.cur, pw.n); if (bad) { setEr({ cur: bad }); return } }
    else A.set({ accounts: s.accounts.map((a) => (a.email === s.profile.email ? { ...a, password: pw.n } : a)) })
    setPw({ cur: '', n: '', c: '' }); A.toast('Password updated')
  }
  return (
    <Page><Title title={title} back="/profile/settings" />
      <div className="col-span-full lg:col-span-6 lg:col-start-4"><Card className="p-6 md:p-8 flex flex-col gap-4">
        {sub === 'password' && <>{(['cur', 'n', 'c'] as const).map((k) => <Field key={k} label={{ cur: 'Current password', n: 'New password', c: 'Confirm new password' }[k]} error={er[k]}><input type="password" className={inputCls(er[k])} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} /></Field>)}<Btn onClick={changePw}>Update Password</Btn></>}
        {sub === 'notifications' && [['order', 'Order updates'], ['promo', 'Promotions'], ['reward', 'Rewards & vouchers'], ['general', 'General announcements'], ['email', 'Email notifications']].map(([k, l]) => (
          <div key={k} className="flex items-center justify-between py-1"><span className="font-semibold">{l}</span><Toggle label={l} on={s.prefs[k]} onChange={(v) => { A.set({ prefs: { ...s.prefs, [k]: v } }); A.toast(`${l} ${v ? 'on' : 'off'}`, 'info') }} /></div>))}
        {sub === 'language' && <>{['English', 'Bahasa Indonesia'].map((l) => <button key={l} aria-pressed={s.lang === l} onClick={() => { A.set({ lang: l }); A.toast('Language set to ' + l, 'info') }} className={`h-14 rounded-2xl px-5 flex items-center justify-between font-semibold ${s.lang === l ? 'bg-tang text-white' : 'bg-cream'}`}>{l}{s.lang === l && <Icon n="check" />}</button>)}</>}
        {LEGAL[sub] && <>{sub === 'about' && <div className="flex justify-center"><Logo /></div>}{LEGAL[sub][1].map((t) => <p key={t} className="leading-relaxed">{t}</p>)}</>}
      </Card></div></Page>
  )
}

export function Help() {
  const A = useApp(); const [open, setOpen] = useState<number | null>(0); const [m, setM] = useState({ name: A.s.profile.name, msg: '' }); const [sent, setSent] = useState(false); const [er, setEr] = useState('')
  return (
    <Page><Title title="Help & Contact Stall" back="/profile" />
      <div className="col-span-full lg:col-span-7 flex flex-col gap-3">
        <h2 className="text-xl font-bold">Frequently Asked Questions</h2>
        {FAQS.map((f, i) => <Card key={f.q} className="overflow-hidden"><button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="w-full p-4 flex items-center justify-between gap-3 text-left font-bold">{f.q}<Icon n="down" className={`w-5 h-5 shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>{open === i && <p className="px-4 pb-4 text-cocoa/80">{f.a}</p>}</Card>)}
        <Card className="p-5 mt-3 flex flex-col gap-3" ><h2 className="text-xl font-bold">Contact Us</h2>
          {sent ? <p className="rounded-2xl bg-olive/20 text-olive font-semibold p-4">Thanks! Your message was sent. We usually reply within a few hours.</p> : <>
            <Field label="Your name"><input className={inputCls()} value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} /></Field>
            <Field label="Message" error={er}><textarea className="w-full rounded-2xl bg-white p-4 min-h-28" value={m.msg} onChange={(e) => setM({ ...m, msg: e.target.value })} placeholder="How can we help?" /></Field>
            <Btn onClick={() => { if (m.msg.trim().length < 5) { setEr('Please write a short message.'); return } setEr(''); setSent(true) }}>Send Message</Btn></>}
        </Card>
      </div>
      <div className="col-span-full lg:col-span-5 flex flex-col gap-4">
        <a href="https://wa.me/6281234567890?text=Hi%20DAPUR%20VIMI!" target="_blank" rel="noreferrer" className="rounded-3xl bg-olive text-white p-5 flex items-center gap-4 font-display font-bold text-lg hover:bg-[#6d7439]"><Icon n="chat" className="w-8 h-8" /><span className="flex-1">Contact via WhatsApp<span className="block text-sm font-normal opacity-90">+62 812 3456 7890</span></span><Icon n="right" /></a>
        <Card className="p-5 flex flex-col gap-2"><h3 className="font-bold text-lg flex items-center gap-2"><Icon n="pin" className="text-tang" />Store Location</h3><p>DAPUR VIMI<br />President University Canteen</p><a className="text-tang font-semibold hover:underline" target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=President+University+Canteen">Open in Maps</a><a className="text-tang font-semibold hover:underline" href="tel:+6281234567890">Call the stall</a></Card>
        <Card className="p-5"><h3 className="font-bold text-lg flex items-center gap-2 mb-2"><Icon n="clock" className="text-tang" />Operating Hours</h3><dl className="grid grid-cols-2 gap-1 text-sm"><dt>Monday - Friday</dt><dd className="text-right">10:00 - 21:00</dd><dt>Saturday</dt><dd className="text-right">10:00 - 22:00</dd><dt>Sunday</dt><dd className="text-right">11:00 - 21:00</dd></dl></Card>
        <Row icon="file" label="Terms & Conditions" to="/profile/settings/terms" />
      </div>
    </Page>
  )
}

const CATN = { order: 'Order Updates', promo: 'Promotions', reward: 'Rewards', general: 'General Announcements' }
export function Notifications() {
  const A = useApp(); const [f, setF] = useState('all')
  const list = A.s.notifs.filter((n) => f === 'all' || n.cat === f)
  const open = (n: Notif) => { A.readNotif(n.id); if (n.link) go(n.link) }
  return (
    <Page>
      <Title title="Notifications" sub={A.unread ? `${A.unread} unread` : 'All caught up'} back="/home" action={<Btn sm v="secondary" disabled={!A.unread} onClick={A.readAll}>Mark all as read</Btn>} />
      <div className="col-span-full flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0"><Chip on={f === 'all'} onClick={() => setF('all')}>All</Chip>{Object.entries(CATN).map(([k, l]) => <Chip key={k} on={f === k} onClick={() => setF(k)}>{l}</Chip>)}</div>
      {list.length === 0 && <Empty icon="bell" title="No notifications" body="Nothing here yet." />}
      <div className="col-span-full lg:col-span-8 flex flex-col gap-3">{list.map((n) => (
        <Card key={n.id} className={`p-4 flex gap-4 ${n.read ? 'opacity-75' : 'ring-2 ring-tang/40'}`}>
          <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${{ order: 'bg-tang/15 text-tang', promo: 'bg-blush/40', reward: 'bg-olive/20 text-olive', general: 'bg-cocoa/10' }[n.cat]}`}><Icon n={{ order: 'bag', promo: 'gift', reward: 'star', general: 'info' }[n.cat]} /></span>
          <div className="flex-1 min-w-0"><div className="flex items-center gap-2"><p className="font-bold">{n.title}</p>{!n.read && <span className="w-2 h-2 rounded-full bg-tang" />}</div><p className="text-sm">{n.body}</p><p className="text-xs text-cocoa/60 mt-1">{CATN[n.cat]} - {fmtDate(n.at)}</p>
            <div className="flex gap-3 mt-2 text-sm font-semibold">{n.link && <button onClick={() => open(n)} className="text-tang hover:underline">{n.link.startsWith('/orders') ? 'Open order' : n.link.startsWith('/rewards') ? 'Open voucher' : 'View'}</button>}{!n.read && <button onClick={() => A.readNotif(n.id)} className="hover:text-tang">Mark as read</button>}</div></div>
        </Card>))}</div>
    </Page>
  )
}
