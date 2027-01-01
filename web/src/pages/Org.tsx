import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, message } from '../api'
import { ORG_ROLE, date, type OrgRole } from '../data'
import { useStore } from '../store'
import { Button, Dialog, Empty, Field, Page, Select } from '../ui'

type Data = { members: { id: string; name: string; email: string; role: OrgRole }[]; invites: { id: string; email: string; role: OrgRole; expiresAt: string }[]; keys: { kid: string; state: string; createdAt: string; retiredAt: string | null }[] }
const ROLES = Object.entries(ORG_ROLE) as [string, string][]

export default function Org() {
  const { space, me, act, toast, reloadMe } = useStore(), base = `/orgs/${space!.org!.id}`
  const [d, setD] = useState<Data | null>(null), [err, setErr] = useState('')
  const [mail, setMail] = useState(''), [role, setRole] = useState('petugas'), [busy, setBusy] = useState(''), [fe, setFe] = useState('')
  const [rot, setRot] = useState(false), [leak, setLeak] = useState('pensiun')
  const load = useCallback(() => api<Data>('GET', base + '/members').then((x) => { setD(x); setErr('') }, (e) => setErr(message(e))), [base])
  useEffect(() => { void load() }, [load])
  const run = async (id: string, fn: () => Promise<unknown>, ok: string) => { setBusy(id); try { await act(fn); toast(ok); await load(); return true } catch (e) { toast(message(e), true); return false } finally { setBusy('') } }
  if (err) return <Empty pose="calm" title="Data organisasi belum bisa dibuka" body={err} action={<Button kind="primary" onClick={() => void load()}>Coba lagi</Button>} />
  if (!d) return <div className="skeleton" role="status"><span className="sr">Memuat</span><i /><i /></div>
  return (
    <Page title="Organisasi" lead={`Kelola anggota dan kunci penerbit ${space!.name}.`}>
      <section className="panel"><h2>Undang anggota</h2>
        <form className="invite" onSubmit={async (e) => { e.preventDefault(); setFe(''); setBusy('undang'); try { await act(() => api('POST', base + '/members', { email: mail, role })); toast('Undangan dikirim'); setMail(''); await load() } catch (x) { setFe(x instanceof ApiError ? x.fields.email ?? x.message : message(x)) } finally { setBusy('') } }}>
          <Field label="Surel" type="email" value={mail} error={fe} onChange={(e) => setMail(e.target.value)} /><Select label="Peran" value={role} onChange={setRole} options={ROLES} /><Button type="submit" kind="primary" busy={busy === 'undang'}>Kirim undangan</Button></form>
        <p className="hint">Admin mengatur organisasi. Petugas menerbitkan dan mencabut. Auditor hanya membaca.</p></section>
      <section className="panel"><h2>Anggota</h2><ul className="shares">{d.members.map((m) => <li key={m.id}><div><strong>{m.name}{m.id === me!.id && ' (kamu)'}</strong><small>{m.email}</small></div><div className="member-act"><Select hideLabel label={`Peran ${m.name}`} value={m.role} onChange={async (v) => { if (await run(m.id, () => api('POST', `${base}/members/${m.id}/role`, { role: v }), 'Peran diubah') && m.id === me!.id) void reloadMe() }} options={ROLES} /><Button busy={busy === m.id} onClick={async () => { if (await run(m.id, () => api('DELETE', `${base}/members/${m.id}`), 'Anggota dikeluarkan') && m.id === me!.id) void reloadMe() }}>Keluarkan</Button></div></li>)}
        {d.invites.map((i) => <li key={i.id} className="off"><div><strong>{i.email}</strong><small>Diundang sebagai {ORG_ROLE[i.role].toLowerCase()}, berlaku sampai {date(i.expiresAt)}</small></div><Button busy={busy === i.id} onClick={() => void run(i.id, () => api('DELETE', `${base}/members/${i.id}`), 'Undangan dibatalkan')}>Batalkan</Button></li>)}</ul></section>
      <section className="panel"><div className="panel-head"><h2>Kunci penerbit</h2><Button disabled={!d.keys.length} onClick={() => setRot(true)}>Ganti kunci</Button></div>
        {d.keys.length ? <ul className="shares">{d.keys.map((k) => <li key={k.kid} className={k.state === 'aktif' ? '' : 'off'}><div><code>{k.kid}</code><small>{k.state === 'aktif' ? `Aktif sejak ${date(k.createdAt)}` : `${k.state === 'bocor' ? 'Ditandai bocor' : 'Dipensiunkan'} ${date(k.retiredAt!)}`}</small></div></li>)}</ul> : <p>Kunci dibuat otomatis setelah organisasi disetujui.</p>}</section>
      <Dialog open={rot} onClose={() => setRot(false)} title="Ganti kunci penerbit"><p>Kredensial baru akan memakai kunci baru.</p><Select label="Alasan" value={leak} onChange={setLeak} options={[['pensiun', 'Pergantian rutin'], ['bocor', 'Kunci lama mungkin bocor']]} />
        <p>{leak === 'bocor' ? 'Semua kredensial yang ditandatangani kunci lama akan gagal diperiksa dan harus diterbitkan ulang. Ini tidak bisa dibatalkan.' : 'Kredensial yang sudah terbit tetap sah.'}</p>
        <div className="actions end"><Button onClick={() => setRot(false)}>Batal</Button><Button kind={leak === 'bocor' ? 'danger' : 'primary'} busy={busy === 'kunci'} onClick={async () => { if (await run('kunci', () => api('POST', base + '/keys/rotate', { compromised: leak === 'bocor' }), 'Kunci diganti')) setRot(false) }}>Ganti kunci</Button></div></Dialog>
    </Page>
  )
}
