import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { api, ApiError, message } from '../api'
import { Brand, PrefButtons } from '../App'
import { ROLE } from '../data'
import { Ghost, type Pose } from '../pixel/ghost'
import { useThumb } from '../motion'
import { useStore } from '../store'
import { Button, Field } from '../ui'
import { Icon } from '../pixel/icons'
import { go, Link, useRoute } from '../router'

/** Kerangka halaman akun: formulir di satu sisi, ghost di sisi lain. Ghost menutup mata saat kata sandi diketik. */
function Frame({ title, lead, pose = 'wave', hue = 'coral', children }: { title: string; lead: string; pose?: Pose; hue?: string; children: ReactNode }) {
  const [shy, setShy] = useState(false)
  const at = (e: React.FocusEvent) => setShy(e.type === 'focus' && (e.target as HTMLInputElement).type === 'password')
  return (
    <div className="signin">
      <header className="topbar"><Brand /><span className="grow" /><PrefButtons /></header>
      <main id="isi" tabIndex={-1} className="auth" onFocus={at} onBlur={() => setShy(false)}>
        <section className="auth-form"><h1 tabIndex={-1}>{title}</h1><p className="lead">{lead}</p>{children}</section>
        <aside className={`auth-art hue-${hue}`} aria-hidden><Ghost bare pose={shy ? 'sleep' : pose} scale={14} /></aside>
      </main>
    </div>
  )
}
const ErrBox = ({ text }: { text: string }) => (text ? <p className="errbox" role="alert"><Icon n="x" s={18} />{text}</p> : null)

function useForm(send: () => Promise<void>) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [fields, setFields] = useState<Record<string, string>>({})
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setFields({})
    try { await send() } catch (x) { if (x instanceof ApiError && Object.keys(x.fields).length) setFields(x.fields); else setErr(message(x)) } finally { setBusy(false) }
  }
  return { busy, err, fields, submit }
}
const Sent = ({ mail }: { mail: string }) => <div className="sent"><Icon n="check" s={24} /><p>Periksa kotak masuk <b>{mail}</b>. Kalau belum terlihat dalam beberapa menit, cek juga folder spam.</p></div>

export function SignIn() {
  const { query } = useRoute(), { reloadMe, setSpace, toast } = useStore()
  const [mode, setMode] = useState<'masuk' | 'daftar' | 'lupa'>(query.get('daftar') ? 'daftar' : 'masuk')
  const [name, setName] = useState(''), [mail, setMail] = useState(''), [pw, setPw] = useState(''), [sent, setSent] = useState(false)
  const tabs = useThumb<HTMLDivElement>()
  const f = useForm(async () => {
    if (mode === 'daftar') { await api('POST', '/auth/register', { name, email: mail, password: pw }); setSent(true); return }
    if (mode === 'lupa') { await api('POST', '/auth/forgot', { email: mail }); setSent(true); return }
    await api('POST', '/auth/login', { email: mail, password: pw })
    const me = await reloadMe(), next = query.get('lanjut')
    toast(`Halo, ${me?.name.split(' ')[0] ?? ''}`)
    if (next?.startsWith('/')) return go(next)
    const org = me?.orgs[0]
    go(org ? setSpace('org:' + org.id) && ROLE.penerbit.home : ROLE.pemegang.home)
  })
  const wants = query.get('daftar')
  useEffect(() => { setMode(wants ? 'daftar' : 'masuk'); setSent(false) }, [wants])
  const swap = (m: typeof mode) => { setMode(m); setSent(false); setPw('') }
  const text = { masuk: ['Selamat datang kembali.', 'Masuk untuk membuka dompet dan organisasimu.'], daftar: ['Buat akunmu.', 'Gratis untuk pemegang kredensial. Pakai surel yang dikenal penerbitmu.'], lupa: ['Lupa kata sandi?', 'Kami kirim tautan untuk membuat yang baru.'] }[mode]
  return (
    <Frame title={text[0]} lead={text[1]} hue={mode === 'daftar' ? 'sun' : mode === 'lupa' ? 'violet' : 'coral'} pose={sent ? 'celebrate' : mode === 'lupa' ? 'search' : 'wave'}>
      <div className="seg" role="group" aria-label="Masuk atau daftar" ref={tabs}>{(['masuk', 'daftar'] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => swap(m)}>{m === 'masuk' ? 'Masuk' : 'Daftar'}</button>)}</div>
      {sent ? <Sent mail={mail} /> : <form onSubmit={f.submit} noValidate>
        <ErrBox text={f.err} />
        {mode === 'daftar' && <Field label="Nama lengkap" autoComplete="name" value={name} error={f.fields.name} onChange={(e) => setName(e.target.value)} />}
        <Field label="Surel" type="email" autoComplete="email" inputMode="email" value={mail} error={f.fields.email} onChange={(e) => setMail(e.target.value)} />
        {mode !== 'lupa' && <Field label="Kata sandi" type="password" autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} hint={mode === 'daftar' ? 'Minimal 10 karakter. Kalimat pendek lebih kuat daripada satu kata.' : undefined} value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} />}
        <div className="actions"><Button type="submit" kind="primary" busy={f.busy}>{mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan'}</Button>{mode === 'masuk' && <Button kind="ghost" onClick={() => swap('lupa')}>Lupa kata sandi</Button>}</div>
      </form>}
      <p className="signin-alt">Hanya ingin memeriksa kode? <Link to="/verifikasi" className="textlink">Buka verifikasi tanpa masuk</Link>.</p>
    </Frame>
  )
}

export function ConfirmEmail() {
  const { query } = useRoute(), { reloadMe, toast } = useStore(), [pw, setPw] = useState('')
  const f = useForm(async () => { await api('POST', '/auth/verify', { token: query.get('token') ?? '', password: pw }); await reloadMe(); toast('Akunmu sudah aktif'); go('/dompet') })
  return <Frame title="Satu langkah lagi." lead="Masukkan kata sandi yang kamu buat saat mendaftar untuk mengaktifkan akun." hue="sun" pose="celebrate"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label="Kata sandi" type="password" autoComplete="current-password" value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>Aktifkan akun</Button><Button kind="ghost" onClick={() => go('/masuk?daftar=1')}>Daftar ulang</Button></div></form></Frame>
}
export function ResetPassword() {
  const { query } = useRoute(), { toast } = useStore(), [pw, setPw] = useState('')
  const f = useForm(async () => { await api('POST', '/auth/reset', { token: query.get('token') ?? '', password: pw }); toast('Kata sandi diganti. Semua sesi lama sudah dikeluarkan.'); go('/masuk') })
  return <Frame title="Buat kata sandi baru." lead="Setelah diganti, semua perangkat akan dikeluarkan." hue="violet" pose="idle"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label="Kata sandi baru" type="password" autoComplete="new-password" hint="Minimal 10 karakter." value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>Simpan kata sandi</Button></div></form></Frame>
}
export function AcceptInvite() {
  const { query } = useRoute(), { me, reloadMe, setSpace, toast } = useStore(), token = query.get('token') ?? ''
  const f = useForm(async () => { const r = await api<{ id: string }>('POST', '/invites/accept', { token }); await reloadMe(); setSpace('org:' + r.id); toast('Kamu sudah bergabung'); go('/penerbit') })
  return <Frame title="Kamu diundang." lead={me ? `Bergabung ke organisasi dengan akun ${me.email}.` : 'Masuk atau daftar dulu dengan surel yang menerima undangan ini.'} hue="mint" pose="carry"><form onSubmit={f.submit}><ErrBox text={f.err} /><div className="actions">{me ? <Button type="submit" kind="primary" busy={f.busy}>Terima undangan</Button> : <><Button kind="primary" onClick={() => go('/masuk?lanjut=' + encodeURIComponent('/undangan?token=' + token))}>Masuk</Button><Button onClick={() => go('/masuk?daftar=1')}>Daftar</Button></>}</div></form></Frame>
}
export function NewOrg() {
  const { me, reloadMe, setSpace, toast } = useStore(), [name, setName] = useState(''), [site, setSite] = useState('')
  const f = useForm(async () => { const r = await api<{ id: string }>('POST', '/orgs', { name, website: site.trim() }); await reloadMe(); setSpace('org:' + r.id); toast('Organisasi diajukan'); go('/penerbit') })
  if (me === null) return <Frame title="Masuk dulu." lead="Kamu perlu akun sebelum mengajukan organisasi."><div className="actions"><Button kind="primary" onClick={() => go('/masuk?lanjut=/organisasi-baru')}>Masuk</Button></div></Frame>
  return <Frame title="Ajukan organisasi." lead="Tim kami meninjau setiap penerbit sebelum kunci tanda tangannya dibuat. Hasilnya dikirim lewat surel." hue="violet" pose="write"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label="Nama resmi" placeholder="Sesuai akta atau izin" value={name} error={f.fields.name} onChange={(e) => setName(e.target.value)} /><Field label="Situs resmi (opsional)" type="url" inputMode="url" placeholder="https://" value={site} error={f.fields.website} onChange={(e) => setSite(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>Ajukan</Button><Button onClick={() => go('/dompet')}>Nanti saja</Button></div></form></Frame>
}
