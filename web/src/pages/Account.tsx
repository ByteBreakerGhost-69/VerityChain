import { useCallback, useEffect, useState } from 'react'
import { api, message } from '../api'
import { dateTime } from '../data'
import { go } from '../router'
import { useStore } from '../store'
import { Button, Page } from '../ui'
import { t } from '../i18n'

type S = { id: string; agent: string; lastSeenAt: string; current: boolean }
const device = (a: string) => t('{0} di {1}', /Edg\//.test(a) ? 'Edge' : /Firefox\//.test(a) ? 'Firefox' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : t('Peramban lain'), /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iOS' : /Windows/.test(a) ? 'Windows' : /Mac OS/.test(a) ? 'macOS' : /Linux/.test(a) ? 'Linux' : t('perangkat tidak dikenal'))
export default function Account() {
  const { me, toast, logout } = useStore(), [list, setList] = useState<S[] | null>(null)
  const load = useCallback(() => api<{ sessions: S[] }>('GET', '/auth/sessions').then((r) => setList(r.sessions), (e) => toast(message(e), true)), [toast])
  useEffect(() => { void load() }, [load])
  return (
    <Page title={t('Akun')} lead={`${me!.name}, ${me!.email}`} action={<Button icon="exit" onClick={() => void logout().then(() => go('/'))}>{t('Keluar')}</Button>}>
      <section className="panel"><h2>{t('Perangkat yang masuk')}</h2><ul className="shares">{list?.map((s) => <li key={s.id}><div><strong>{device(s.agent)}{s.current && t(' (perangkat ini)')}</strong><small>{t('Terakhir aktif {0}', dateTime(s.lastSeenAt))}</small></div>{!s.current && <Button onClick={async () => { try { await api('DELETE', '/auth/sessions/' + s.id); toast(t('Perangkat dikeluarkan')) } catch (e) { toast(message(e), true) } void load() }}>{t('Keluarkan')}</Button>}</li>)}</ul><p className="hint">{t('Kalau ada yang tidak kamu kenal, keluarkan lalu ganti kata sandimu.')}</p></section>
      <section className="panel"><h2>{t('Menerbitkan kredensial?')}</h2><p>{t('Ajukan organisasimu. Setelah ditinjau, kamu bisa membuat templat dan menerbitkan.')}</p><div className="actions"><Button kind="primary" onClick={() => go('/organisasi-baru')}>{t('Ajukan organisasi')}</Button></div></section>
    </Page>
  )
}
