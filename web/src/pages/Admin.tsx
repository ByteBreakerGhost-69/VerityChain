import { useEffect, useState } from 'react'
import { api, message } from '../api'
import { ORG_STATE, date, dateTime, type ChainInfo, type Issuer } from '../data'
import { Seal, hueOf } from '../pixel/art'
import { Icon } from '../pixel/icons'
import { useStore } from '../store'
import { Button, Dialog, Empty, Field, Page } from '../ui'
import { live, src, t, ts } from '../i18n'

type Job = { mail: { ready: boolean; waiting: number; failed: number }; log: { leaves: number; signed: number; at: string | null } }
type To = 'terverifikasi' | 'ditolak' | 'dibekukan'
const VERB = live((): Record<To, [string, string]> => ({
  terverifikasi: [t('Setujui'), t('Kunci tanda tangan dibuat dan organisasi ini langsung bisa menerbitkan. Pastikan kamu sudah memeriksa identitas dan kewenangannya di luar aplikasi ini.')],
  ditolak: [t('Tolak'), t('Pengaju menerima alasanmu lewat surel.')], dibekukan: [t('Bekukan'), t('Organisasi ini tidak bisa menerbitkan, dan status semua kredensialnya menjadi belum bisa dipastikan.')],
}))
export default function Admin() {
  const { db, me, act, refresh, toast } = useStore()
  const [ask, setAsk] = useState<{ o: Issuer; to: To } | null>(null), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [chain, setChain] = useState<ChainInfo | null | undefined>(undefined)
  useEffect(() => {
    const load = () => { if (!document.hidden) void api<{ chain: ChainInfo | null }>('GET', '/admin/chain').then((r) => setChain(r.chain), () => {}) }
    load(); const id = setInterval(load, 15_000)
    return () => clearInterval(id)
  }, [])
  const [job, setJob] = useState<Job | null>(null)
  useEffect(() => { void api<Job>('GET', '/admin/status').then(setJob, () => {}) }, [db])
  const close = () => { setAsk(null); setWhy(''); setErr('') }
  const B = ({ o, to, kind }: { o: Issuer; to: To; kind?: 'primary' }) => <Button kind={kind} onClick={() => setAsk({ o, to })}>{o.state === 'dibekukan' ? t('Aktifkan lagi') : VERB()[to][0]}</Button>
  return (
    <Page title={t('Pengelolaan')} lead={t('Tinjau penerbit tanpa melihat isi kredensial siapa pun.')}>
      <section className="panel"><h2>{t('Penerbit')}</h2>{db.issuers.length ? <ul className="issuers">{db.issuers.map((o) => <li key={o.id}><span className={`mark hue-${hueOf(o.name)}`}><Seal seed={o.name} size={42} /></span>
        <div><strong>{o.name}</strong><span>{t('{0}, {1} kredensial', ORG_STATE()[o.state], o.issued)}</span><small>{o.contact}, {o.contactEmail}{o.website && <>, <a className="textlink" href={o.website} target="_blank" rel="noreferrer noopener">{new URL(o.website).host}</a></>}</small><small>{o.key ? <>{t('Kunci')}{' '}<code>{o.key}</code></> : t('Diajukan {0}', date(o.createdAt))}{o.reviewAt && o.state === 'terverifikasi' && t(', tinjau ulang {0}', date(o.reviewAt))}</small></div>
        <div className="actions">{o.state === 'ditinjau' && <><B o={o} to="ditolak" />{o.contactEmail === me!.email ? <small>{t('Perlu pengelola lain')}</small> : <B o={o} to="terverifikasi" kind="primary" />}</>}{o.state === 'terverifikasi' && <B o={o} to="dibekukan" />}{(o.state === 'dibekukan' || o.state === 'ditolak') && <B o={o} to="terverifikasi" />}</div></li>)}</ul> : <Empty title={t('Belum ada pengajuan')} body={t('Organisasi yang mendaftar akan muncul di sini untuk ditinjau.')} />}</section>
      {job && <section className="panel"><h2>{t('Keadaan server')}</h2><dl className="meta"><div><dt>{t('Surel menunggu')}</dt><dd>{job.mail.ready ? job.mail.waiting : t('Pengirim surel belum diatur')}</dd></div><div><dt>{t('Surel gagal')}</dt><dd>{job.mail.failed ? <b className="err">{job.mail.failed}</b> : t('Tidak ada')}</dd></div><div><dt>{t('Log terbuka')}</dt><dd>{t('{0} dari {1} sidik sudah ditandatangani', job.log.signed, job.log.leaves)}{job.log.at && ', ' + dateTime(job.log.at)}</dd></div></dl></section>}
      {chain !== undefined && <section className="panel"><h2>Blockchain</h2>{chain === null ? <p>{t('Belum dihubungkan. Sidik tetap tercatat di log terbuka milik server. Cara menghubungkannya ada di docs/BLOCKCHAIN.md.')}</p> : <>
        {chain.error && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(chain.error)}</p>}
        <dl className="meta"><div><dt>{t('Jaringan')}</dt><dd>{chain.network}</dd></div><div><dt>{t('Kontrak')}</dt><dd>{chain.contractUrl ? <a className="textlink" href={chain.contractUrl} target="_blank" rel="noreferrer noopener"><code className="wrap">{chain.contract}</code></a> : <code className="wrap">{chain.contract}</code>}</dd></div>
          <div><dt>{t('Dompet penulis')}</dt><dd><code className="wrap">{chain.writer}</code></dd></div><div><dt>{t('Saldo biaya')}</dt><dd>{chain.balance ? `${Number(chain.balance).toFixed(6)} ETH` : t('Belum terbaca')}</dd></div>
          <div><dt>{t('Terakhir dicatat')}</dt><dd>{chain.last ? <>{t('{0}, {1} sidik', dateTime(chain.last.at), chain.last.size)}{chain.last.url && <> <a className="textlink" href={chain.last.url} target="_blank" rel="noreferrer noopener">{t('Lihat transaksi')}</a></>}</> : t('Belum ada')}</dd></div>
          <div><dt>{t('Menunggu')}</dt><dd>{chain.waiting ? t('{0} sidik', chain.waiting) : t('Tidak ada')}{chain.pending && t(', transaksi sedang dikonfirmasi')}</dd></div></dl></>}</section>}
      <Dialog open={!!ask} onClose={close} title={ask ? `${VERB()[ask.to][0]} ${ask.o.name}` : ''}>{ask && <form onSubmit={async (e) => { e.preventDefault(); if (why.trim().length < 5) return setErr(src('Tulis alasan minimal 5 huruf.')); setBusy(true); try { await act(() => api('POST', `/admin/orgs/${ask.o.id}/state`, { state: ask.to, reason: why.trim() })); await refresh(); toast(t('Status penerbit diperbarui')); close() } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
        <p>{VERB()[ask.to][1]}</p><Field label={t('Alasan')} hint={t('Dikirim ke pengaju dan tercatat di jejak audit.')} value={why} error={err} onChange={(e) => { setWhy(e.target.value); setErr('') }} />
        <div className="actions end"><Button onClick={close}>{t('Batal')}</Button><Button type="submit" busy={busy} kind={ask.to === 'terverifikasi' ? 'primary' : 'danger'}>{VERB()[ask.to][0]}</Button></div></form>}</Dialog>
    </Page>
  )
}
