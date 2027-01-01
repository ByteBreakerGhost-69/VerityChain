import { useEffect, useRef, useState } from 'react'
import { api, ApiError, message } from '../api'
import { CHECKS, RESULTS, date, dateTime, type Verdict } from '../data'
import { Button, Certificate, Field, Page, wait } from '../ui'
import { StateArt } from '../pixel/art'
import { Icon } from '../pixel/icons'
import { t } from '../i18n'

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
  const go = async (v: string) => {
    const c = clean(v)
    if (!c) return setErr(t('Masukkan kode dari pemegang kredensial.'))
    const me = ++run.current
    setErr(''); setOut(null); setCode(c); setBusy(true)
    try {
      // Jeda singkat supaya hasil tidak berkedip; hasilnya sendiri sepenuhnya dari server
      const [r] = await Promise.all([api<Verdict>('POST', '/verify', { code: c }), wait(500)])
      if (run.current !== me) return
      setOut(r); setTimeout(() => box.current?.focus({ preventScroll: true }))
    } catch (e) {
      if (run.current !== me) return
      if (e instanceof ApiError && e.status === 429) setErr(e.message)
      else { setErr(message(e)); setOut({ result: 'unavailable', checkedAt: new Date().toISOString(), code: c }) }
    } finally { if (run.current === me) setBusy(false) }
  }
  useEffect(() => { if (initial) void go(initial); return () => { run.current++ } }, [initial]) // eslint-disable-line
  const r = out && RESULTS[out.result], open = out?.claims?.filter((c) => c.value !== null).length ?? 0, proof = !!out?.audience
  return (
    <Page title={t('Periksa kredensial')} lead={t('Masukkan kode untuk mengetahui keaslian dan statusnya saat ini.')} art={{ hue: 'violet', pose: 'search' }}>
      <section className="panel verify-form"><form onSubmit={(e) => { e.preventDefault(); void go(code) }}><Field label={t('Kode kredensial atau bukti')} placeholder="PR-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} error={err} onChange={(e) => { setCode(e.target.value); setErr('') }} /><Button type="submit" kind="primary" icon="search" busy={busy}>{busy ? t('Memeriksa') : t('Periksa')}</Button></form>
        <p className="hint">{t('Kode bukti diawali PR dan menampilkan klaim yang dibuka pemegang. Kode kredensial diawali VC dan hanya menampilkan status.')}</p></section>
      {busy && <section className="panel checking"><div className="scan" aria-hidden><i /><i /><i /><i /><b /></div><div role="status"><h2>{t('Sedang memeriksa')}</h2><p>{t('Mencocokkan tanda tangan, isi, catatan log, dan status terbaru.')}</p></div></section>}
      {out && r && <div ref={box} tabIndex={-1} className={'result res-' + out.result} role="status">
        <div className="result-art"><StateArt state={out.result} size={144} /></div>
        <div className="result-body"><h2>{r.title}</h2><p>{r.body}</p><p><b>{t('Langkah berikutnya:')}</b> {r.next}</p>
          {!!out.checks?.length && <ul className="checks">{out.checks.map((c) => <li key={c.key} className={c.ok === null ? 'wait' : c.ok ? 'yes' : 'no'}><Icon n={c.ok === null ? 'clock' : c.ok ? 'check' : 'x'} s={18} />{CHECKS[c.key][c.ok === null ? 2 : c.ok ? 0 : 1]}</li>)}</ul>}
          <dl className="meta">{out.issuer && <div><dt>{t('Penerbit')}</dt><dd>{out.issuer}</dd></div>}{proof && <div><dt>{t('Dibagikan untuk')}</dt><dd>{t('{0}, kepada {1}', t(out.purpose ?? ''), out.audience)}</dd></div>}{out.chain && <div><dt>Blockchain</dt><dd>{out.chain.network}, {dateTime(out.chain.at)}{out.chain.url && <> <a className="textlink" href={out.chain.url} target="_blank" rel="noreferrer noopener">{t('Lihat transaksi')}</a></>}</dd></div>}{out.issuedAt && <div><dt>{t('Diterbitkan')}</dt><dd>{date(out.issuedAt)}</dd></div>}{out.code && <div><dt>{t('Kode')}</dt><dd><code>{out.code}</code></dd></div>}<div><dt>{t('Diperiksa')}</dt><dd>{dateTime(out.checkedAt)}</dd></div></dl>
          {out.chain?.proof && <Button icon="download" onClick={() => saveProof(out)}>{t('Unduh bukti blockchain')}</Button>}
          {out.result === 'unavailable' && <Button kind="primary" onClick={() => void go(code)}>{t('Periksa lagi')}</Button>}</div>
      </div>}
      {out?.title && out.claims && out.claims.length > 0 && <section className="split-app disclosed"><Certificate tilt stamped={out.result !== 'revoked'} c={{ id: proof ? '' : out.code!, title: out.title, issuer: out.issuer!, issuedAt: out.issuedAt!, expiresAt: out.expiresAt ?? null, claims: out.claims, status: out.result === 'valid' ? 'active' : out.result === 'revoked' || out.result === 'expired' ? out.result : 'suspended' }} /><div className="panel"><h2>{proof ? t('{0} dari {1} klaim dibuka', open, out.claims.length) : t('Isi klaim tertutup')}</h2><p>{proof ? t('Pemegang memilih klaim ini untuk keperluan di atas. Nilai lainnya tidak dikirim kepadamu.') : t('Kode kredensial hanya menunjukkan penerbit dan status. Minta pemegang membagikan kode bukti yang diawali PR jika kamu perlu melihat isinya.')}</p><h3>{t('Yang tidak diperiksa di sini')}</h3><ul className="facts"><li>{t('Kebenaran pernyataan yang dibuat penerbit.')}</li><li>{t('Identitas orang yang memberikan kode ini.')}</li></ul></div></section>}
    </Page>
  )
}
