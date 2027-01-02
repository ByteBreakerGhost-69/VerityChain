import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, message } from '../api'
import { dateTime } from '../data'
import { go } from '../router'
import { useStore } from '../store'
import { forget } from '../perangkat'
import { Avatar, Button, Dialog, Field, Page, Setting } from '../ui'
import { DataPribadi, DuaLangkah } from './Keamanan'
import { t, ts } from '../i18n'

type S = { id: string; agent: string; lastSeenAt: string; current: boolean }
const device = (a: string) => t('{0} di {1}', /Edg\//.test(a) ? 'Edge' : /Firefox\//.test(a) ? 'Firefox' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : t('Peramban lain'), /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iOS' : /Windows/.test(a) ? 'Windows' : /Mac OS/.test(a) ? 'macOS' : /Linux/.test(a) ? 'Linux' : t('perangkat tidak dikenal'))
export default function Account() {
  const { me, toast, logout } = useStore(), [list, setList] = useState<S[] | null>(null)
  const load = useCallback(() => api<{ sessions: S[] }>('GET', '/auth/sessions').then((r) => setList(r.sessions), (e) => toast(message(e), true)), [toast])
  useEffect(() => { void load() }, [load])
  return (
    <Page title={t('Akun')} mark={<Avatar big name={me!.name} />} lead={`${me!.name}, ${me!.email}`} action={<Button icon="exit" onClick={() => void logout().then(() => go('/'))}>{t('Keluar')}</Button>}>
      <Setting title={t('Perangkat yang masuk')} note={t('Kalau ada yang tidak kamu kenal, keluarkan lalu ganti kata sandimu.')}><ul className="shares">{list?.map((s) => <li key={s.id}><div><strong>{device(s.agent)}{s.current && t(' (perangkat ini)')}</strong><small>{t('Terakhir aktif {0}', dateTime(s.lastSeenAt))}</small></div>{!s.current && <Button small onClick={async () => { try { await api('DELETE', '/auth/sessions/' + s.id); toast(t('Perangkat dikeluarkan')) } catch (e) { toast(message(e), true) } void load() }}>{t('Keluarkan')}</Button>}</li>)}</ul></Setting>
      <Sandi onDone={load} />
      <DuaLangkah />
      <DataPribadi />
      <Setting title={t('Menerbitkan kredensial?')} note={t('Ajukan organisasimu. Setelah ditinjau, kamu bisa membuat templat dan menerbitkan.')}><div className="actions"><Button icon="building" onClick={() => go('/organisasi-baru')}>{t('Ajukan organisasi')}</Button></div></Setting>
      <Hapus />
    </Page>
  )
}

function Sandi({ onDone }: { onDone: () => void }) {
  const { toast } = useStore(), [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false)
  return <Setting title={t('Ganti kata sandi')} note={t('Setelah diganti, semua perangkat akan dikeluarkan.')}><form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr({}); try { await api('POST', '/auth/password', { current: a, password: b }); setA(''); setB(''); toast(t('Kata sandi diganti. Perangkat lain sudah dikeluarkan.')); onDone() } catch (x) { setErr(x instanceof ApiError && x.fields.password ? x.fields : { current: message(x) }) } finally { setBusy(false) } }}>
    <div className="grid2"><Field label={t('Kata sandi sekarang')} type="password" autoComplete="current-password" required value={a} error={err.current} onChange={(e) => setA(e.target.value)} /><Field label={t('Kata sandi baru')} type="password" autoComplete="new-password" required hint={t('Minimal 10 karakter.')} value={b} error={err.password} onChange={(e) => setB(e.target.value)} /></div>
    <div className="actions"><Button type="submit" busy={busy}>{t('Ganti kata sandi')}</Button></div></form></Setting>
}
function Hapus() {
  const { me, act, toast, reloadMe } = useStore(), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  return <Setting title={t('Hapus akun')} note={t('Akun, sesi, dan semua kode yang sedang kamu bagikan dihapus. Kredensial tetap tercatat di penerbitnya.')}><div className="actions"><Button kind="danger" onClick={() => setOpen(true)}>{t('Hapus akun')}</Button></div>
    <Dialog open={open} onClose={() => setOpen(false)} title={t('Hapus akun ini?')}><p>{t('Tindakan ini tidak bisa dibatalkan. Kalau nanti kamu mendaftar lagi dengan surel yang sama, kredensialmu muncul kembali.')}</p>{err && <p className="errbox" role="alert">{ts(err)}</p>}
      <div className="actions end"><Button onClick={() => setOpen(false)}>{t('Batal')}</Button><Button kind="danger" busy={busy} onClick={async () => { setBusy(true); setErr(''); try { await act(() => api('POST', '/auth/delete')); await forget(me!.id); setOpen(false); go('/'); await reloadMe(); toast(t('Akunmu sudah dihapus')) } catch (e) { setErr(message(e)) } finally { setBusy(false) } }}>{t('Ya, hapus akun')}</Button></div></Dialog></Setting>
}
