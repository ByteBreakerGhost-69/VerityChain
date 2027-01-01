import { useState } from 'react'
import { api, message } from '../api'
import { ORG_STATE, date, type Issuer } from '../data'
import { Seal, hueOf } from '../pixel/art'
import { useStore } from '../store'
import { Button, Dialog, Empty, Field, Page } from '../ui'

type To = 'terverifikasi' | 'ditolak' | 'dibekukan'
const VERB: Record<To, [string, string]> = {
  terverifikasi: ['Setujui', 'Kunci tanda tangan dibuat dan organisasi ini langsung bisa menerbitkan. Pastikan kamu sudah memeriksa identitas dan kewenangannya di luar aplikasi ini.'],
  ditolak: ['Tolak', 'Pengaju menerima alasanmu lewat surel.'], dibekukan: ['Bekukan', 'Organisasi ini tidak bisa menerbitkan, dan status semua kredensialnya menjadi belum bisa dipastikan.'],
}
export default function Admin() {
  const { db, me, act, refresh, toast } = useStore()
  const [ask, setAsk] = useState<{ o: Issuer; to: To } | null>(null), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const close = () => { setAsk(null); setWhy(''); setErr('') }
  const B = ({ o, to, kind }: { o: Issuer; to: To; kind?: 'primary' }) => <Button kind={kind} onClick={() => setAsk({ o, to })}>{o.state === 'dibekukan' ? 'Aktifkan lagi' : VERB[to][0]}</Button>
  return (
    <Page title="Pengelolaan" lead="Tinjau penerbit tanpa melihat isi kredensial siapa pun.">
      <section className="panel"><h2>Penerbit</h2>{db.issuers.length ? <ul className="issuers">{db.issuers.map((o) => <li key={o.id}><span className={`mark hue-${hueOf(o.name)}`}><Seal seed={o.name} size={42} /></span>
        <div><strong>{o.name}</strong><span>{ORG_STATE[o.state]}, {o.issued} kredensial</span><small>{o.contact}, {o.contactEmail}{o.website && <>, <a className="textlink" href={o.website} target="_blank" rel="noreferrer noopener">{new URL(o.website).host}</a></>}</small><small>{o.key ? <>Kunci <code>{o.key}</code></> : `Diajukan ${date(o.createdAt)}`}{o.reviewAt && o.state === 'terverifikasi' && `, tinjau ulang ${date(o.reviewAt)}`}</small></div>
        <div className="actions">{o.state === 'ditinjau' && <><B o={o} to="ditolak" />{o.contactEmail === me!.email ? <small>Perlu pengelola lain</small> : <B o={o} to="terverifikasi" kind="primary" />}</>}{o.state === 'terverifikasi' && <B o={o} to="dibekukan" />}{(o.state === 'dibekukan' || o.state === 'ditolak') && <B o={o} to="terverifikasi" />}</div></li>)}</ul> : <Empty title="Belum ada pengajuan" body="Organisasi yang mendaftar akan muncul di sini untuk ditinjau." />}</section>
      <Dialog open={!!ask} onClose={close} title={ask ? `${VERB[ask.to][0]} ${ask.o.name}` : ''}>{ask && <form onSubmit={async (e) => { e.preventDefault(); if (why.trim().length < 5) return setErr('Tulis alasan minimal 5 huruf.'); setBusy(true); try { await act(() => api('POST', `/admin/orgs/${ask.o.id}/state`, { state: ask.to, reason: why.trim() })); await refresh(); toast('Status penerbit diperbarui'); close() } catch (x) { setErr(message(x)) } finally { setBusy(false) } }}>
        <p>{VERB[ask.to][1]}</p><Field label="Alasan" hint="Dikirim ke pengaju dan tercatat di jejak audit." value={why} error={err} onChange={(e) => { setWhy(e.target.value); setErr('') }} />
        <div className="actions end"><Button onClick={close}>Batal</Button><Button type="submit" busy={busy} kind={ask.to === 'terverifikasi' ? 'primary' : 'danger'}>{VERB[ask.to][0]}</Button></div></form>}</Dialog>
    </Page>
  )
}
