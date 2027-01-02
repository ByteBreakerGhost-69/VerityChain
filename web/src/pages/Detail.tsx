import { useEffect, useState } from 'react'
import { go } from '../router'
import { useStore } from '../store'
import { EVENT, date, dateTime, statusOf, type Credential, type Status } from '../data'
import { Badge, Button, Certificate, CopyButton, Dialog, Empty, Field, Page, Select, Switch } from '../ui'
import { StatusDialog } from './Issuer'
import { api, message } from '../api'
import { burstFrom } from '../motion'
import { Icon } from '../pixel/icons'
import { QR } from '../qr'
import { useSite } from '../situs'
import { Pendamping } from '../nilai'
import { bindHere, boundHere } from '../perangkat'
import { t, ts, src } from '../i18n'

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
      <Pendamping kind={c.kind} />
      <div className="split-app">
        <Certificate tilt morph c={{ ...c, status: s }} />
        <div>
          <section className="panel"><h2>{t('Rincian')}</h2><dl className="meta"><div><dt>{t('Status')}</dt><dd><Badge s={s} /></dd></div><div><dt>{t('Kode')}</dt><dd><code>{c.id}</code></dd></div><div><dt>{t('Sidik digital')}</dt><dd>{c.anchored ? t('Tercatat di log terbuka') : t('Menunggu dicatat, biasanya kurang dari semenit')}</dd></div><div><dt>{t('Klaim sensitif')}</dt><dd>{t('{0} dari {1}{2}', c.claims.filter((k) => k.sensitive).length, c.claims.length, role !== 'pemegang' && t(', tidak ditampilkan lagi setelah terbit'))}</dd></div></dl></section>
          {role === 'pemegang' && can && <><Ikatan c={c} /><DompetLain c={c} /></>}
          <section className="panel"><h2>{t('Riwayat')}</h2>
            <ol className="timeline">{c.events.map((e, i) => <li key={e.at + e.kind} className={e.kind === 'logged' || e.kind === 'anchored' ? 'on' : ''} style={{ animationDelay: i * 70 + 'ms' }}><span className="node"><Icon n={e.kind === 'anchored' ? 'chain' : e.kind === 'logged' ? 'scroll' : e.kind === 'issued' ? 'stamp' : e.kind === 'revoked' ? 'ban' : e.kind === 'suspended' ? 'pauseRound' : 'check'} s={18} /></span><details><summary>{EVENT()[e.kind][0]}<small>{dateTime(e.at)}</small></summary><p>{e.reason ? t('Alasan: {0}', e.reason) : EVENT()[e.kind][1]}</p>{e.ref && (e.kind === 'anchored' ? <p>{e.ref.startsWith('https://') ? <a className="textlink" href={e.ref} target="_blank" rel="noreferrer noopener">{t('Lihat transaksi')}</a> : <>{t('Transaksi')}{' '}<code className="wrap">{e.ref}</code></>}</p> : <p>{t('Nomor catatan')}{' '}<code>{e.ref}</code></p>)}</details></li>)}</ol></section>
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
    if (aud.trim().length < 2) return setErr(src('Tulis siapa yang akan menerima bukti ini.'))
    setBusy(true); setFail('')
    try {
      const r = await api<{ code: string }>('POST', '/wallet/presentations', { credentialId: c.id, audience: aud.trim(), purpose: why, keys, days: +days })
      setCode(r.code); void refresh(); toast(t('Bukti dibagikan')); setTimeout(() => burstFrom(document.querySelector('.dialog[open]'), 50, 420), 120)
    } catch (x) { setFail(message(x)) } finally { setBusy(false) }
  }
  return (
    <Dialog open onClose={onClose} title={code ? t('Bukti siap dibagikan') : t('Bagikan bukti')} wide>
      {code ? <div className="shared"><QR text={`${location.origin}${location.pathname}#/verifikasi?kode=${code}`} label={t('Kode QR menuju halaman verifikasi')} /><div><p>{t('Berikan kode ini kepada {0}. Mereka akan melihat {1} klaim selama {2} hari.', aud, keys.length || t('nol'), days)}</p><p className="bigcode">{code}</p><div className="actions"><CopyButton text={code} /><Button kind="primary" onClick={() => go('/verifikasi?kode=' + code)}>{t('Lihat sebagai pemeriksa')}</Button></div><p className="hint">{t('Siapa pun yang memegang kode ini bisa melihat klaim yang kamu buka. Kamu bisa menariknya kapan saja dari dompet.')}</p></div></div>
        : <form onSubmit={send} className="share-grid"><div>
          <Field label={t('Penerima')} placeholder={t('Contoh: Galangan Kapal Mentari')} value={aud} error={err} onChange={(e) => { setAud(e.target.value); setErr('') }} />
          <div className="grid2"><Select label={t('Keperluan')} value={why} onChange={setWhy} options={['Lamaran kerja', 'Pendaftaran studi', 'Akses lokasi kerja'].map((x) => [x, t(x)])} /><Select label={t('Berlaku selama')} value={days} onChange={setDays} options={[['1', t('{0} hari', 1)], ['7', t('{0} hari', 7)], ['30', t('{0} hari', 30)]]} /></div>
          <fieldset><legend>{t('Klaim yang dibuka')}</legend><ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={t('Buka {0}', k.label)} on={keys.includes(k.key)} onChange={(v) => setKeys(v ? [...keys, k.key] : keys.filter((x) => x !== k.key))}><span>{k.label}{k.sensitive && <small>{t('Sensitif')}</small>}</span><em>{keys.includes(k.key) ? t('Terlihat') : t('Tertutup')}</em></Switch></li>)}</ul></fieldset>
          <div className="actions end"><Button onClick={onClose}>{t('Batal')}</Button><Button type="submit" kind="primary" busy={busy}>{t('Setujui dan bagikan')}</Button></div>{fail && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(fail)}</p>}</div>
          <div><p className="viewer"><Icon n="eye" s={24} />{t('Yang akan dilihat penerima')}</p><Certificate compact c={c} hidden={c.claims.map((k) => k.key).filter((k) => !keys.includes(k))} /></div></form>}
    </Dialog>
  )
}

/** Kirim ke dompet pihak lain lewat OpenID4VCI. Hanya tampil kalau server mengaktifkannya. */
function DompetLain({ c }: { c: Credential }) {
  const [site] = useSite(), { act, refresh } = useStore(), [o, setO] = useState<{ uri: string; pin: string; expiresAt: string } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  if (!site || !site.externalWallet) return null
  return <section className="panel"><h2>{t('Simpan di dompet lain')}</h2><p>{t('Aplikasi dompet yang mendukung OpenID4VCI bisa menyimpan kredensial ini. Setelah diterima, hanya dompet itu yang bisa membuktikannya secara langsung, dan ikatan di perangkat ini berhenti berlaku.')}</p>
    {err && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(err)}</p>}<div className="actions"><Button icon="share" busy={busy} onClick={async () => { setBusy(true); setErr(''); try { setO(await act(() => api('POST', `/wallet/credentials/${c.id}/offer`))) } catch (e) { setErr(message(e)) } finally { setBusy(false) } }}>{t('Buat kode')}</Button></div>
    <Dialog open={!!o} onClose={() => { setO(null); void refresh() }} title={t('Pindai dengan aplikasi dompetmu')}>{o && <div className="shared"><QR text={o.uri} label={t('Kode QR untuk aplikasi dompet')} /><div><p>{t('Setelah memindai, masukkan PIN ini di aplikasinya:')}</p><p className="bigcode">{o.pin}</p><p className="hint">{t('Hanya bisa dipakai sekali, sampai {0}. Jangan tunjukkan kode dan PIN ini ke orang lain.', dateTime(o.expiresAt))}</p></div></div>}</Dialog></section>
}
/** Ikatan ke kunci di perangkat ini. Tanpa ikatan, siapa pun yang mendapat salinan berkasnya bisa menunjukkannya. */
function Ikatan({ c }: { c: Credential }) {
  const { me, act, refresh, toast } = useStore(), [here, setHere] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  useEffect(() => { let live = true; if (!c.bound) setHere(false); else void boundHere(me!.id, c.id).then((x) => live && setHere(x), () => live && setHere(false)); return () => { live = false } }, [c.id, c.bound, me])
  return (
    <section className="panel"><h2>{t('Ikatan perangkat')}</h2>
      <p>{here === null ? t('Memeriksa') : here ? t('Terikat ke perangkat ini. Hanya perangkat ini yang bisa menjawab permintaan bukti langsung.') : c.bound ? t('Terikat ke perangkat lain. Kamu bisa memindahkannya ke sini, dan ikatan yang lama berhenti berlaku.') : t('Belum diikat. Ikat ke perangkat ini supaya kamu bisa membuktikan langsung bahwa kredensial ini milikmu.')}</p>
      {here === false && <div className="actions"><Button icon="lock" busy={busy} onClick={async () => { setBusy(true); setErr(''); try { await act(() => bindHere(me!.id, c.id)); setHere(true); await refresh(); toast(t('Kredensial diikat ke perangkat ini')) } catch (e) { setErr(message(e)) } finally { setBusy(false) } }}>{c.bound ? t('Pindahkan ke perangkat ini') : t('Ikat ke perangkat ini')}</Button></div>}
      {err && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(err)}</p>}
      <p className="hint">{t('Berkas ekspor yang diunduh sebelum diikat tidak berlaku lagi setelahnya.')}</p></section>
  )
}
