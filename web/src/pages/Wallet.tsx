import { useState } from 'react'
import { api, message } from '../api'
import { go, Link } from '../router'
import { useStore } from '../store'
import { STATUS, date, statusOf, type Status } from '../data'
import { Badge, Button, Empty, Page } from '../ui'
import { useThumb } from '../motion'
import { Seal, hueOf } from '../pixel/art'

export default function Wallet() {
  const { db, me, toast, refresh } = useStore()
  const [f, setF] = useState<Status | 'all'>('all')
  const tabs = useThumb<HTMLDivElement>()
  const mine = db.credentials, [busy, setBusy] = useState('')
  const list = mine.filter((c) => f === 'all' || statusOf(c) === f)
  const shares = db.presentations.filter((p) => mine.some((c) => c.id === p.credentialId))
  return (
    <Page title="Dompet" lead="Kredensial milikmu. Tidak ada yang melihat isinya sampai kamu membagikannya." art={{ hue: 'sun', pose: 'carry' }}>
      <div className="tabs" ref={tabs} role="group" aria-label="Saring status">{(['all', 'active', 'expired', 'suspended', 'revoked'] as const).map((s) => <button key={s} aria-pressed={f === s} onClick={() => setF(s)}>{s === 'all' ? 'Semua' : STATUS[s]}</button>)}</div>
      {!mine.length ? <Empty pose="carry" title="Dompetmu masih kosong" body={`Kredensial yang dikirim ke ${me!.email} akan muncul di sini secara otomatis.`} action={<Button onClick={() => go('/organisasi-baru')}>Saya ingin menerbitkan</Button>} /> : list.length ? <ul className="wallet" key={f}>{list.map((c, i) => <li key={c.id} style={{ animationDelay: i * 60 + 'ms' }}><Link to={'/kredensial/' + c.id} data-tilt style={{ viewTransitionName: 'c-' + c.id }} className={`pass hue-${hueOf(c.issuer)}`} aria-label={`Buka ${c.title} dari ${c.issuer}`}>
        <span className="pass-top"><span>{c.issuer}</span><Seal seed={c.issuer} size={56} broken={statusOf(c) === 'revoked'} /></span><strong>{c.title}</strong><span className="pass-end"><Badge s={statusOf(c)} /><code>{c.id}</code></span></Link></li>)}</ul>
        : <Empty title="Tidak ada di kelompok ini" body="Pilih kelompok lain untuk melihat kredensialmu." action={<Button onClick={() => setF('all')}>Tampilkan semua</Button>} />}
      <section className="panel"><h2>Yang sedang kamu bagikan</h2>
        {shares.length ? <ul className="shares">{shares.map((p) => { const c = mine.find((x) => x.id === p.credentialId)!; const over = new Date(p.expiresAt) < new Date(); return <li key={p.code} className={p.withdrawn || over ? 'off' : ''}><div><strong>{p.audience}</strong><span>{c.title}, {p.keys.length} dari {c.claims.length} klaim, untuk {p.purpose.toLowerCase()}</span><small><code>{p.code}</code> {p.withdrawn ? 'ditarik' : over ? 'sudah berakhir' : `berakhir ${date(p.expiresAt)}`}, diperiksa {p.checks} kali</small></div>
          {!p.withdrawn && !over && <Button busy={busy === p.id} onClick={async () => { setBusy(p.id); try { await api('POST', `/wallet/presentations/${p.id}/withdraw`); await refresh(); toast('Akses ditarik') } catch (e) { toast(message(e), true) } finally { setBusy('') } }}>Tarik akses</Button>}</li> })}</ul> : <p>Belum ada. Buka satu kredensial lalu pilih Bagikan bukti.</p>}
        <p className="hint">Menarik akses menutup kode untuk pemeriksaan berikutnya. Yang sudah dilihat pemeriksa tidak bisa ditarik kembali.</p></section>
    </Page>
  )
}
