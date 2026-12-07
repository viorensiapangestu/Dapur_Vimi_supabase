import { Provider, PROTECTED, go, useApp, useRoute } from './store'
import { Btn, Icon, Logo, Modal } from './ui'
import { AuthForm, AuthPage, Forgot, Onboarding, Splash } from './pages/start'
import { Customize, Detail, Home, Menu } from './pages/shop'
import { Cart, Checkout, Confirmation, Payment } from './pages/checkout'
import { History, OrderDetails, OrderStatus, PickupQR } from './pages/orders'
import { Rewards } from './pages/rewards'
import { Account, Favorites, Help, Notifications, Profile, Settings } from './pages/profile'

const NAKED = ['/', '/onboarding', '/login', '/signup', '/forgot']

function Header({ path }: { path: string }) {
  const A = useApp()
  const links: [string, string, (p: string) => boolean][] = [['Home', '/home', (p) => p === '/home'], ['Menu', '/menu', (p) => /^\/(menu|search|product|customize)/.test(p)], ['Order Status', '/orders', (p) => p.startsWith('/orders')], ['Rewards', '/rewards', (p) => p.startsWith('/rewards')], ['Profile', '/profile', (p) => p.startsWith('/profile')]]
  return (
    <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur border-b border-cocoa/10">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8 h-16 lg:h-20 flex items-center justify-between">
        <button onClick={() => go('/home')} aria-label="DAPUR VIMI home"><Logo small /></button>
        <nav className="hidden lg:flex items-center gap-2" aria-label="Main">
          {links.map(([l, to, on]) => <button key={to} onClick={() => go(to)} aria-current={on(path) ? 'page' : undefined} className={`h-11 px-5 rounded-full font-display font-semibold transition ${on(path) ? 'bg-tang text-white' : 'hover:bg-white'}`}>{l}</button>)}
        </nav>
        <div className="flex items-center gap-2">
          {!A.isUser && <Btn sm v="secondary" onClick={() => go('/login')}>Login</Btn>}
          <button onClick={() => go('/cart')} aria-label={`Cart, ${A.cartCount} items`} className="relative w-11 h-11 rounded-full bg-white flex items-center justify-center hover:text-tang"><Icon n="cart" />{A.cartCount > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-tang text-white text-xs font-bold flex items-center justify-center">{A.cartCount}</span>}</button>
        </div>
      </div>
    </header>
  )
}
function BottomNav({ path }: { path: string }) {
  const A = useApp()
  const items: [string, string, string, boolean][] = [['Home', 'home', '/home', path === '/home'], ['Menu', 'menu', '/menu', /^\/(menu|search|product|customize)/.test(path)], ['Cart', 'cart', '/cart', /^\/(cart|checkout|payment)/.test(path)], ['Favorite', 'heart', '/profile/favorites', path === '/profile/favorites'], ['Profile', 'user', '/profile', path.startsWith('/profile') && path !== '/profile/favorites']]
  return (
    <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-cocoa/10 rounded-t-3xl shadow-[0_-8px_24px_-12px_rgba(116,61,40,.3)] pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-[68px]">
        {items.map(([l, i, to, on]) => <button key={l} onClick={() => go(to)} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on ? 'text-tang' : 'text-cocoa/70'}`}>
          <span className="relative"><Icon n={i} className="w-6 h-6" fill={on && i === 'heart'} />{l === 'Cart' && A.cartCount > 0 && <span className="absolute -top-2 -right-3 min-w-4 h-4 px-1 rounded-full bg-tang text-white text-[10px] font-bold flex items-center justify-center">{A.cartCount}</span>}</span>{l}{on && <span className="absolute top-0 w-8 h-1 rounded-b-full bg-tang" />}</button>)}
      </div>
    </nav>
  )
}

function Overlays() {
  const A = useApp()
  return (<>
    <div className="fixed z-[60] top-4 inset-x-4 sm:inset-x-auto sm:right-4 flex flex-col gap-2 items-center sm:items-end pointer-events-none" aria-live="polite">
      {A.toasts.map((t) => <div key={t.id} className={`anim-toast pointer-events-auto max-w-sm rounded-2xl px-4 py-3 shadow-lg font-semibold text-sm flex items-center gap-2 text-white ${t.type === 'err' ? 'bg-[#c0392b]' : t.type === 'info' ? 'bg-cocoa' : 'bg-olive'}`}><Icon n={t.type === 'err' ? 'x' : 'check'} className="w-4 h-4 shrink-0" />{t.msg}</div>)}
    </div>
    {A.confirm && <Modal title={A.confirm.title} onClose={() => A.ask(null)}><p className="mb-5">{A.confirm.body}</p><div className="grid grid-cols-2 gap-3"><Btn v="secondary" onClick={() => A.ask(null)}>Keep</Btn><Btn onClick={() => { const f = A.confirm!.onYes; A.ask(null); f() }}>{A.confirm.yes}</Btn></div></Modal>}
  </>)
}

function Router() {
  const { path, q } = useRoute(); const A = useApp()
  const seg = path.split('/').filter(Boolean)
  const gated = PROTECTED.some((p) => path === p || path.startsWith(p + '/')) && !A.isUser
  const chrome = !NAKED.includes(path)
  let page
  if (gated) page = <Home />
  else if (path === '/') page = <Splash />
  else if (path === '/onboarding') page = <Onboarding />
  else if (path === '/login') page = <AuthPage mode="login" />
  else if (path === '/signup') page = <AuthPage mode="signup" />
  else if (path === '/forgot') page = <Forgot />
  else if (path === '/search') page = <Menu key={'s' + q.toString()} q={q} search />
  else if (path === '/menu') page = <Menu key={q.toString()} q={q} />
  else if (seg[0] === 'product') page = <Detail id={seg[1]} />
  else if (seg[0] === 'customize') page = <Customize id={seg[1]} edit={q.get('edit')} />
  else if (path === '/cart') page = <Cart />
  else if (path === '/checkout') page = <Checkout />
  else if (path === '/payment') page = <Payment />
  else if (seg[0] === 'confirmation') page = <Confirmation id={seg[1]} />
  else if (path === '/orders') page = <OrderStatus id={q.get('o')} />
  else if (path === '/orders/history') page = <History />
  else if (seg[0] === 'orders' && seg[1] === 'view') page = <OrderDetails id={seg[2]} />
  else if (seg[0] === 'orders' && seg[1] === 'qr') page = <PickupQR id={seg[2]} />
  else if (seg[0] === 'rewards') page = <Rewards tab={path} />
  else if (path === '/profile') page = <Profile />
  else if (path === '/profile/account') page = <Account />
  else if (path === '/profile/favorites') page = <Favorites />
  else if (seg[0] === 'profile' && seg[1] === 'settings') page = <Settings sub={seg[2] || null} />
  else if (path === '/profile/help') page = <Help />
  else if (path === '/notifications') page = <Notifications />
  else page = <Home />
  const eff = gated ? '/home' : path
  return (
    <div className="min-h-screen bg-cream text-cocoa font-body">
      {chrome && <Header path={eff} />}
      <main className={chrome ? 'pb-28 lg:pb-16' : ''}>{page}</main>
      {chrome && <BottomNav path={eff} />}
      {gated && (
        <Modal title="Login required" onClose={() => go('/home')}>
          <div className="flex items-center gap-3 bg-white rounded-2xl p-3 mb-4 text-sm"><Icon n="lock" className="text-tang shrink-0" />Please log in or sign up to use cart, orders, rewards and your profile. You'll return to this page after.</div>
          <AuthForm modal onDone={() => undefined} />
          <button onClick={() => go('/home')} className="w-full mt-3 text-sm font-semibold text-cocoa/70 hover:text-tang">Continue browsing as guest</button>
        </Modal>
      )}
      <Overlays />
    </div>
  )
}
export default function App() { return <Provider><Router /></Provider> }
