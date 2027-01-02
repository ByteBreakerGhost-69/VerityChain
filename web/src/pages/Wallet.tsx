import { useState } from 'react'
import { api, message } from '../api'
import { go, Link } from '../router'
import { useStore } from '../store'
import { STATUS, date, statusOf, type Status } from '../data'
import { Badge, Button, Empty, Page } from '../ui'
import { useThumb } from '../motion'
import { Seal, hueOf } from '../pixel/art'
import { t } from '../i18n'

export default function Wallet() {
  const { db, me, toast, refresh } = useStore()
  const [f, setF] = useState<Status | 'all'>('all')
  const tabs = useThumb<HTMLDivElement>()
  const mine = db.credentials, [busy, setBusy] = useState('')
  const list = mine.filter((c) => f === 'all' || statusOf(c) === f)
  const shares = db.presentations.filter((p) => mine.some((c) => c.id === p.credentialId))
  return (
    <Page title={t('Dompet')} lead={t('Kredensial milikmu. Tidak ada yang melihat isinya sampai kamu membagikannya.')} art={{ hue: 'sun', pose: 'carry' }}>
      <div className="tabs" ref={tabs} role="group" aria-label={t('Saring status')}>{(['all', 'active', 'expired', 'suspended', 'revoked'] as const).map((s) => <button key={s} aria-pressed={f === s} onClick={() => setF(s)}>{s === 'all' ? t('Semua') : STATUS()[s]}</button>)}</div>
      {!mine.length ? <Empty pose="carry" title={t('Dompetmu masih kosong')} body={t('Kredensial yang dikirim ke {0} akan muncul di sini secara otomatis.', me!.email)} action={<Button onClick={() => go('/organisasi-baru')}>{t('Saya ingin menerbitkan')}</Button>} /> : list.length ? <ul className="wallet" key={f}>{list.map((c, i) => <li key={c.id} style={{ animationDelay: i * 60 + 'ms' }}><Link to={'/kredensial/' + c.id} data-tilt style={{ viewTransitionName: 'c-' + c.id }} className={`pass hue-${hueOf(c.issuer)}${statusOf(c) === 'active' ? '' : ' idle'}`}>
        <span className="pass-mark" aria-hidden><Seal seed={c.issuer + c.id} size={300} /></span><span className="pass-top"><span>{c.issuer}</span><Seal seed={c.issuer} size={44} broken={statusOf(c) === 'revoked'} /></span><strong>{c.title}</strong><span className="pass-end"><Badge s={statusOf(c)} /><code>{c.id}</code></span></Link></li>)}</ul>
        : <Empty title={t('Tidak ada di kelompok ini')} body={t('Pilih kelompok lain untuk melihat kredensialmu.')} action={<Button onClick={() => setF('all')}>{t('Tampilkan semua')}</Button>} />}
      <section className="panel"><div className="panel-head"><h2>{t('Ada yang meminta bukti?')}</h2><Button icon="lock" onClick={() => go('/jawab')}>{t('Jawab permintaan')}</Button></div><p>{t('Masukkan kode RQ dari pemeriksa untuk membuktikan langsung bahwa kredensial itu milikmu.')}</p></section>
      <section className="panel"><h2>{t('Yang sedang kamu bagikan')}</h2>
        {shares.length ? <ul className="shares">{shares.map((p) => { const c = mine.find((x) => x.id === p.credentialId)!; const over = new Date(p.expiresAt) < new Date(); return <li key={p.code} className={p.withdrawn || over ? 'off' : ''}><div><strong>{p.audience}</strong><span>{t('{0}, {1} dari {2} klaim, untuk {3}', c.title, p.keys.length, c.claims.length, t(p.purpose).toLowerCase())}</span><small><code>{p.code}</code> {t('{0}, diperiksa {1} kali', p.withdrawn ? t('ditarik') : over ? t('sudah berakhir') : t('berakhir {0}', date(p.expiresAt)), p.checks)}</small></div>
          {!p.withdrawn && !over && <Button busy={busy === p.id} onClick={async () => { setBusy(p.id); try { await api('POST', `/wallet/presentations/${p.id}/withdraw`); await refresh(); toast(t('Akses ditarik')) } catch (e) { toast(message(e), true) } finally { setBusy('') } }}>{t('Tarik akses')}</Button>}</li> })}</ul> : <p>{t('Belum ada. Buka satu kredensial lalu pilih Bagikan bukti.')}</p>}
        <p className="hint">{t('Menarik akses menutup kode untuk pemeriksaan berikutnya. Yang sudah dilihat pemeriksa tidak bisa ditarik kembali.')}</p></section>
    </Page>
  )
}
