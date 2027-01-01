import { useState } from 'react'
import { useStore } from '../store'
import { dateTime } from '../data'
import { Button, Empty, Field, Page, Select } from '../ui'
import { Icon } from '../pixel/icons'

export default function AuditLog() {
  const { db, toast } = useStore()
  const [q, setQ] = useState('')
  const [a, setA] = useState('semua')
  const [n, setN] = useState(12)
  const acts = [...new Set(db.audit.map((x) => x.action))].sort()
  const rows = db.audit.filter((x) => (a === 'semua' || x.action === a) && (x.actor + x.target + x.id).toLowerCase().includes(q.trim().toLowerCase()))
  const save = () => {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ versi: 1, diekspor: new Date().toISOString(), peristiwa: rows }, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: u, download: 'jejak-audit.json' }).click()
    setTimeout(() => URL.revokeObjectURL(u), 1000); toast('Berkas diunduh')
  }
  return (
    <Page title="Jejak audit" lead="Siapa melakukan apa, dan kapan. Pelaku ditulis dengan kode, bukan nama." action={<Button icon="download" disabled={!rows.length} onClick={save}>Unduh JSON</Button>}>
      <section className="panel"><div className="filters"><div className="grow"><Field label="Cari" placeholder="Pelaku, sasaran, atau nomor" value={q} onChange={(e) => setQ(e.target.value)} /></div><Select label="Tindakan" value={a} onChange={setA} options={[['semua', 'Semua tindakan'], ...acts.map((x) => [x, x] as [string, string])]} /></div>
        {rows.length ? <div className="table-wrap"><table className="cards audit"><thead><tr><th>Waktu</th><th>Pelaku</th><th>Tindakan</th><th>Sasaran</th><th>Hasil</th><th>Nomor</th></tr></thead><tbody key={a}>{rows.slice(0, n).map((x, i) => <tr key={x.id} style={{ animationDelay: Math.min(i, 12) * 20 + 'ms' }}><td>{dateTime(x.at)}</td><td>{x.actor}</td><td>{x.action}</td><td><code>{x.target}</code></td><td><span className={'badge ' + (x.ok ? 'st-active' : 'st-revoked')}><Icon n={x.ok ? 'check' : 'x'} s={12} />{x.ok ? 'Berhasil' : 'Gagal'}</span></td><td><code>{x.id}</code></td></tr>)}</tbody></table></div> : <Empty title="Tidak ada catatan yang cocok" body="Ubah kata kunci atau pilih semua tindakan." action={<Button onClick={() => { setQ(''); setA('semua') }}>Hapus saringan</Button>} />}
        {rows.length > n && <div className="pager"><Button onClick={() => setN(n + 12)}>Tampilkan lebih banyak</Button></div>}</section>
    </Page>
  )
}
