import { useMemo, useState } from 'react'
import { Link } from '../router'
import { useStore } from '../store'
import { message } from '../api'
import { ORG_STATE, STATUS, date, dateTime, statusOf, type Credential, type Status } from '../data'
import { Badge, Button, Dialog, Empty, Field, LinkButton, Page, Select, StatusIcon } from '../ui'
import { Count } from '../motion'
import { Icon } from '../pixel/icons'
import { actor, lang, locale, t, tn, src } from '../i18n'

const ALL: (Status | 'all')[] = ['all', 'active', 'suspended', 'revoked', 'expired']
const PER = 8

export default function Issuer() {
  const { db, space, setStatus, toast } = useStore(), staff = space!.org!.role !== 'auditor', state = space!.org!.state
  const mine = useMemo(() => [...db.credentials].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)), [db])
  const [tab, setTab] = useState<Status | 'all'>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('baru')
  const [pg, setPg] = useState(0)
  const [act, setAct] = useState<{ c: Credential; s: Status } | null>(null)
  const count = (s: Status | 'all') => (s === 'all' ? mine.length : mine.filter((c) => statusOf(c) === s).length)
  const rows = mine.filter((c) => (tab === 'all' || statusOf(c) === tab) && (c.id + c.title + c.subject + (c.email ?? '')).toLowerCase().includes(q.trim().toLowerCase()))
  if (sort === 'lama') rows.reverse()
  if (sort === 'nama') rows.sort((a, b) => a.subject.localeCompare(b.subject))
  const pages = Math.max(1, Math.ceil(rows.length / PER)), p = Math.min(pg, pages - 1)
  return (
    <Page title={t('Ringkasan')} lead={t('Semua kredensial yang diterbitkan {0}.', space!.name)} art={{ hue: 'coral', pose: 'idle' }} action={staff && state === 'terverifikasi' ? <LinkButton to="/terbitkan" kind="primary" icon="stamp">{t('Terbitkan kredensial')}</LinkButton> : null}>
      {state !== 'terverifikasi' && <p className={`notice ${state === 'ditinjau' ? 'st-suspended' : 'st-revoked'}`}><b>{ORG_STATE()[state]}.</b>{state === 'ditinjau' ? t('Kamu sudah bisa menyusun templat. Penerbitan terbuka setelah organisasi disetujui, dan hasilnya dikirim lewat surel.') : t('Organisasi ini tidak bisa menerbitkan. Hubungi pengelola platform untuk keterangan.')}</p>}
      <div className="cabinet" role="group" aria-label={t('Saring menurut status')}>
        {ALL.map((s) => <button key={s} className={'drawer' + (s === 'all' ? '' : ' st-' + s)} aria-pressed={tab === s} onClick={() => { setTab(s); setPg(0) }}>
          <b><Count n={count(s)} /></b><span>{s !== 'all' && <Icon n={StatusIcon[s]} s={18} />}{s === 'all' ? t('Semua') : STATUS()[s]}</span></button>)}
      </div>
      {mine.length > 0 && <div className="ratio" aria-hidden>{ALL.slice(1).map((s) => { const n = count(s); return n ? <i key={s} className={'st-' + s} style={{ flexGrow: n }} /> : null })}</div>}
      <section className="panel">
        <div className="filters"><div className="grow"><Field label={t('Cari')} placeholder={t('Nama, jenis, atau kode')} value={q} onChange={(e) => { setQ(e.target.value); setPg(0) }} /></div>
          <Select label={t('Urutkan')} value={sort} onChange={setSort} options={[['baru', t('Terbaru')], ['lama', t('Terlama')], ['nama', t('Nama')]]} /></div>
        {rows.length ? <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Ringkasan')}><table className="cards"><thead><tr><th>{t('Penerima')}</th><th>{t('Jenis')}</th><th>{t('Terbit')}</th><th>{t('Status')}</th><th><span className="sr">{t('Tindakan')}</span></th></tr></thead>
          <tbody key={tab + p + sort}>{rows.slice(p * PER, p * PER + PER).map((c, i) => { const s = statusOf(c); return <tr key={c.id} style={{ animationDelay: i * 25 + 'ms' }}><td><Link to={'/kredensial/' + c.id} className="rowlink">{c.subject}</Link><code>{c.id}</code></td><td>{c.title}</td><td>{date(c.issuedAt)}</td><td><Badge s={s} /></td>
            <td className="row-act">{!staff ? null : <>{s === 'active' && <Button small kind="ghost" onClick={() => setAct({ c, s: 'suspended' })} aria-label={t('Tangguhkan {0}', c.id)}>{t('Tangguhkan')}</Button>}{s === 'suspended' && <Button small kind="ghost" onClick={() => setAct({ c, s: 'active' })} aria-label={t('Aktifkan {0}', c.id)}>{t('Aktifkan')}</Button>}{(s === 'active' || s === 'suspended') && <Button small kind="ghost" className="bad" onClick={() => setAct({ c, s: 'revoked' })} aria-label={t('Cabut {0}', c.id)}>{t('Cabut')}</Button>}</>}</td></tr> })}</tbody></table></div>
          : !mine.length ? <Empty pose="write" title={t('Belum ada kredensial')} body={db.templates.length ? t('Kredensial yang kamu terbitkan akan muncul di sini.') : t('Mulai dengan menyusun templat: klaim apa saja yang ada di dalam kredensialmu.')} action={staff ? <LinkButton kind="primary" to={db.templates.length ? '/terbitkan' : '/templat'}>{db.templates.length ? t('Terbitkan yang pertama') : t('Susun templat')}</LinkButton> : null} /> : <Empty title={t('Tidak ada yang cocok')} body={t('Ubah kata kunci atau pilih status lain.')} action={<Button onClick={() => { setQ(''); setTab('all') }}>{t('Tampilkan semua')}</Button>} />}
        {pages > 1 && <div className="pager"><Button disabled={!p} onClick={() => setPg(p - 1)}>{t('Sebelumnya')}</Button><span>{t('Halaman {0} dari {1}', p + 1, pages)}</span><Button disabled={p >= pages - 1} onClick={() => setPg(p + 1)}>{t('Berikutnya')}</Button></div>}
      </section>
      <div className="two"><Chart creds={mine} /><section className="panel"><h2>{t('Kegiatan terakhir')}</h2><ul className="feed">{!db.audit.length && <li>{t('Belum ada kegiatan.')}</li>}{db.audit.slice(0, 6).map((a) => <li key={a.id}><Icon n={a.ok ? 'check' : 'x'} s={18} /><div><b>{t(a.action)}</b> <code>{a.target}</code><small>{actor(a.actor)}, {dateTime(a.at)}{a.ok ? '' : t(', gagal')}</small></div></li>)}</ul><LinkButton small kind="ghost" icon="scroll" to="/audit">{t('Lihat jejak audit')}</LinkButton></section></div>
      {db.more && <p className="hint">{t('Menampilkan 3.000 kredensial terbaru.')}</p>}
      <StatusDialog act={act} onClose={() => setAct(null)} onDone={async (reason) => { await setStatus(act!.c, act!.s, reason); toast(act!.s === 'revoked' ? t('Kredensial dicabut') : act!.s === 'suspended' ? t('Kredensial ditangguhkan') : t('Kredensial diaktifkan')); setAct(null) }} />
    </Page>
  )
}

export function StatusDialog({ act, onClose, onDone }: { act: { c: Credential; s: Status } | null; onClose: () => void; onDone: (r: string) => Promise<void> }) {
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const verb = act?.s === 'revoked' ? t('Cabut') : act?.s === 'suspended' ? t('Tangguhkan') : t('Aktifkan')
  const close = () => { setReason(''); setErr(''); onClose() }
  return (
    <Dialog open={!!act} onClose={close} title={act?.s === 'revoked' ? t('Cabut kredensial') : act?.s === 'suspended' ? t('Tangguhkan kredensial') : t('Aktifkan kredensial')}>
      {act && <form onSubmit={async (e) => { e.preventDefault(); if (reason.trim().length < 5) return setErr(src('Tulis alasan minimal 5 huruf.')); setBusy(true); try { await onDone(reason.trim()); setReason(''); setErr('') } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
        <p>{tn('{0} milik {1}, {2}.', act.c.title, act.c.subject, <code>{act.c.id}</code>)}</p>
        <p>{act.s === 'revoked' ? t('Pencabutan tidak bisa dibatalkan. Pemeriksa akan langsung melihat status dicabut.') : act.s === 'suspended' ? t('Pemeriksa akan melihat status ditangguhkan sampai kamu mengaktifkannya lagi.') : t('Pemeriksa akan melihat kredensial ini aktif kembali.')}</p>
        <Field label={t('Alasan')} hint={t('Tercatat di riwayat. Jangan tulis data pribadi.')} value={reason} error={err} onChange={(e) => { setReason(e.target.value); setErr('') }} />
        <div className="actions end"><Button onClick={close}>{t('Batal')}</Button><Button type="submit" busy={busy} kind={act.s === 'revoked' ? 'danger' : 'primary'}>{verb}</Button></div></form>}
    </Dialog>
  )
}

function Chart({ creds }: { creds: Credential[] }) {
  const [n, setN] = useState('12')
  const [table, setTable] = useState(false)
  const [hot, setHot] = useState<number | null>(null)
  const data = useMemo(() => Array.from({ length: +n }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (+n - 1 - i))
    const v = creds.filter((c) => { const x = new Date(c.issuedAt); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear() }).length
    return { m: d.toLocaleDateString(locale(), { month: 'short' }), full: d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }), v }
  }), [creds, n, lang])
  const max = Math.max(4, ...data.map((d) => d.v)), top = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0)
  return (
    <section className="panel"><div className="panel-head"><h2>{t('Terbit per bulan')}</h2><Select hideLabel label={t('Rentang')} value={n} onChange={setN} options={[['6', t('{0} bulan', 6)], ['12', t('{0} bulan', 12)]]} /></div>
      {table ? <table className="mini"><thead><tr><th>{t('Bulan')}</th><th>{t('Terbit')}</th></tr></thead><tbody>{data.map((d) => <tr key={d.full}><td>{d.full}</td><td>{d.v}</td></tr>)}</tbody></table>
        : <div className="chart" onPointerLeave={() => setHot(null)}>{data.map((d, i) => <button key={d.full} className="bar" onPointerEnter={() => setHot(i)} onFocus={() => setHot(i)} onBlur={() => setHot(null)}><span className="sr">{t('{0}: {1} kredensial', d.full, d.v)}</span>
          <span className="col" aria-hidden>{(hot === i || (hot === null && i === top)) && <em>{d.v}</em>}<i style={{ height: `${(d.v / max) * 100}%`, animationDelay: i * 30 + 'ms' }} /></span><small aria-hidden>{d.m}</small>{hot === i && <span className="tooltip" aria-hidden>{d.full}<b>{t('{0} terbit', d.v)}</b></span>}</button>)}</div>}
      <Button small kind="ghost" icon={table ? 'motion' : 'template'} onClick={() => setTable(!table)}>{table ? t('Tampilkan grafik') : t('Tampilkan tabel')}</Button></section>
  )
}
