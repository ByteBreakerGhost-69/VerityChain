import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Icon, type IconName } from './pixel/icons'
import { Ghost, type Pose } from './pixel/ghost'
import { Mosaic, Seal, hueOf } from './pixel/art'
import { STATUS, date, type Credential, type Field as FieldType, type Status, type Value } from './data'
import { claimText, GradeTable } from './nilai'
import { api, message } from './api'
import { useStore } from './store'
import { Link } from './router'
import { t, ts } from './i18n'

type Kind = 'primary' | 'plain' | 'danger' | 'ghost'
type BP = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind; icon?: IconName; busy?: boolean; small?: boolean }
export const Button = ({ kind = 'plain', icon, busy, small, children, className = '', ...p }: BP) => (
  <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={`btn btn-${kind}${small ? ' btn-sm' : ''} ${className}`}>
    {busy ? <span className="spin" aria-hidden /> : icon && <Icon n={icon} s={18} />}{children}
  </button>
)
export const LinkButton = ({ to, kind = 'plain', icon, small, children }: { to: string; kind?: Kind; icon?: IconName; small?: boolean; children: ReactNode }) => (
  <Link to={to} className={`btn btn-${kind}${small ? ' btn-sm' : ''}`}>{icon && <Icon n={icon} s={18} />}{children}</Link>
)

const ST: Record<Status, IconName> = { active: 'check', suspended: 'pauseRound', revoked: 'ban', expired: 'clock' }
export const StatusIcon = ST
export const Badge = ({ s }: { s: Status }) => <span className={`badge st-${s}`}><Icon n={ST[s]} s={12} />{STATUS()[s]}</span>

export function Field({ label, hint, error, ...p }: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className={'field' + (error ? ' has-error' : '')}>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error || hint ? id + 'h' : undefined} {...p} />
      {error ? <p id={id + 'h'} className="err"><Icon n="x" s={12} />{ts(error)}</p> : hint && <p id={id + 'h'} className="hint">{hint}</p>}
    </div>
  )
}
export const Select = ({ label, value, onChange, options, hideLabel }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hideLabel?: boolean }) => {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'sr' : ''}>{label}</label>
      <div className="select"><select id={id} value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><Icon n="down" s={14} /></div>
    </div>
  )
}
export const Switch = ({ label, on, onChange, disabled, children }: { label: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; children?: ReactNode }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="switch" onClick={() => onChange(!on)}><span className="track"><span className="knob" /></span>{children}</button>
)

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) { d.showModal(); 
      // Di layar sentuh jangan langsung memunculkan papan ketik yang menutupi isi dialog
      const touch = matchMedia('(pointer: coarse)').matches
      d.querySelector<HTMLElement>(touch ? 'h2' : '[data-first], .field input')?.focus({ preventScroll: true }); d.scrollTop = 0
      // Safari menggulir dialog sendiri setelah memindahkan fokus
      setTimeout(() => { d.scrollTop = 0 }, 60) }
    if (!open && d.open) d.close()
  }, [open])
  const id = useId()
  return (
    <dialog ref={ref} aria-labelledby={id} className={'dialog' + (wide ? ' wide' : '')} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && <div className="dialog-in"><header><h2 id={id} tabIndex={-1}>{title}</h2><button className="iconbtn" aria-label={t('Tutup')} onClick={onClose}><Icon n="x" s={18} /></button></header>{children}</div>}
    </dialog>
  )
}

export function Toasts() {
  const { toasts } = useStore()
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={'toast' + (t.bad ? ' bad' : '')}><Icon n={t.bad ? 'x' : 'check'} s={18} />{ts(t.text)}</div>)}</div>
}

/** Huruf pertama nama, dengan warna yang selalu sama untuk orang yang sama. */
export const Avatar = ({ name, big }: { name: string; big?: boolean }) => <span className={`avatar hue-${hueOf(name)}${big ? ' big' : ''}`} aria-hidden>{[...name.trim()][0] ?? '?'}</span>
/** Panel pengaturan: judul dan penjelasan di kiri, kendalinya di kanan. Di layar sempit keduanya bertumpuk. */
export const Setting = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => <section className="panel setting"><header><h2>{title}</h2>{note && <p>{note}</p>}</header><div>{children}</div></section>
/** `art` mengubah kepala halaman menjadi spanduk warna dengan ghost. */
export const Page = ({ title, lead, action, children, art, mark }: { title: string; lead: string; action?: ReactNode; children: ReactNode; mark?: ReactNode; art?: { hue: string; pose: Pose } }) => (
  <div className="page"><header className={'page-head' + (art ? ` banner hue-${art.hue}` : mark ? ' with-mark' : '')}>{mark}{art && <Ghost bare pose={art.pose} scale={5} className="banner-ghost" />}<div><h1 tabIndex={-1}>{title}</h1><p>{lead}</p></div>{action && <div className="actions">{action}</div>}</header>{children}</div>
)
export const Empty = ({ pose = 'search', title, body, action }: { pose?: Pose; title: string; body: string; action?: ReactNode }) => (
  <div className="empty"><Ghost pose={pose} scale={4} /><h2>{title}</h2><p>{body}</p>{action}</div>
)

/** Kredensial dalam bentuk piagam pixel. `hidden` berisi kunci klaim yang disensor. */
export function Certificate({ c, hidden = [], stamped = true, compact, tilt, morph, sealing }: { c: Pick<Credential, 'title' | 'issuer' | 'issuedAt' | 'expiresAt' | 'id'> & { status?: Status; claims: { key: string; label: string; type?: FieldType['type']; value: Value | null }[] }; hidden?: string[]; stamped?: boolean; compact?: boolean; tilt?: boolean; morph?: boolean; sealing?: boolean }) {
  return (
    <article className={`cert hue-${hueOf(c.issuer)}` + (compact ? ' compact' : '') + (c.status && c.status !== 'active' ? ' dim' : '') + (sealing ? ' sealing' : '')} data-tilt={tilt || undefined} style={morph ? { viewTransitionName: 'c-' + c.id } : undefined}>
      <div className="cert-in">
        <header><div><p className="cert-issuer">{c.issuer}</p><h3>{c.title}</h3></div><div className={'cert-seal' + (stamped ? ' on' : '')}>{stamped ? <Seal key="s" seed={c.issuer} size={compact ? 42 : 56} broken={c.status === 'revoked'} /> : <span>{t('Draf')}</span>}</div></header>
        <dl>{c.claims.map((k) => <div key={k.key}><dt>{k.label}</dt><dd>{hidden.includes(k.key) || k.value === null ? <Mosaic seed={k.key + k.label} w={Math.min(46, 22 + k.label.length)} /> : <span className="reveal">{k.value.length ? claimText(k.value, k.type) : <i className="blank">{t('belum diisi')}</i>}</span>}</dd></div>)}</dl>
        {!compact && c.claims.map((k) => Array.isArray(k.value) && k.value.length > 0 && !hidden.includes(k.key) && <GradeTable key={k.key} label={k.label} rows={k.value} />)}
        <footer><div><span>{t('Terbit {0}', date(c.issuedAt))}</span><span>{c.expiresAt ? t('Berlaku sampai {0}', date(c.expiresAt)) : t('Tanpa batas waktu')}</span></div><code>{c.id}</code></footer>
      </div>
    </article>
  )
}

export function CopyButton({ text, label = t('Salin kode') }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  const { toast } = useStore()
  return <Button icon={done ? 'check' : 'copy'} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1600) } catch { toast(t('Tidak bisa menyalin. Pilih teks lalu salin manual.'), true) } }}>{done ? t('Tersalin') : label}</Button>
}
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Muncul saat server meminta kata sandi lagi untuk tindakan berdampak besar. */
export function ConfirmPassword() {
  const { ask, me } = useStore()
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const done = (ok: boolean) => { setPw(''); setErr(''); ask?.done(ok) }
  return (
    <Dialog open={!!ask} onClose={() => done(false)} title={t('Konfirmasi dulu')}>
      <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await api('POST', '/auth/confirm', { password: pw }); done(true) } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
        <p>{t('Tindakan ini berdampak besar. Masukkan kata sandi untuk {0}.', me?.email)}</p>
        <Field label={t('Kata sandi')} type="password" autoComplete="current-password" value={pw} error={err} onChange={(e) => { setPw(e.target.value); setErr('') }} />
        <div className="actions end"><Button onClick={() => done(false)}>{t('Batal')}</Button><Button type="submit" kind="primary" busy={busy}>{t('Lanjutkan')}</Button></div></form>
    </Dialog>
  )
}
