import { useMemo, useState } from 'react'
import { Link } from '../router'
import { useStore } from '../store'
import { message } from '../api'
import { ORG_STATE, STATUS, date, dateTime, statusOf, type Credential, type Status } from '../data'
import { Badge, Button, Dialog, Empty, Field, LinkButton, Page, Select, StatusIcon } from '../ui'
import { Count } from '../motion'
import { Icon } from '../pixel/icons'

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
    <Page title="Ringkasan" lead={`Semua kredensial yang diterbitkan ${space!.name}.`} art={{ hue: 'coral', pose: 'idle' }} action={staff && state === 'terverifikasi' ? <LinkButton to="/terbitkan" kind="primary" icon="stamp">Terbitkan kredensial</LinkButton> : null}>
      {state !== 'terverifikasi' && <p className={`notice ${state === 'ditinjau' ? 'st-suspended' : 'st-revoked'}`}><b>{ORG_STATE[state]}.</b>{state === 'ditinjau' ? 'Kamu sudah bisa menyusun templat. Penerbitan terbuka setelah organisasi disetujui, dan hasilnya dikirim lewat surel.' : 'Organisasi ini tidak bisa menerbitkan. Hubungi pengelola platform untuk keterangan.'}</p>}
      <div className="cabinet" role="group" aria-label="Saring menurut status">
        {ALL.map((s) => <button key={s} className={'drawer' + (s === 'all' ? '' : ' st-' + s)} aria-pressed={tab === s} onClick={() => { setTab(s); setPg(0) }}>
          <b><Count n={count(s)} /></b><span>{s !== 'all' && <Icon n={StatusIcon[s]} s={18} />}{s === 'all' ? 'Semua' : STATUS[s]}</span></button>)}
      </div>
      <section className="panel">
        <div className="filters"><div className="grow"><Field label="Cari" placeholder="Nama, jenis, atau kode" value={q} onChange={(e) => { setQ(e.target.value); setPg(0) }} /></div>
          <Select label="Urutkan" value={sort} onChange={setSort} options={[['baru', 'Terbaru'], ['lama', 'Terlama'], ['nama', 'Nama']]} /></div>
        {rows.length ? <div className="table-wrap"><table className="cards"><thead><tr><th>Penerima</th><th>Jenis</th><th>Terbit</th><th>Status</th><th><span className="sr">Tindakan</span></th></tr></thead>
          <tbody key={tab + p + sort}>{rows.slice(p * PER, p * PER + PER).map((c, i) => { const s = statusOf(c); return <tr key={c.id} style={{ animationDelay: i * 25 + 'ms' }}><td><Link to={'/kredensial/' + c.id} className="rowlink">{c.subject}</Link><code>{c.id}</code></td><td>{c.title}</td><td>{date(c.issuedAt)}</td><td><Badge s={s} /></td>
            <td className="row-act">{!staff ? null : <>{s === 'active' && <Button kind="ghost" onClick={() => setAct({ c, s: 'suspended' })} aria-label={`Tangguhkan ${c.id}`}>Tangguhkan</Button>}{s === 'suspended' && <Button kind="ghost" onClick={() => setAct({ c, s: 'active' })} aria-label={`Aktifkan ${c.id}`}>Aktifkan</Button>}{(s === 'active' || s === 'suspended') && <Button kind="ghost" onClick={() => setAct({ c, s: 'revoked' })} aria-label={`Cabut ${c.id}`}>Cabut</Button>}</>}</td></tr> })}</tbody></table></div>
          : !mine.length ? <Empty pose="write" title="Belum ada kredensial" body={db.templates.length ? 'Kredensial yang kamu terbitkan akan muncul di sini.' : 'Mulai dengan menyusun templat: klaim apa saja yang ada di dalam kredensialmu.'} action={staff ? <LinkButton kind="primary" to={db.templates.length ? '/terbitkan' : '/templat'}>{db.templates.length ? 'Terbitkan yang pertama' : 'Susun templat'}</LinkButton> : null} /> : <Empty title="Tidak ada yang cocok" body="Ubah kata kunci atau pilih status lain." action={<Button onClick={() => { setQ(''); setTab('all') }}>Tampilkan semua</Button>} />}
        {pages > 1 && <div className="pager"><Button disabled={!p} onClick={() => setPg(p - 1)}>Sebelumnya</Button><span>Halaman {p + 1} dari {pages}</span><Button disabled={p >= pages - 1} onClick={() => setPg(p + 1)}>Berikutnya</Button></div>}
      </section>
      <div className="two"><Chart creds={mine} /><section className="panel"><h2>Kegiatan terakhir</h2><ul className="feed">{!db.audit.length && <li>Belum ada kegiatan.</li>}{db.audit.slice(0, 6).map((a) => <li key={a.id}><Icon n={a.ok ? 'check' : 'x'} s={18} /><div><b>{a.action}</b> <code>{a.target}</code><small>{a.actor}, {dateTime(a.at)}{a.ok ? '' : ', gagal'}</small></div></li>)}</ul><Link to="/audit" className="textlink">Lihat jejak audit</Link></section></div>
      {db.more && <p className="hint">Menampilkan 3.000 kredensial terbaru.</p>}
      <StatusDialog act={act} onClose={() => setAct(null)} onDone={async (reason) => { await setStatus(act!.c, act!.s, reason); toast(act!.s === 'revoked' ? 'Kredensial dicabut' : act!.s === 'suspended' ? 'Kredensial ditangguhkan' : 'Kredensial diaktifkan'); setAct(null) }} />
    </Page>
  )
}

export function StatusDialog({ act, onClose, onDone }: { act: { c: Credential; s: Status } | null; onClose: () => void; onDone: (r: string) => Promise<void> }) {
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const verb = act?.s === 'revoked' ? 'Cabut' : act?.s === 'suspended' ? 'Tangguhkan' : 'Aktifkan'
  const close = () => { setReason(''); setErr(''); onClose() }
  return (
    <Dialog open={!!act} onClose={close} title={`${verb} kredensial`}>
      {act && <form onSubmit={async (e) => { e.preventDefault(); if (reason.trim().length < 5) return setErr('Tulis alasan minimal 5 huruf.'); setBusy(true); try { await onDone(reason.trim()); setReason(''); setErr('') } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
        <p>{act.c.title} milik {act.c.subject}, <code>{act.c.id}</code>.</p>
        <p>{act.s === 'revoked' ? 'Pencabutan tidak bisa dibatalkan. Pemeriksa akan langsung melihat status dicabut.' : act.s === 'suspended' ? 'Pemeriksa akan melihat status ditangguhkan sampai kamu mengaktifkannya lagi.' : 'Pemeriksa akan melihat kredensial ini aktif kembali.'}</p>
        <Field label="Alasan" hint="Tercatat di riwayat. Jangan tulis data pribadi." value={reason} error={err} onChange={(e) => { setReason(e.target.value); setErr('') }} />
        <div className="actions end"><Button onClick={close}>Batal</Button><Button type="submit" busy={busy} kind={act.s === 'revoked' ? 'danger' : 'primary'}>{verb}</Button></div></form>}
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
    return { m: d.toLocaleDateString('id-ID', { month: 'short' }), full: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }), v }
  }), [creds, n])
  const max = Math.max(4, ...data.map((d) => d.v)), top = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0)
  return (
    <section className="panel"><div className="panel-head"><h2>Terbit per bulan</h2><Select hideLabel label="Rentang" value={n} onChange={setN} options={[['6', '6 bulan'], ['12', '12 bulan']]} /></div>
      {table ? <table className="mini"><thead><tr><th>Bulan</th><th>Terbit</th></tr></thead><tbody>{data.map((d) => <tr key={d.full}><td>{d.full}</td><td>{d.v}</td></tr>)}</tbody></table>
        : <div className="chart" onPointerLeave={() => setHot(null)}>{data.map((d, i) => <button key={d.full} className="bar" aria-label={`${d.full}: ${d.v} kredensial`} onPointerEnter={() => setHot(i)} onFocus={() => setHot(i)} onBlur={() => setHot(null)}>
          <span className="col">{(hot === i || (hot === null && i === top)) && <em>{d.v}</em>}<i style={{ height: `${(d.v / max) * 100}%`, animationDelay: i * 30 + 'ms' }} /></span><small>{d.m}</small>{hot === i && <span className="tooltip">{d.full}<b>{d.v} terbit</b></span>}</button>)}</div>}
      <button className="textlink" onClick={() => setTable(!table)}>{table ? 'Tampilkan grafik' : 'Tampilkan tabel'}</button></section>
  )
}
