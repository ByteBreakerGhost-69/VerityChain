import { useEffect, useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'
import { go } from '../router'
import { useStore } from '../store'
import { EVENT, date, dateTime, statusOf, type Credential, type Status } from '../data'
import { Badge, Button, Certificate, CopyButton, Dialog, Empty, Field, Page, Select, Switch } from '../ui'
import { StatusDialog } from './Issuer'
import { api, message } from '../api'
import { burstFrom } from '../motion'
import { Icon } from '../pixel/icons'
import { PixelCanvas } from '../pixel/engine'
import { t } from '../i18n'

export default function Detail({ id }: { id: string }) {
  const { db, role, space, loading, refresh, setStatus, toast } = useStore(), staff = role === 'penerbit' && space!.org!.role !== 'auditor'
  const c = db.credentials.find((x) => x.id === id)
  const [share, setShare] = useState(false)
  // Mungkin baru terbit setelah halaman ini dimuat (misalnya dibuka dari surel): ambil data terbaru sekali
  const [tried, setTried] = useState(''), missing = !c && !loading
  useEffect(() => { if (missing && tried !== id) void refresh().then(() => setTried(id)) }, [missing, tried, id, refresh])
  const [act, setAct] = useState<{ c: Credential; s: Status } | null>(null)
  if (!c && (loading || tried !== id)) return <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /></div>
  if (!c) return <Empty title={t('Kredensial tidak ditemukan')} body={t('Kode ini tidak ada, atau bukan milikmu.')} action={<Button kind="primary" onClick={() => go(role === 'penerbit' ? '/penerbit' : '/dompet')}>{t('Kembali ke daftar')}</Button>} />
  const s = statusOf(c), can = s === 'active'
  return (
    <Page title={c.title} lead={t('Diterbitkan {0} pada {1}.', c.issuer, date(c.issuedAt))} action={role === 'pemegang' ? <><a className="btn btn-plain" href={`/api/wallet/credentials/${c.id}/export`} download><Icon n="download" s={18} />{t('Ekspor')}</a><Button kind="primary" icon="share" disabled={!can} onClick={() => setShare(true)}>{t('Bagikan bukti')}</Button></> : staff && (s === 'active' || s === 'suspended') ? <><Button onClick={() => setAct({ c, s: s === 'active' ? 'suspended' : 'active' })}>{s === 'active' ? t('Tangguhkan') : t('Aktifkan')}</Button><Button kind="danger" onClick={() => setAct({ c, s: 'revoked' })}>{t('Cabut')}</Button></> : null}>
      {!can && <p className={`notice st-${s}`}><Badge s={s} />{s === 'expired' ? t('Masa berlakunya sudah lewat. Minta penerbit memperbaruinya sebelum dibagikan.') : s === 'suspended' ? t('Penerbit sedang meninjau. Kamu bisa membagikannya lagi setelah aktif.') : t('Penerbit sudah mencabutnya. Kredensial ini tidak bisa dibagikan.')}</p>}
      <div className="split-app">
        <Certificate tilt morph c={{ ...c, status: s }} />
        <div>
          <section className="panel"><h2>{t('Rincian')}</h2><dl className="meta"><div><dt>{t('Status')}</dt><dd><Badge s={s} /></dd></div><div><dt>{t('Kode')}</dt><dd><code>{c.id}</code></dd></div><div><dt>{t('Sidik digital')}</dt><dd>{c.anchored ? t('Tercatat di log terbuka') : t('Menunggu dicatat, biasanya kurang dari semenit')}</dd></div><div><dt>{t('Klaim sensitif')}</dt><dd>{t('{0} dari {1}{2}', c.claims.filter((k) => k.sensitive).length, c.claims.length, role !== 'pemegang' && t(', tidak ditampilkan lagi setelah terbit'))}</dd></div></dl></section>
          <section className="panel"><h2>{t('Riwayat')}</h2>
            <ol className="timeline">{c.events.map((e, i) => <li key={e.at + e.kind} className={e.kind === 'logged' || e.kind === 'anchored' ? 'on' : ''} style={{ animationDelay: i * 70 + 'ms' }}><span className="node"><Icon n={e.kind === 'anchored' ? 'chain' : e.kind === 'logged' ? 'scroll' : e.kind === 'issued' ? 'stamp' : e.kind === 'revoked' ? 'ban' : e.kind === 'suspended' ? 'pauseRound' : 'check'} s={18} /></span><details><summary>{EVENT[e.kind][0]}<small>{dateTime(e.at)}</small></summary><p>{e.reason ? t('Alasan: {0}', e.reason) : EVENT[e.kind][1]}</p>{e.ref && (e.kind === 'anchored' ? <p>{e.ref.startsWith('https://') ? <a className="textlink" href={e.ref} target="_blank" rel="noreferrer noopener">{t('Lihat transaksi')}</a> : <>{t('Transaksi')}{' '}<code className="wrap">{e.ref}</code></>}</p> : <p>{t('Nomor catatan')}{' '}<code>{e.ref}</code></p>)}</details></li>)}</ol></section>
        </div>
      </div>
      {share && <Share c={c} onClose={() => setShare(false)} />}
      <StatusDialog act={act} onClose={() => setAct(null)} onDone={async (r) => { await setStatus(act!.c, act!.s, r); toast(t('Status diperbarui')); setAct(null) }} />
    </Page>
  )
}

function Share({ c, onClose }: { c: Credential; onClose: () => void }) {
  const { refresh, toast } = useStore()
  const [aud, setAud] = useState('')
  const [why, setWhy] = useState('Lamaran kerja')
  const [days, setDays] = useState('7')
  const [keys, setKeys] = useState(c.claims.filter((k) => !k.sensitive).map((k) => k.key))
  const [err, setErr] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false), [fail, setFail] = useState('')
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (aud.trim().length < 2) return setErr(t('Tulis siapa yang akan menerima bukti ini.'))
    setBusy(true); setFail('')
    try {
      const r = await api<{ code: string }>('POST', '/wallet/presentations', { credentialId: c.id, audience: aud.trim(), purpose: why, keys, days: +days })
      setCode(r.code); void refresh(); toast(t('Bukti dibagikan')); setTimeout(() => burstFrom(document.querySelector('.dialog[open]'), 50, 420), 120)
    } catch (x) { setFail(message(x)) } finally { setBusy(false) }
  }
  return (
    <Dialog open onClose={onClose} title={code ? t('Bukti siap dibagikan') : t('Bagikan bukti')} wide>
      {code ? <div className="shared"><QR text={`${location.origin}${location.pathname}#/verifikasi?kode=${code}`} /><div><p>{t('Berikan kode ini kepada {0}. Mereka akan melihat {1} klaim selama {2} hari.', aud, keys.length || t('nol'), days)}</p><p className="bigcode">{code}</p><div className="actions"><CopyButton text={code} /><Button kind="primary" onClick={() => go('/verifikasi?kode=' + code)}>{t('Lihat sebagai pemeriksa')}</Button></div><p className="hint">{t('Siapa pun yang memegang kode ini bisa melihat klaim yang kamu buka. Kamu bisa menariknya kapan saja dari dompet.')}</p></div></div>
        : <form onSubmit={send} className="share-grid"><div>
          <Field label={t('Penerima')} placeholder={t('Contoh: Galangan Kapal Mentari')} value={aud} error={err} onChange={(e) => { setAud(e.target.value); setErr('') }} />
          <div className="grid2"><Select label={t('Keperluan')} value={why} onChange={setWhy} options={['Lamaran kerja', 'Pendaftaran studi', 'Akses lokasi kerja'].map((x) => [x, t(x)])} /><Select label={t('Berlaku selama')} value={days} onChange={setDays} options={[['1', t('{0} hari', 1)], ['7', t('{0} hari', 7)], ['30', t('{0} hari', 30)]]} /></div>
          <fieldset><legend>{t('Klaim yang dibuka')}</legend><ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={t('Buka {0}', k.label)} on={keys.includes(k.key)} onChange={(v) => setKeys(v ? [...keys, k.key] : keys.filter((x) => x !== k.key))}><span>{k.label}{k.sensitive && <small>{t('Sensitif')}</small>}</span><em>{keys.includes(k.key) ? t('Terlihat') : t('Tertutup')}</em></Switch></li>)}</ul></fieldset>
          <div className="actions end"><Button onClick={onClose}>{t('Batal')}</Button><Button type="submit" kind="primary" busy={busy}>{t('Setujui dan bagikan')}</Button></div>{fail && <p className="errbox" role="alert"><Icon n="x" s={18} />{fail}</p>}</div>
          <div><p className="viewer"><Icon n="eye" s={24} />{t('Yang akan dilihat penerima')}</p><Certificate compact c={c} hidden={c.claims.map((k) => k.key).filter((k) => !keys.includes(k))} /></div></form>}
    </Dialog>
  )
}

function QR({ text }: { text: string }) {
  const q = useMemo(() => { const x = qrcode(0, 'M'); x.addData(text); x.make(); return x }, [text])
  const n = q.getModuleCount()
  return <PixelCanvas w={n + 8} h={n + 8} scale={5} fps={20} still={999} label={t('Kode QR menuju halaman verifikasi')} className="qr" draw={(g, f) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, n + 8, n + 8); g.fillStyle = '#221f42'
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x) && Math.hypot(x - n / 2, y - n / 2) < f * 2) g.fillRect(x + 4, y + 4, 1, 1)
  }} />
}
