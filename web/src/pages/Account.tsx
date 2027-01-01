import { useCallback, useEffect, useState } from 'react'
import { api, message } from '../api'
import { dateTime } from '../data'
import { go } from '../router'
import { useStore } from '../store'
import { Button, Page } from '../ui'

type S = { id: string; agent: string; lastSeenAt: string; current: boolean }
const device = (a: string) => `${/Edg\//.test(a) ? 'Edge' : /Firefox\//.test(a) ? 'Firefox' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : 'Peramban lain'} di ${/Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iOS' : /Windows/.test(a) ? 'Windows' : /Mac OS/.test(a) ? 'macOS' : /Linux/.test(a) ? 'Linux' : 'perangkat tidak dikenal'}`
export default function Account() {
  const { me, toast, logout } = useStore(), [list, setList] = useState<S[] | null>(null)
  const load = useCallback(() => api<{ sessions: S[] }>('GET', '/auth/sessions').then((r) => setList(r.sessions), (e) => toast(message(e), true)), [toast])
  useEffect(() => { void load() }, [load])
  return (
    <Page title="Akun" lead={`${me!.name}, ${me!.email}`} action={<Button icon="exit" onClick={() => void logout().then(() => go('/'))}>Keluar</Button>}>
      <section className="panel"><h2>Perangkat yang masuk</h2><ul className="shares">{list?.map((s) => <li key={s.id}><div><strong>{device(s.agent)}{s.current && ' (perangkat ini)'}</strong><small>Terakhir aktif {dateTime(s.lastSeenAt)}</small></div>{!s.current && <Button onClick={async () => { try { await api('DELETE', '/auth/sessions/' + s.id); toast('Perangkat dikeluarkan') } catch (e) { toast(message(e), true) } void load() }}>Keluarkan</Button>}</li>)}</ul><p className="hint">Kalau ada yang tidak kamu kenal, keluarkan lalu ganti kata sandimu.</p></section>
      <section className="panel"><h2>Menerbitkan kredensial?</h2><p>Ajukan organisasimu. Setelah ditinjau, kamu bisa membuat templat dan menerbitkan.</p><div className="actions"><Button kind="primary" onClick={() => go('/organisasi-baru')}>Ajukan organisasi</Button></div></section>
    </Page>
  )
}
