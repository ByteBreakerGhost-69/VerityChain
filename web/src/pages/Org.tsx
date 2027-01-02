import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, message } from '../api'
import { ORG_ROLE, date, type OrgRole } from '../data'
import { useStore } from '../store'
import { Avatar, Button, Dialog, Empty, Field, Page, Select, Setting } from '../ui'
import { live, t, ts } from '../i18n'

type Data = { members: { id: string; name: string; email: string; role: OrgRole }[]; invites: { id: string; email: string; role: OrgRole; expiresAt: string }[]; keys: { kid: string; state: string; createdAt: string; retiredAt: string | null }[] }
const ROLES = live(() => Object.entries(ORG_ROLE()) as [string, string][])

export default function Org() {
  const { space, me, act, toast, reloadMe } = useStore(), base = `/orgs/${space!.org!.id}`
  const [d, setD] = useState<Data | null>(null), [err, setErr] = useState('')
  const [mail, setMail] = useState(''), [role, setRole] = useState('petugas'), [busy, setBusy] = useState(''), [fe, setFe] = useState('')
  const [rot, setRot] = useState(false), [leak, setLeak] = useState('pensiun')
  const load = useCallback(() => api<Data>('GET', base + '/members').then((x) => { setD(x); setErr('') }, (e) => setErr(message(e))), [base])
  useEffect(() => { void load() }, [load])
  const run = async (id: string, fn: () => Promise<unknown>, ok: string) => { setBusy(id); try { await act(fn); toast(ok); await load(); return true } catch (e) { toast(message(e), true); return false } finally { setBusy('') } }
  if (err) return <Empty pose="calm" title={t('Data organisasi belum bisa dibuka')} body={ts(err)} action={<Button kind="primary" onClick={() => void load()}>{t('Coba lagi')}</Button>} />
  if (!d) return <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /></div>
  return (
    <Page title={t('Organisasi')} lead={t('Kelola anggota dan kunci penerbit {0}.', space!.name)}>
      <Setting title={t('Undang anggota')} note={t('Admin mengatur organisasi. Petugas menerbitkan dan mencabut. Auditor hanya membaca.')}>
        {space!.org!.state !== 'terverifikasi' ? <p>{t('Kamu bisa mengundang anggota setelah organisasi ini disetujui.')}</p> : <form className="invite" onSubmit={async (e) => { e.preventDefault(); setFe(''); setBusy('undang'); try { await act(() => api('POST', base + '/members', { email: mail, role })); toast(t('Undangan dikirim')); setMail(''); await load() } catch (x) { setFe(x instanceof ApiError ? x.fields.email ?? x.message : message(x)) } finally { setBusy('') } }}>
          <Field label={t('Surel')} type="email" value={mail} error={fe} onChange={(e) => setMail(e.target.value)} /><Select label={t('Peran')} value={role} onChange={setRole} options={ROLES()} /><Button type="submit" kind="primary" busy={busy === 'undang'}>{t('Kirim undangan')}</Button></form>}</Setting>
      <section className="panel"><h2>{t('Anggota')}</h2><ul className="shares">{d.members.map((m) => <li key={m.id}><Avatar name={m.name} /><div className="grow"><strong>{m.name}{m.id === me!.id && t(' (kamu)')}</strong><small>{m.email}</small></div><div className="member-act"><Select hideLabel label={t('Peran {0}', m.name)} value={m.role} onChange={async (v) => { if (await run(m.id, () => api('POST', `${base}/members/${m.id}/role`, { role: v }), t('Peran diubah')) && m.id === me!.id) void reloadMe() }} options={ROLES()} /><Button busy={busy === m.id} onClick={async () => { if (await run(m.id, () => api('DELETE', `${base}/members/${m.id}`), t('Anggota dikeluarkan')) && m.id === me!.id) void reloadMe() }}>{t('Keluarkan')}</Button></div></li>)}
        {d.invites.map((i) => <li key={i.id} className="off"><div><strong>{i.email}</strong><small>{t('Diundang sebagai {0}, berlaku sampai {1}', ORG_ROLE()[i.role].toLowerCase(), date(i.expiresAt))}</small></div><Button busy={busy === i.id} onClick={() => void run(i.id, () => api('DELETE', `${base}/members/${i.id}`), t('Undangan dibatalkan'))}>{t('Batalkan')}</Button></li>)}</ul></section>
      <section className="panel"><div className="panel-head"><h2>{t('Kunci penerbit')}</h2><Button disabled={!d.keys.length} onClick={() => setRot(true)}>{t('Ganti kunci')}</Button></div>
        {d.keys.length ? <ul className="shares">{d.keys.map((k) => <li key={k.kid} className={k.state === 'aktif' ? '' : 'off'}><div><code>{k.kid}</code><small>{k.state === 'aktif' ? t('Aktif sejak {0}', date(k.createdAt)) : `${k.state === 'bocor' ? t('Ditandai bocor') : t('Dipensiunkan')} ${date(k.retiredAt!)}`}</small></div></li>)}</ul> : <p>{t('Kunci dibuat otomatis setelah organisasi disetujui.')}</p>}</section>
      <Dialog open={rot} onClose={() => setRot(false)} title={t('Ganti kunci penerbit')}><p>{t('Kredensial baru akan memakai kunci baru.')}</p><Select label={t('Alasan')} value={leak} onChange={setLeak} options={[['pensiun', t('Pergantian rutin')], ['bocor', t('Kunci lama mungkin bocor')]]} />
        <p>{leak === 'bocor' ? t('Semua kredensial yang ditandatangani kunci lama akan gagal diperiksa dan harus diterbitkan ulang. Ini tidak bisa dibatalkan.') : t('Kredensial yang sudah terbit tetap sah.')}</p>
        <div className="actions end"><Button onClick={() => setRot(false)}>{t('Batal')}</Button><Button kind={leak === 'bocor' ? 'danger' : 'primary'} busy={busy === 'kunci'} onClick={async () => { if (await run('kunci', () => api('POST', base + '/keys/rotate', { compromised: leak === 'bocor' }), t('Kunci diganti'))) setRot(false) }}>{t('Ganti kunci')}</Button></div></Dialog>
    </Page>
  )
}
