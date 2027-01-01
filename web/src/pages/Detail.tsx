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

export default function Detail({ id }: { id: string }) {
  const { db, role, space, loading, refresh, setStatus, toast } = useStore(), staff = role === 'penerbit' && space!.org!.role !== 'auditor'
  const c = db.credentials.find((x) => x.id === id)
  const [share, setShare] = useState(false)
  // Mungkin baru terbit setelah halaman ini dimuat (misalnya dibuka dari surel): ambil data terbaru sekali
  const [tried, setTried] = useState(''), missing = !c && !loading
  useEffect(() => { if (missing && tried !== id) void refresh().then(() => setTried(id)) }, [missing, tried, id, refresh])
  const [act, setAct] = useState<{ c: Credential; s: Status } | null>(null)
  if (!c && (loading || tried !== id)) return <div className="skeleton" role="status"><span className="sr">Memuat</span><i /><i /></div>
  if (!c) return <Empty title="Kredensial tidak ditemukan" body="Kode ini tidak ada, atau bukan milikmu." action={<Button kind="primary" onClick={() => go(role === 'penerbit' ? '/penerbit' : '/dompet')}>Kembali ke daftar</Button>} />
  const s = statusOf(c), can = s === 'active'
  return (
    <Page title={c.title} lead={`Diterbitkan ${c.issuer} pada ${date(c.issuedAt)}.`} action={role === 'pemegang' ? <><a className="btn btn-plain" href={`/api/wallet/credentials/${c.id}/export`} download><Icon n="download" s={18} />Ekspor</a><Button kind="primary" icon="share" disabled={!can} onClick={() => setShare(true)}>Bagikan bukti</Button></> : staff && (s === 'active' || s === 'suspended') ? <><Button onClick={() => setAct({ c, s: s === 'active' ? 'suspended' : 'active' })}>{s === 'active' ? 'Tangguhkan' : 'Aktifkan'}</Button><Button kind="danger" onClick={() => setAct({ c, s: 'revoked' })}>Cabut</Button></> : null}>
      {!can && <p className={`notice st-${s}`}><Badge s={s} />{s === 'expired' ? 'Masa berlakunya sudah lewat. Minta penerbit memperbaruinya sebelum dibagikan.' : s === 'suspended' ? 'Penerbit sedang meninjau. Kamu bisa membagikannya lagi setelah aktif.' : 'Penerbit sudah mencabutnya. Kredensial ini tidak bisa dibagikan.'}</p>}
      <div className="split-app">
        <Certificate tilt morph c={{ ...c, status: s }} />
        <div>
          <section className="panel"><h2>Rincian</h2><dl className="meta"><div><dt>Status</dt><dd><Badge s={s} /></dd></div><div><dt>Kode</dt><dd><code>{c.id}</code></dd></div><div><dt>Sidik digital</dt><dd>{c.anchored ? 'Tercatat di log terbuka' : 'Menunggu dicatat, biasanya kurang dari semenit'}</dd></div><div><dt>Klaim sensitif</dt><dd>{c.claims.filter((k) => k.sensitive).length} dari {c.claims.length}{role !== 'pemegang' && ', tidak ditampilkan lagi setelah terbit'}</dd></div></dl></section>
          <section className="panel"><h2>Riwayat</h2>
            <ol className="timeline">{c.events.map((e, i) => <li key={e.at + e.kind} className={e.kind === 'logged' || e.kind === 'anchored' ? 'on' : ''} style={{ animationDelay: i * 70 + 'ms' }}><span className="node"><Icon n={e.kind === 'anchored' ? 'chain' : e.kind === 'logged' ? 'scroll' : e.kind === 'issued' ? 'stamp' : e.kind === 'revoked' ? 'ban' : e.kind === 'suspended' ? 'pauseRound' : 'check'} s={18} /></span><details><summary>{EVENT[e.kind][0]}<small>{dateTime(e.at)}</small></summary><p>{e.reason ? `Alasan: ${e.reason}` : EVENT[e.kind][1]}</p>{e.ref && (e.kind === 'anchored' ? <p>{e.ref.startsWith('https://') ? <a className="textlink" href={e.ref} target="_blank" rel="noreferrer noopener">Lihat transaksi</a> : <>Transaksi <code className="wrap">{e.ref}</code></>}</p> : <p>Nomor catatan <code>{e.ref}</code></p>)}</details></li>)}</ol></section>
        </div>
      </div>
      {share && <Share c={c} onClose={() => setShare(false)} />}
      <StatusDialog act={act} onClose={() => setAct(null)} onDone={async (r) => { await setStatus(act!.c, act!.s, r); toast('Status diperbarui'); setAct(null) }} />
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
    if (aud.trim().length < 2) return setErr('Tulis siapa yang akan menerima bukti ini.')
    setBusy(true); setFail('')
    try {
      const r = await api<{ code: string }>('POST', '/wallet/presentations', { credentialId: c.id, audience: aud.trim(), purpose: why, keys, days: +days })
      setCode(r.code); void refresh(); toast('Bukti dibagikan'); setTimeout(() => burstFrom(document.querySelector('.dialog[open]'), 50, 420), 120)
    } catch (x) { setFail(message(x)) } finally { setBusy(false) }
  }
  return (
    <Dialog open onClose={onClose} title={code ? 'Bukti siap dibagikan' : 'Bagikan bukti'} wide>
      {code ? <div className="shared"><QR text={`${location.origin}${location.pathname}#/verifikasi?kode=${code}`} /><div><p>Berikan kode ini kepada {aud}. Mereka akan melihat {keys.length || 'nol'} klaim selama {days} hari.</p><p className="bigcode">{code}</p><div className="actions"><CopyButton text={code} /><Button kind="primary" onClick={() => go('/verifikasi?kode=' + code)}>Lihat sebagai pemeriksa</Button></div><p className="hint">Siapa pun yang memegang kode ini bisa melihat klaim yang kamu buka. Kamu bisa menariknya kapan saja dari dompet.</p></div></div>
        : <form onSubmit={send} className="share-grid"><div>
          <Field label="Penerima" placeholder="Contoh: Galangan Kapal Mentari" value={aud} error={err} onChange={(e) => { setAud(e.target.value); setErr('') }} />
          <div className="grid2"><Select label="Keperluan" value={why} onChange={setWhy} options={['Lamaran kerja', 'Pendaftaran studi', 'Akses lokasi kerja'].map((x) => [x, x])} /><Select label="Berlaku selama" value={days} onChange={setDays} options={[['1', '1 hari'], ['7', '7 hari'], ['30', '30 hari']]} /></div>
          <fieldset><legend>Klaim yang dibuka</legend><ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={`Buka ${k.label}`} on={keys.includes(k.key)} onChange={(v) => setKeys(v ? [...keys, k.key] : keys.filter((x) => x !== k.key))}><span>{k.label}{k.sensitive && <small>Sensitif</small>}</span><em>{keys.includes(k.key) ? 'Terlihat' : 'Tertutup'}</em></Switch></li>)}</ul></fieldset>
          <div className="actions end"><Button onClick={onClose}>Batal</Button><Button type="submit" kind="primary" busy={busy}>Setujui dan bagikan</Button></div>{fail && <p className="errbox" role="alert"><Icon n="x" s={18} />{fail}</p>}</div>
          <div><p className="viewer"><Icon n="eye" s={24} />Yang akan dilihat penerima</p><Certificate compact c={c} hidden={c.claims.map((k) => k.key).filter((k) => !keys.includes(k))} /></div></form>}
    </Dialog>
  )
}

function QR({ text }: { text: string }) {
  const q = useMemo(() => { const x = qrcode(0, 'M'); x.addData(text); x.make(); return x }, [text])
  const n = q.getModuleCount()
  return <PixelCanvas w={n + 8} h={n + 8} scale={5} fps={20} still={999} label="Kode QR menuju halaman verifikasi" className="qr" draw={(g, f) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, n + 8, n + 8); g.fillStyle = '#221f42'
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x) && Math.hypot(x - n / 2, y - n / 2) < f * 2) g.fillRect(x + 4, y + 4, 1, 1)
  }} />
}
