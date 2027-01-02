import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { api, ApiError, message } from '../api'
import { SiteHeader } from '../site'
import { ROLE } from '../data'
import { Ghost, type Pose } from '../pixel/ghost'
import { useThumb } from '../motion'
import { useStore } from '../store'
import { useSite } from '../situs'
import { Button, Field } from '../ui'
import { Icon } from '../pixel/icons'
import { go, Link, useRoute } from '../router'
import { t, tn, ts } from '../i18n'

/** Kerangka halaman akun: formulir di satu sisi, ghost di sisi lain. Ghost menutup mata saat kata sandi diketik. */
function Frame({ title, lead, pose = 'wave', hue = 'coral', children }: { title: string; lead: string; pose?: Pose; hue?: string; children: ReactNode }) {
  const [shy, setShy] = useState(false)
  const at = (e: React.FocusEvent) => setShy(e.type === 'focus' && (e.target as HTMLInputElement).type === 'password')
  return (
    <div className="signin">
      <SiteHeader />
      <main id="isi" tabIndex={-1} className="auth" onFocus={at} onBlur={() => setShy(false)}>
        <section className="auth-form"><h1 tabIndex={-1}>{title}</h1><p className="lead">{lead}</p>{children}</section>
        <aside className={`auth-art hue-${hue}`} aria-hidden><Ghost bare pose={shy ? 'sleep' : pose} scale={14} /></aside>
      </main>
    </div>
  )
}
const ErrBox = ({ text }: { text: string }) => (text ? <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(text)}</p> : null)

function useForm(send: () => Promise<void>) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [fields, setFields] = useState<Record<string, string>>({})
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setFields({})
    try { await send() } catch (x) { if (x instanceof ApiError && Object.keys(x.fields).length) setFields(x.fields); else setErr(message(x)) } finally { setBusy(false) }
  }
  return { busy, err, fields, submit }
}
const Sent = ({ mail }: { mail: string }) => <div className="sent"><Icon n="check" s={24} /><p>{tn('Periksa kotak masuk {0}. Kalau belum terlihat dalam beberapa menit, cek juga folder spam.', <b>{mail}</b>)}</p></div>

export function SignIn() {
  const { query } = useRoute(), { reloadMe, setSpace, toast } = useStore()
  const [site] = useSite(), closed = !!site && !site.signup
  const [mode, setMode] = useState<'masuk' | 'daftar' | 'lupa'>(query.get('daftar') ? 'daftar' : 'masuk')
  const [name, setName] = useState(''), [mail, setMail] = useState(''), [pw, setPw] = useState(''), [sent, setSent] = useState(false), [code, setCode] = useState<string | null>(null), [agree, setAgree] = useState(false)
  const tabs = useThumb<HTMLDivElement>()
  const f = useForm(async () => {
    if (mode === 'daftar') { await api('POST', '/auth/register', { name, email: mail, password: pw, terms: agree && site ? site.terms : undefined }); setSent(true); return }
    if (mode === 'lupa') { await api('POST', '/auth/forgot', { email: mail }); setSent(true); return }
    try { await api('POST', '/auth/login', { email: mail, password: pw, ...(code !== null && { code }) }) } catch (e) { if (e instanceof ApiError && e.code === 'perlu_kode') return setCode(''); throw e }
    const me = await reloadMe(), next = query.get('lanjut')
    toast(t('Halo, {0}', me?.name.split(' ')[0] ?? ''))
    if (next?.startsWith('/')) return go(next)
    const org = me?.orgs[0]
    go(org ? setSpace('org:' + org.id) && ROLE().penerbit.home : ROLE().pemegang.home)
  })
  const wants = query.get('daftar')
  useEffect(() => { setMode(wants ? 'daftar' : 'masuk'); setSent(false) }, [wants])
  const swap = (m: typeof mode) => { setMode(m); setSent(false); setPw(''); setCode(null) }
  const text = { masuk: [t('Selamat datang kembali.'), t('Masuk untuk membuka dompet dan organisasimu.')], daftar: [t('Buat akunmu.'), t('Gratis untuk pemegang kredensial. Pakai surel yang dikenal penerbitmu.')], lupa: [t('Lupa kata sandi?'), t('Kami kirim tautan untuk membuat yang baru.')] }[mode]
  return (
    <Frame title={text[0]} lead={text[1]} hue={mode === 'daftar' ? 'sun' : mode === 'lupa' ? 'violet' : 'coral'} pose={sent ? 'celebrate' : mode === 'lupa' ? 'search' : 'wave'}>
      <div className="seg" role="group" aria-label={t('Masuk atau daftar')} ref={tabs}>{(['masuk', 'daftar'] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => swap(m)}>{m === 'masuk' ? t('Masuk') : t('Daftar')}</button>)}</div>
      {closed && mode !== 'masuk' ? <div className="closed"><p className="notice st-suspended" role="status"><Icon n="clock" s={22} /><span>{mode === 'daftar' ? t('Pendaftaran belum dibuka.') : t('Kata sandi belum bisa diatur ulang.')}</span></p><p>{t('Pengiriman surel untuk konfirmasi akun sedang disiapkan. Memeriksa kredensial tetap bisa tanpa akun.')}</p><div className="actions"><Button kind="primary" onClick={() => go('/kontak')}>{t('Hubungi kami')}</Button></div></div> : sent ? <Sent mail={mail} /> : <form onSubmit={f.submit} noValidate>
        <ErrBox text={f.err} />
        {mode === 'daftar' && <Field label={t('Nama lengkap')} autoComplete="name" value={name} error={f.fields.name} onChange={(e) => setName(e.target.value)} />}
        <Field label={t('Surel')} type="email" autoComplete="email" inputMode="email" value={mail} error={f.fields.email} onChange={(e) => setMail(e.target.value)} />
        {mode !== 'lupa' && <Field label={t('Kata sandi')} type="password" autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} hint={mode === 'daftar' ? t('Minimal 10 karakter. Kalimat pendek lebih kuat daripada satu kata.') : undefined} value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} />}
        {mode === 'masuk' && code !== null && <Field label={t('Kode verifikasi')} autoFocus autoComplete="one-time-code" hint={t('6 angka dari aplikasi autentikator, atau satu kode pemulihan.')} value={code} onChange={(e) => setCode(e.target.value)} />}
        {mode === 'daftar' && <div className={'agree' + (f.fields.terms ? ' has-error' : '')}><input id="setuju" type="checkbox" checked={agree} aria-invalid={!!f.fields.terms} aria-describedby={f.fields.terms ? 'setuju-h' : undefined} onChange={(e) => setAgree(e.target.checked)} /><label htmlFor="setuju">{tn('Aku sudah membaca {0} dan menyetujui {1}.', <Link to="/privasi" target="_blank" className="textlink">{t('kebijakan privasi')}</Link>, <Link to="/ketentuan" target="_blank" className="textlink">{t('ketentuan layanan')}</Link>)}</label>{f.fields.terms && <p id="setuju-h" className="err">{ts(f.fields.terms)}</p>}</div>}
        <div className="actions"><Button type="submit" kind="primary" busy={f.busy}>{mode === 'masuk' ? t('Masuk') : mode === 'daftar' ? t('Buat akun') : t('Kirim tautan')}</Button>{mode === 'masuk' && <Button kind="ghost" onClick={() => swap('lupa')}>{t('Lupa kata sandi')}</Button>}</div>
      </form>}
      <p className="signin-alt">{tn('Hanya ingin memeriksa kode? {0}.', <Link to="/verifikasi" className="textlink">{t('Buka verifikasi tanpa masuk')}</Link>)}</p>
    </Frame>
  )
}

export function ConfirmEmail() {
  const { query } = useRoute(), { reloadMe, toast } = useStore(), [pw, setPw] = useState('')
  const f = useForm(async () => { await api('POST', '/auth/verify', { token: query.get('token') ?? '', password: pw }); await reloadMe(); toast(t('Akunmu sudah aktif')); go('/dompet') })
  return <Frame title={t('Satu langkah lagi.')} lead={t('Masukkan kata sandi yang kamu buat saat mendaftar untuk mengaktifkan akun.')} hue="sun" pose="celebrate"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label={t('Kata sandi')} type="password" autoComplete="current-password" value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>{t('Aktifkan akun')}</Button><Button kind="ghost" onClick={() => go('/masuk?daftar=1')}>{t('Daftar ulang')}</Button></div></form></Frame>
}
export function ResetPassword() {
  const { query } = useRoute(), { toast } = useStore(), [pw, setPw] = useState('')
  const f = useForm(async () => { await api('POST', '/auth/reset', { token: query.get('token') ?? '', password: pw }); toast(t('Kata sandi diganti. Semua sesi lama sudah dikeluarkan.')); go('/masuk') })
  return <Frame title={t('Buat kata sandi baru.')} lead={t('Setelah diganti, semua perangkat akan dikeluarkan.')} hue="violet" pose="idle"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label={t('Kata sandi baru')} type="password" autoComplete="new-password" hint={t('Minimal 10 karakter.')} value={pw} error={f.fields.password} onChange={(e) => setPw(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>{t('Simpan kata sandi')}</Button></div></form></Frame>
}
export function AcceptInvite() {
  const { query } = useRoute(), { me, reloadMe, setSpace, toast } = useStore(), token = query.get('token') ?? ''
  const f = useForm(async () => { const r = await api<{ id: string }>('POST', '/invites/accept', { token }); await reloadMe(); setSpace('org:' + r.id); toast(t('Kamu sudah bergabung')); go('/penerbit') })
  return <Frame title={t('Kamu diundang.')} lead={me ? t('Bergabung ke organisasi dengan akun {0}.', me.email) : t('Masuk atau daftar dulu dengan surel yang menerima undangan ini.')} hue="mint" pose="carry"><form onSubmit={f.submit}><ErrBox text={f.err} /><div className="actions">{me ? <Button type="submit" kind="primary" busy={f.busy}>{t('Terima undangan')}</Button> : <><Button kind="primary" onClick={() => go('/masuk?lanjut=' + encodeURIComponent('/undangan?token=' + token))}>{t('Masuk')}</Button><Button onClick={() => go('/masuk?daftar=1')}>{t('Daftar')}</Button></>}</div></form></Frame>
}
export function NewOrg() {
  const { me, reloadMe, setSpace, toast } = useStore(), [name, setName] = useState(''), [site, setSite] = useState('')
  const f = useForm(async () => { const r = await api<{ id: string }>('POST', '/orgs', { name, website: site.trim() }); await reloadMe(); setSpace('org:' + r.id); toast(t('Organisasi diajukan')); go('/penerbit') })
  if (me === null) return <Frame title={t('Masuk dulu.')} lead={t('Kamu perlu akun sebelum mengajukan organisasi.')}><div className="actions"><Button kind="primary" onClick={() => go('/masuk?lanjut=/organisasi-baru')}>{t('Masuk')}</Button></div></Frame>
  return <Frame title={t('Ajukan organisasi.')} lead={t('Tim kami meninjau setiap penerbit sebelum kunci tanda tangannya dibuat. Hasilnya dikirim lewat surel.')} hue="violet" pose="write"><form onSubmit={f.submit} noValidate><ErrBox text={f.err} /><Field label={t('Nama resmi')} placeholder={t('Sesuai akta atau izin')} value={name} error={f.fields.name} onChange={(e) => setName(e.target.value)} /><Field label={t('Situs resmi (opsional)')} type="url" inputMode="url" placeholder="https://" value={site} error={f.fields.website} onChange={(e) => setSite(e.target.value)} /><div className="actions"><Button type="submit" kind="primary" busy={f.busy}>{t('Ajukan')}</Button><Button onClick={() => go('/dompet')}>{t('Nanti saja')}</Button></div></form></Frame>
}
