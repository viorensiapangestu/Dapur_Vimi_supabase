import { useEffect, useState } from 'react'
import { Btn, Card, Cup, Field, Icon, Logo, inputCls } from '../ui'
import { go, useApp } from '../store'
import { prod } from '../data'

export function Splash() {
  const A = useApp()
  useEffect(() => { const t = setTimeout(() => go(A.s.auth === 'none' ? '/onboarding' : '/home'), 2600); return () => clearTimeout(t) }, [])
  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center gap-5 px-6 text-center text-cocoa">
      <div className="anim-float"><Logo size="h-56 md:h-72" /></div>
      <p className="font-display text-xl md:text-2xl font-semibold">Your Daily Dose of Happiness</p>
      <div className="w-48 h-2 rounded-full bg-cocoa/10 overflow-hidden relative" role="progressbar" aria-label="Loading"><div className="absolute inset-y-0 w-1/3 rounded-full bg-tang anim-slide" /></div>
      <button onClick={() => go('/onboarding')} className="text-sm underline opacity-80">Skip</button>
    </div>
  )
}

const slides = [
  { t: 'Hi, welcome to Vimi!', b: 'Handcrafted bubble tea, coffee and comfort food from our stall, made fresh for you.', p: 't1' },
  { t: 'Build your perfect cup', b: 'Choose size, sweetness, ice and toppings. Every sip made your way.', p: 'o3' },
  { t: 'Order, pay and pick up', b: 'Pay with QRIS, track your order live and collect with a quick QR code.', p: 'r1' },
]
export function Onboarding() {
  const [i, setI] = useState(0); const s = slides[i]
  const A = useApp()
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[1100px] grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-center">
        <div className="col-span-full lg:col-span-6 flex justify-center"><div className="bg-white/60 rounded-[3rem] p-6 w-full max-w-md" key={i}><Cup p={prod(s.p)} className="w-full aspect-square anim-pop" /></div></div>
        <div className="col-span-full lg:col-span-5 lg:col-start-8 text-center lg:text-left flex flex-col gap-5 items-center lg:items-start">
          <Logo size="h-20" />
          <h1 className="text-4xl md:text-5xl font-extrabold">{s.t}</h1>
          <p className="text-lg text-cocoa/80 max-w-md">{s.b}</p>
          <div className="flex gap-2" role="tablist">{slides.map((_, k) => <button key={k} aria-label={'Slide ' + (k + 1)} onClick={() => setI(k)} className={`h-2.5 rounded-full transition-all ${k === i ? 'w-8 bg-tang' : 'w-2.5 bg-cocoa/30'}`} />)}</div>
          <div className="flex flex-col gap-3 w-full max-w-sm">
            {i < slides.length - 1 ? <Btn full onClick={() => setI(i + 1)}>Next</Btn> : <Btn full onClick={() => go('/signup')}>Get Started</Btn>}
            <div className="grid grid-cols-2 gap-3"><Btn v="secondary" onClick={() => go('/login')}>Login</Btn><Btn v="secondary" onClick={() => go('/signup')}>Sign Up</Btn></div>
            <button className="font-display font-semibold text-cocoa/80 hover:text-tang" onClick={() => { A.guest(); go('/home') }}>Continue as Guest</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
export function AuthForm({ start = 'login', onDone, modal }: { start?: 'login' | 'signup'; onDone?: () => void; modal?: boolean }) {
  const A = useApp()
  const [mode, setMode] = useState(start); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false)
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', remember: true })
  const [err, setErr] = useState<Record<string, string>>({}); const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false)
  const set = (k: string, v: string | boolean) => setF({ ...f, [k]: v })
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const x: Record<string, string> = {}
    if (mode === 'signup' && !f.name.trim()) x.name = 'Please enter your full name.'
    if (!f.email.trim()) x.email = 'Email is required.'; else if (!emailOk(f.email)) x.email = 'Enter a valid email, e.g. name@mail.com.'
    if (mode === 'signup' && !/^\+?[0-9\s-]{8,15}$/.test(f.phone)) x.phone = 'Enter a valid phone number (8-15 digits).'
    if (!f.password) x.password = 'Password is required.'; else if (mode === 'signup' && f.password.length < 6) x.password = 'Use at least 6 characters.'
    if (mode === 'signup' && f.confirm !== f.password) x.confirm = 'Passwords do not match.'
    setErr(x); setMsg(''); if (Object.keys(x).length) return
    setBusy(true)
    setTimeout(async () => {
      const r = await (mode === 'login' ? A.login(f.email, f.password) : A.signup(f.name, f.email, f.phone, f.password))
      setBusy(false)
      if (r) { setMsg(r); return }
      setOk(true); setTimeout(() => onDone?.(), 600)
    }, 700)
  }
  const pw = (k: 'password' | 'confirm', label: string) => (
    <Field label={label} error={err[k]}>
      <div className="relative"><input type={show ? 'text' : 'password'} value={f[k]} onChange={(e) => set(k, e.target.value)} className={inputCls(err[k]) + ' pr-12'} placeholder="Enter password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-cocoa/60"><Icon n={show ? 'eyeoff' : 'eye'} /></button></div>
    </Field>
  )
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-2 bg-cream rounded-full p-1">
        {(['login', 'signup'] as const).map((m) => <button type="button" key={m} onClick={() => { setMode(m); setErr({}); setMsg('') }} className={`h-10 rounded-full font-display font-semibold ${mode === m ? 'bg-tang text-white' : ''}`}>{m === 'login' ? 'Login' : 'Sign Up'}</button>)}
      </div>
      {mode === 'signup' && <Field label="Full Name" error={err.name}><input className={inputCls(err.name)} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Vimi Friend" /></Field>}
      <Field label="Email" error={err.email}><input type="email" className={inputCls(err.email)} value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="name@mail.com" autoComplete="email" /></Field>
      {mode === 'signup' && <Field label="Phone Number" error={err.phone}><input type="tel" className={inputCls(err.phone)} value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+62 812 0000 0000" /></Field>}
      {pw('password', 'Password')}
      {mode === 'signup' && pw('confirm', 'Confirm Password')}
      {mode === 'login' && (
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="w-4 h-4 accent-[#F47A18]" checked={f.remember} onChange={(e) => set('remember', e.target.checked)} />Remember me</label>
          <button type="button" onClick={() => go('/forgot')} className="text-tang font-semibold hover:underline">Forgot Password?</button>
        </div>)}
      {msg && <div role="alert" className="rounded-2xl bg-blush/30 px-4 py-3 text-sm">{msg}</div>}
      {ok && <div role="status" className="rounded-2xl bg-olive/20 text-olive font-semibold px-4 py-3 text-sm flex items-center gap-2"><Icon n="check" className="w-4 h-4" />{mode === 'login' ? 'Login successful!' : 'Account created!'} Redirecting...</div>}
      <Btn type="submit" full loading={busy}>{mode === 'login' ? 'Login' : 'Create Account'}</Btn>
      {mode === 'login' && !A.remote && <button type="button" onClick={() => setF({ ...f, email: 'vimi@example.com', password: 'vimi1234' })} className="text-sm text-cocoa/70 hover:text-tang">Use the sample account (tap to fill)</button>}
      {!modal && <button type="button" onClick={() => { A.guest(); go('/home') }} className="font-display font-semibold hover:text-tang">Continue as Guest</button>}
    </form>
  )
}
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md p-6 md:p-8 flex flex-col gap-5">
        <div className="flex items-center justify-between"><button aria-label="Back" onClick={() => go('/onboarding')}><Icon n="left" /></button><Logo small /><span className="w-5" /></div>
        <div className="text-center"><h1 className="text-3xl font-bold">{mode === 'login' ? 'Welcome back!' : 'Join the Vimi family'}</h1><p className="text-cocoa/70">Your Daily Dose of Happiness</p></div>
        <AuthForm key={mode} start={mode} onDone={() => go('/home')} />
      </Card>
    </div>
  )
}
export function Forgot() {
  const [e, setE] = useState(''); const [er, setEr] = useState(''); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false)
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 flex flex-col gap-4">
        <h1 className="text-3xl font-bold">Forgot password?</h1>
        {sent ? <div className="rounded-2xl bg-olive/20 p-4 text-olive font-semibold">A password reset link has been sent to {e}. Please check your inbox.</div> : <>
          <p className="text-cocoa/70">Enter your email and we'll send a reset link.</p>
          <Field label="Email" error={er}><input className={inputCls(er)} value={e} onChange={(x) => setE(x.target.value)} placeholder="name@mail.com" /></Field>
          <Btn loading={busy} onClick={() => { if (!emailOk(e)) { setEr('Enter a valid email address.'); return } setEr(''); setBusy(true); setTimeout(() => { setBusy(false); setSent(true) }, 800) }}>Send reset link</Btn></>}
        <Btn v="secondary" onClick={() => go('/login')}>Back to Login</Btn>
      </Card>
    </div>
  )
}
