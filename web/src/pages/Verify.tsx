import { Pendamping } from '../nilai'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, message } from '../api'
import { CHECKS, RESULTS, date, dateTime, type Result, type Verdict } from '../data'
import { Button, Certificate, CopyButton, Field, Select, wait } from '../ui'
import { PubPage } from '../site'
import { useThumb } from '../motion'
import { QR } from '../qr'
import { RESULT_ICON, StateArt } from '../pixel/art'
import { Icon } from '../pixel/icons'
import { live, src, t } from '../i18n'

/** Rapikan kode yang ditempel: huruf besar, tanpa spasi, tanda hubung apa pun jadi "-". Tautan bukti juga diterima. */
const clean = (s: string) => (s.match(/[?&]kode=([\w-]+)/)?.[1] ?? s).toUpperCase().replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, '')

/** Berkas ini cukup untuk memanggil fungsi verify() di kontrak tanpa bantuan VerityChain. */
function saveProof(v: Verdict) {
  const u = URL.createObjectURL(new Blob([JSON.stringify({ kode: v.code, jaringan: v.chain!.network, ...v.chain!.proof, cara: 'Panggil verify(entry, index, size, proof) pada alamat contract. Hasil true berarti sidik ini tercatat.' }, null, 2)], { type: 'application/json' }))
  Object.assign(document.createElement('a'), { href: u, download: `bukti-blockchain-${v.code}.json` }).click()
  setTimeout(() => URL.revokeObjectURL(u), 1000)
}

export default function Verify({ initial }: { initial: string }) {
  const [code, setCode] = useState(initial)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<Verdict | null>(null)
  const run = useRef(0), box = useRef<HTMLDivElement>(null)
  // Di HP hasilnya ada di bawah formulir: gulir hanya kalau judulnya belum terlihat
  const show = () => { const b = box.current; if (!b) return; b.focus({ preventScroll: true }); if (b.getBoundingClientRect().top > innerHeight * 0.55) b.scrollIntoView({ block: 'start', behavior: document.documentElement.dataset.motion === 'kurang' ? 'auto' : 'smooth' }) }
  const go = async (v: string) => {
    const c = clean(v)
    if (!c) return setErr(src('Masukkan kode dari pemegang kredensial.'))
    const me = ++run.current
    setErr(''); setOut(null); setCode(c); setBusy(true)
    try {
      // Jeda singkat supaya hasil tidak berkedip; hasilnya sendiri sepenuhnya dari server
      const [r] = await Promise.all([api<Verdict>('POST', '/verify', { code: c }), wait(500)])
      if (run.current !== me) return
      setOut(r); setTimeout(() => show())
    } catch (e) {
      if (run.current !== me) return
      if (e instanceof ApiError && e.status === 429) setErr(e.message)
      else { setErr(message(e)); setOut({ result: 'unavailable', checkedAt: new Date().toISOString(), code: c }) }
    } finally { if (run.current === me) setBusy(false) }
  }
  useEffect(() => { if (initial) void go(initial); else { setOut(null); setCode(''); setErr(''); setBusy(false) } return () => { run.current++ } }, [initial]) // eslint-disable-line
  const r = out && RESULTS()[out.result], open = out?.claims?.filter((c) => c.value !== null).length ?? 0, proof = !!out?.audience, held = !!out?.checks?.some((c) => c.key === 'holder' && c.ok)
  return (
    <PubPage title={t('Periksa kredensial')} lead={t('Masukkan kode untuk mengetahui keaslian dan statusnya saat ini.')} pose={out ? (out.result === 'valid' ? 'celebrate' : 'calm') : 'search'} hue="violet">
      <div className="verify-top">
        <section className="panel verify-form"><form onSubmit={(e) => { e.preventDefault(); void go(code) }}><Field label={t('Kode kredensial atau bukti')} placeholder="PR-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} error={err} onChange={(e) => { setCode(e.target.value); setErr('') }} /><Button type="submit" kind="primary" icon="search" busy={busy}>{busy ? t('Memeriksa') : t('Periksa')}</Button></form>
          <dl className="kinds"><div><dt><code>PR-</code>{t('Kode bukti')}</dt><dd>{t('Dibagikan pemegang. Menampilkan klaim yang ia buka.')}</dd></div><div><dt><code>VC-</code>{t('Kode kredensial')}</dt><dd>{t('Tercetak di kredensialnya. Hanya menampilkan penerbit dan status.')}</dd></div></dl></section>
        <section className="panel quiet"><h2>{t('Yang kami periksa')}</h2><ul className="facts"><li><Icon n="stamp" s={20} />{t('Tanda tangan penerbitnya cocok.')}</li><li><Icon n="lock" s={20} />{t('Isinya tidak berubah sejak diterbitkan.')}</li><li><Icon n="scroll" s={20} />{t('Sidiknya tercatat di log terbuka.')}</li><li><Icon n="clock" s={20} />{t('Statusnya saat ini, langsung dari penerbit.')}</li></ul></section>
      </div>
      {busy && <section className="panel checking"><div className="scan" aria-hidden><i /><i /><i /><i /><b /></div><div role="status"><h2>{t('Sedang memeriksa')}</h2><p>{t('Mencocokkan tanda tangan, isi, catatan log, dan status terbaru.')}</p></div></section>}
      {out && r && <div ref={box} tabIndex={-1} className={'result res-' + out.result} role="status">
        <div className="result-art" aria-hidden><StateArt state={out.result} size={112} /></div>
        <div className="result-body"><h2>{r.title}</h2><p>{r.body}</p><p><b>{t('Langkah berikutnya:')}</b> {held && out.result === 'valid' ? t('Jawaban ini berasal dari perangkat pemegangnya. Kalau namanya penting, cocokkan dengan identitas resmi.') : r.next}</p>
          {!!out.checks?.length && <ul className="checks">{out.checks.map((c) => <li key={c.key} className={c.ok === null ? 'wait' : c.ok ? 'yes' : 'no'}><Icon n={c.ok === null ? 'clock' : c.ok ? 'check' : 'x'} s={18} />{CHECKS()[c.key][c.ok === null ? 2 : c.ok ? 0 : 1]}</li>)}</ul>}
          <dl className="meta">{out.issuer && <div><dt>{t('Penerbit')}</dt><dd>{out.issuer}</dd></div>}{proof && <div><dt>{t('Dibagikan untuk')}</dt><dd>{t('{0}, kepada {1}', t(out.purpose ?? ''), out.audience)}</dd></div>}{out.chain && <div><dt>Blockchain</dt><dd>{out.chain.network}, {dateTime(out.chain.at)}{out.chain.url && <> <a className="textlink" href={out.chain.url} target="_blank" rel="noreferrer noopener">{t('Lihat transaksi')}</a></>}</dd></div>}{out.issuedAt && <div><dt>{t('Diterbitkan')}</dt><dd>{date(out.issuedAt)}</dd></div>}{out.code && <div><dt>{t('Kode')}</dt><dd><code>{out.code}</code></dd></div>}<div><dt>{t('Diperiksa')}</dt><dd>{dateTime(out.checkedAt)}</dd></div></dl>
          {out.chain?.proof && <Button icon="download" onClick={() => saveProof(out)}>{t('Unduh bukti blockchain')}</Button>}
          {held && <Button onClick={() => setOut(null)}>{t('Buat permintaan baru')}</Button>}
          {out.result === 'unavailable' && <Button kind="primary" onClick={() => void go(code)}>{t('Periksa lagi')}</Button>}</div>
      </div>}
      {out?.kind && out.result !== 'tampered' && <Pendamping kind={out.kind} />}
      {out?.title && out.claims && out.claims.length > 0 && <section className="split-app disclosed"><Certificate tilt stamped={out.result !== 'revoked'} c={{ id: proof ? '' : out.code!, title: out.title, issuer: out.issuer!, issuedAt: out.issuedAt!, expiresAt: out.expiresAt ?? null, claims: out.claims, status: out.result === 'valid' ? 'active' : out.result === 'revoked' || out.result === 'expired' ? out.result : 'suspended' }} /><div className="panel"><h2>{proof ? t('{0} dari {1} klaim dibuka', open, out.claims.length) : t('Isi klaim tertutup')}</h2><p>{proof ? t('Pemegang memilih klaim ini untuk keperluan di atas. Nilai lainnya tidak dikirim kepadamu.') : t('Kode kredensial hanya menunjukkan penerbit dan status. Minta pemegang membagikan kode bukti yang diawali PR jika kamu perlu melihat isinya.')}</p><h3>{t('Yang tidak diperiksa di sini')}</h3><ul className="facts"><li>{t('Kebenaran pernyataan yang dibuat penerbit.')}</li><li>{held ? t('Apakah orang di depanmu sama dengan nama di kredensial.') : t('Identitas orang yang memberikan kode ini.')}</li></ul></div></section>}
      {!out && !busy && <Minta onAnswer={(v) => { setOut(v); setTimeout(() => show()) }} />}
      {!busy && <Meanings at={out?.result} />}
      <section className="panel quiet"><h2>{t('Yang terlihat oleh umum')}</h2><p>{t('Siapa pun yang memegang kode VC bisa melihat nama penerbit, jenis, nama klaimnya tanpa isi, tanggal, dan statusnya. Nama pemilik dan isi klaim hanya terlihat lewat kode PR, sebatas yang dibuka pemegangnya. Kode yang sudah ditarik berhenti berlaku.')}</p></section>
    </PubPage>
  )
}

type Req = { code: string; secret: string; expiresAt: string }
/** Permintaan bukti langsung: pemegang menandatangani jawaban khusus untuk kode ini, jadi salinan kredensial saja tidak cukup. */
function Minta({ onAnswer }: { onAnswer: (v: Verdict) => void }) {
  const [who, setWho] = useState(''), [why, setWhy] = useState('Lamaran kerja'), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [req, setReq] = useState<Req | null>(null), [over, setOver] = useState(false)
  const done = useRef(onAnswer); done.current = onAnswer
  useEffect(() => {
    if (!req || over) return
    let live = true
    const id = setInterval(() => { if (!document.hidden) void api<{ state: 'waiting' | 'answered' | 'expired'; verdict?: Verdict }>('POST', '/verify/requests/result', { code: req.code, secret: req.secret }).then((r) => { if (!live) return; if (r.state === 'answered') { live = false; done.current(r.verdict!) } else if (r.state === 'expired') setOver(true) }, (e) => { if (live && e instanceof ApiError && e.status === 404) setOver(true) }) }, 2500)
    return () => { live = false; clearInterval(id) }
  }, [req, over])
  return (
    <section className="panel"><h2>{t('Minta bukti langsung')}</h2>
      {over ? <><p>{t('Permintaan ini sudah berakhir tanpa jawaban.')}</p><div className="actions"><Button kind="primary" onClick={() => { setReq(null); setOver(false) }}>{t('Buat permintaan baru')}</Button></div></>
        : req ? <div className="shared"><QR text={`${location.origin}${location.pathname}#/jawab?kode=${req.code}`} label={t('Kode QR menuju halaman jawaban')} /><div><p>{t('Minta pemegang memindai kode ini, atau memasukkan kodenya di menu Dompet.')}</p><p className="bigcode">{req.code}</p><div className="actions"><CopyButton text={req.code} /><Button onClick={() => setReq(null)}>{t('Batal')}</Button></div><p className="hint" role="status">{t('Menunggu jawaban. Hasilnya muncul sendiri di halaman ini. Berlaku sampai {0}.', dateTime(req.expiresAt))}</p></div></div>
        : <form onSubmit={async (e) => { e.preventDefault(); if (who.trim().length < 2) return setErr(src('Tulis namamu atau nama lembagamu.')); setBusy(true); try { setReq(await api<Req>('POST', '/verify/requests', { audience: who.trim(), purpose: why })) } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
          <p>{t('Lebih kuat daripada kode yang dikirim lewat pesan: pemegang harus menjawab dari perangkatnya sendiri, dan jawabannya hanya berlaku sekali.')}</p>
          <div className="grid2"><Field label={t('Peminta')} placeholder={t('Contoh: Galangan Kapal Mentari')} value={who} error={err} onChange={(e) => { setWho(e.target.value); setErr('') }} /><Select label={t('Keperluan')} value={why} onChange={setWhy} options={['Lamaran kerja', 'Pendaftaran studi', 'Akses lokasi kerja'].map((x) => [x, t(x)])} /></div>
          <div className="actions end"><Button type="submit" kind="primary" busy={busy}>{t('Buat permintaan')}</Button></div></form>}
    </section>
  )
}

const ORDER = live((): [Result, string][] => [['valid', t('Berlaku')], ['expired', t('Kedaluwarsa')], ['suspended', t('Ditangguhkan')], ['revoked', t('Dicabut')], ['tampered', t('Tidak cocok')], ['unknown', t('Tidak ditemukan')], ['malformed', t('Tidak terbaca')], ['unavailable', t('Belum pasti')]])
/** Panduan membaca hasil. Setelah ada hasil, yang terbuka adalah artinya. */
function Meanings({ at }: { at?: Result }) {
  const [s, setS] = useState<Result>(at ?? 'valid'), r = RESULTS()[s], pick = useThumb<HTMLDivElement>()
  useEffect(() => { if (at) setS(at) }, [at])
  return (
    <section className="meanings" id="arti"><h2>{t('Arti setiap hasil')}</h2><p>{t('Saat sistem tidak tahu, sistem bilang tidak tahu. Pilih satu untuk melihat artinya.')}</p>
      <div className="statuses"><div className="pick" ref={pick} role="group" aria-label={t('Status')}>{ORDER().map(([k, l]) => <button key={k} type="button" aria-pressed={s === k} onClick={() => setS(k)}><Icon n={RESULT_ICON[k]} s={22} />{l}</button>)}</div>
        <div className={'answer mean-' + s} aria-live="polite"><div key={s}><StateArt state={s} size={96} /><p className="if">{t('Kalau hasilnya "{0}", artinya:', ORDER().find(([k]) => k === s)![1])}</p><h3>{r.title}</h3><p>{r.body}</p><p><b>{t('Langkah berikutnya:')}</b> {r.next}</p></div></div></div>
    </section>
  )
}
