import { LEVELS, VOUCHERS, rp } from '../data'
import { go, useApp } from '../store'
import { Bar, Btn, Card, Empty, fmtDate, Icon, Page, Title } from '../ui'

const TABS = [['/rewards', 'Loyalty Points'], ['/rewards/vouchers', 'Vouchers'], ['/rewards/history', 'Reward History'], ['/rewards/progress', 'Membership']]
export function Rewards({ tab }: { tab: string }) {
  const A = useApp(); const { points, lifetime, wallet, history } = A.s
  const lvl = A.level; const nxt = LEVELS.find((l) => l.min > lifetime)
  const pct = nxt ? ((lifetime - lvl.min) / (nxt.min - lvl.min)) * 100 : 100
  const target = [...VOUCHERS].sort((a, b) => a.cost - b.cost).find((v) => v.cost > points) || VOUCHERS[0]
  const earned = history.filter((h) => h.type === 'earn').reduce((a, h) => a + h.points, 0)
  const Progress = (
    <Card className="p-6 flex flex-col gap-3">
      <div className="flex justify-between items-baseline"><h3 className="text-lg font-bold">{lvl.name}</h3><span className="text-sm text-cocoa/70">{nxt ? nxt.name : 'Top level'}</span></div>
      <Bar pct={pct} color="bg-olive" />
      <p className="text-sm">{nxt ? <><b>{nxt.min - lifetime} points</b> to reach {nxt.name}</> : 'You have reached our highest level!'}</p>
    </Card>
  )
  return (
    <Page>
      <Title title="Rewards" sub="Sip, earn, redeem" />
      <div className="col-span-full flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0" role="tablist">{TABS.map(([to, l]) => <button key={to} role="tab" aria-selected={tab === to} onClick={() => go(to)} className={`shrink-0 h-11 px-5 rounded-full font-display font-semibold ${tab === to ? 'bg-tang text-white' : 'bg-white'}`}>{l}</button>)}</div>
      {tab === '/rewards' && <>
        <div className="col-span-full lg:col-span-5"><div className="rounded-[2rem] bg-tang text-white p-8 h-full flex flex-col gap-4 relative overflow-hidden">
          <Icon n="star" fill className="absolute -right-6 -top-6 w-40 h-40 opacity-15" />
          <p className="opacity-90">Current balance</p><p className="font-display text-6xl font-extrabold leading-none" aria-live="polite">{points}<span className="text-2xl ml-2">pts</span></p>
          <span className="self-start bg-cream text-cocoa px-4 py-1 rounded-full font-display font-bold text-sm">{lvl.name}</span></div></div>
        <div className="col-span-full lg:col-span-7 flex flex-col gap-4">
          {Progress}
          <div className="grid sm:grid-cols-2 gap-4">
            <Card className="p-5"><p className="text-sm text-cocoa/70">Points earned (total)</p><p className="font-display text-3xl font-bold">{earned}</p></Card>
            <Card className="p-5"><p className="text-sm text-cocoa/70">Next reward target</p><p className="font-display text-lg font-bold leading-tight">{target.name}</p><p className="text-sm">{points >= target.cost ? 'Ready to redeem!' : `${target.cost - points} points to go`}</p><Bar pct={(points / target.cost) * 100} /></Card>
          </div>
          <Btn onClick={() => go('/rewards/vouchers')}><Icon n="gift" className="w-5 h-5" />Browse Vouchers</Btn>
        </div></>}
      {tab === '/rewards/vouchers' && <>
        <div className="col-span-full"><Card className="p-4 flex items-center justify-between"><span>Your balance</span><b className="font-display text-2xl text-tang">{points} pts</b></Card></div>
        {VOUCHERS.map((v) => { const can = points >= v.cost; return (
          <Card key={v.id} className="col-span-full md:col-span-4 lg:col-span-6 p-5 flex gap-4 items-stretch border-l-8 border-blush">
            <div className="w-14 h-14 rounded-full bg-cream text-tang flex items-center justify-center shrink-0"><Icon n="gift" className="w-7 h-7" /></div>
            <div className="flex-1 flex flex-col gap-1"><h3 className="text-xl font-bold">{v.name}</h3><p className="text-sm text-cocoa/80">{v.desc}</p><p className="text-xs text-cocoa/60">Expires {v.expires}</p>
              <div className="flex items-center justify-between mt-2 gap-2"><span className="font-display font-bold text-tang">{v.cost} pts</span><Btn sm v={can ? 'primary' : 'secondary'} aria-disabled={!can} onClick={() => A.redeem(v.id)}>{can ? 'Redeem' : 'Need ' + (v.cost - points)}</Btn></div></div>
          </Card>) })}
        {wallet.some((w) => w.status === 'Active') && <p className="col-span-full text-sm text-olive font-semibold">You have {wallet.filter((w) => w.status === 'Active').length} active voucher(s). Apply them at checkout.</p>}</>}
      {tab === '/rewards/history' && (history.length === 0 ? <Empty icon="gift" title="No reward activity" body="Earn points with your first order." /> :
        <div className="col-span-full lg:col-span-8 lg:col-start-3 flex flex-col gap-3">{history.map((h) => (
          <Card key={h.id} className="p-4 flex items-center gap-4"><span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${h.type === 'earn' ? 'bg-olive/20 text-olive' : 'bg-blush/40 text-cocoa'}`}><Icon n={h.type === 'earn' ? 'star' : 'gift'} /></span>
            <div className="flex-1 min-w-0"><p className="font-bold truncate">{h.type === 'earn' ? 'Earned: ' : 'Redeemed: '}{h.title}</p><p className="text-xs text-cocoa/70">{fmtDate(h.at)}</p></div>
            <div className="text-right"><p className={`font-display font-bold ${h.points > 0 ? 'text-olive' : 'text-tang'}`}>{h.points > 0 ? '+' : ''}{h.points} pts</p><span className="text-xs font-semibold bg-cream rounded-full px-2 py-0.5">{h.status}</span></div></Card>))}</div>)}
      {tab === '/rewards/progress' && <>
        <div className="col-span-full lg:col-span-5">{Progress}</div>
        <div className="col-span-full lg:col-span-7 grid gap-4">{LEVELS.map((l) => { const cur = l.name === lvl.name; const done = lifetime >= l.min; return (
          <Card key={l.name} className={`p-5 flex flex-col gap-2 ${cur ? 'ring-2 ring-tang' : ''}`}><div className="flex items-center justify-between"><h3 className="text-lg font-bold flex items-center gap-2"><span className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${done ? 'bg-olive' : 'bg-cocoa/25'}`}>{done ? <Icon n="check" className="w-4 h-4" /> : <Icon n="lock" className="w-4 h-4" />}</span>{l.name}</h3><span className="text-sm text-cocoa/70">{l.min}+ pts{cur ? ' (current)' : ''}</span></div>
            <ul className="text-sm list-disc pl-5">{l.benefits.map((b) => <li key={b}>{b}</li>)}</ul></Card>) })}</div></>}
    </Page>
  )
}
export { rp }
