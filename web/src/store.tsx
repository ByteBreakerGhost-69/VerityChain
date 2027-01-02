import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError, message } from './api'
import { ROLE, type Audit, type Credential, type DB, type Issuer, type Me, type OrgRole, type OrgState, type Presentation, type Role, type Status, type Template } from './data'
import { lang, t } from './i18n'

type Toast = { id: number; text: string; bad?: boolean }
/** Satu akun bisa punya beberapa ruang: dompet pribadi, tiap organisasi, dan pengelolaan platform. */
export type Space = { key: string; role: Role; name: string; org?: { id: string; state: OrgState; role: OrgRole } }
type Store = {
  /** undefined: masih memeriksa sesi */
  me: Me | null | undefined
  offline: boolean
  spaces: Space[]
  space: Space | null
  role: Role | null
  setSpace: (key: string) => string
  db: DB
  loading: boolean
  loadError: string
  refresh: () => Promise<void>
  reloadMe: () => Promise<Me | null>
  logout: () => Promise<void>
  /** Jalankan permintaan; jika server meminta konfirmasi kata sandi, tampilkan dialognya lalu ulangi. */
  act: <T>(fn: () => Promise<T>) => Promise<T>
  setStatus: (c: Credential, s: Status, reason: string) => Promise<void>
  ask: { done: (ok: boolean) => void } | null
  toast: (text: string, bad?: boolean) => void
  toasts: Toast[]
}
const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)
const EMPTY: DB = { credentials: [], templates: [], presentations: [], audit: [], issuers: [], more: false }

async function load(s: Space): Promise<DB> {
  if (s.role === 'pemegang') { const w = await api<{ credentials: Credential[]; presentations: Presentation[] }>('GET', '/wallet'); return { ...EMPTY, ...w } }
  if (s.role === 'pengelola') { const [o, a] = await Promise.all([api<{ orgs: Issuer[] }>('GET', '/admin/orgs'), api<{ audit: Audit[] }>('GET', '/admin/audit')]); return { ...EMPTY, issuers: o.orgs, audit: a.audit } }
  const base = `/orgs/${s.org!.id}`, pages = async () => {
    const all: Credential[] = []; let next: string | null = null
    for (let i = 0; i < 6; i++) { const r: { credentials: Credential[]; next: string | null } = await api('GET', `${base}/credentials?limit=500${next ? '&before=' + next : ''}`); all.push(...r.credentials); next = r.next; if (!next) break }
    return { credentials: all, more: !!next }
  }
  const [t, c, a] = await Promise.all([api<{ templates: Template[] }>('GET', `${base}/templates`), pages(), api<{ audit: Audit[] }>('GET', `${base}/audit`)])
  return { ...EMPTY, ...t, ...c, ...a }
}
const recall = () => { try { return localStorage.getItem('vc.ruang') ?? '' } catch { return '' } }
const remember = (k: string) => { try { localStorage.setItem('vc.ruang', k) } catch { /* penyimpanan diblokir */ } }
const spacesOf = (me: Me | null | undefined): Space[] => !me ? [] : [
  { key: 'dompet', role: 'pemegang', name: t('Dompet pribadi') },
  ...me.orgs.map((o): Space => ({ key: 'org:' + o.id, role: 'penerbit', name: o.name, org: { id: o.id, state: o.state, role: o.role } })),
  ...(me.platformAdmin ? [{ key: 'platform', role: 'pengelola', name: t('Pengelolaan platform') } as Space] : []),
]

export function StoreProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const [offline, setOffline] = useState(false)
  const [key, setKey] = useState(recall)
  const [db, setDb] = useState<DB>(EMPTY)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [ask, setAsk] = useState<Store['ask']>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const n = useRef(0), turn = useRef(0)

  const toast = useCallback((text: string, bad?: boolean) => {
    const id = ++n.current
    setToasts((t) => [...t.slice(-2), { id, text, bad }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4800)
  }, [])
  const reloadMe = useCallback(async () => {
    try { const r = await api<{ user: Me | null }>('GET', '/auth/me'); setMe(r.user); setOffline(false); return r.user }
    catch { setOffline(true); setMe((m) => m ?? null); return null }
  }, [])
  useEffect(() => { void reloadMe() }, [reloadMe])

  const spaces = useMemo(() => spacesOf(me), [me, lang])
  const space = spaces.find((s) => s.key === key) ?? spaces.find((s) => s.org) ?? spaces[0] ?? null
  const current = useRef(space); current.current = space

  const refresh = useCallback(async () => {
    const s = current.current, mine = ++turn.current
    if (!s) return
    try { const d = await load(s); if (mine === turn.current) { setDb(d); setLoadError('') } }
    catch (e) { if (mine !== turn.current) return; if (e instanceof ApiError && e.status === 401) { setMe(null); toast(t('Sesimu sudah berakhir. Masuk lagi untuk melanjutkan.'), true) } else setLoadError(message(e)) }
    finally { if (mine === turn.current) setLoading(false) }
  }, [toast])
  useEffect(() => { setDb(EMPTY); setLoadError(''); turn.current++; if (space) { setLoading(true); void refresh() } else setLoading(false) }, [space?.key, me?.id, refresh]) // eslint-disable-line
  // Sidik baru dicatat berkala di server; segarkan sampai semuanya tercatat
  const waiting = db.credentials.some((c) => !c.anchored)
  useEffect(() => {
    if (!waiting) return
    const id = setInterval(() => { if (!document.hidden) void refresh() }, 9000)
    return () => clearInterval(id)
  }, [waiting, refresh])

  // Pencatatan blockchain dan perubahan dari orang lain datang lebih jarang: segarkan tiap menit dan saat tab dibuka lagi
  useEffect(() => {
    const go = () => { if (!document.hidden && current.current) void refresh() }
    const id = setInterval(go, 60_000)
    document.addEventListener('visibilitychange', go)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', go) }
  }, [refresh])

  const value = useMemo<Store>(() => {
    const act: Store['act'] = async (fn) => {
      try { return await fn() }
      catch (e) {
        if (!(e instanceof ApiError) || e.code !== 'perlu_konfirmasi') throw e
        const ok = await new Promise<boolean>((done) => setAsk({ done }))
        setAsk(null)
        if (!ok) throw new ApiError(0, 'batal', t('Dibatalkan. Tidak ada yang berubah.'))
        return fn()
      }
    }
    return {
      me, offline, spaces, space, role: space?.role ?? null, db, loading, loadError, refresh, reloadMe, act, ask, toast, toasts,
      setSpace: (k) => { remember(k); setKey(k); return ROLE()[spaces.find((s) => s.key === k)?.role ?? 'pemegang'].home },
      logout: async () => { try { await api('POST', '/auth/logout'); sessionStorage.clear(); setMe(null) } catch (e) { toast(message(e), true) } },
      setStatus: async (c, s, reason) => {
        const next = await act(() => api<Credential>('POST', `/orgs/${space!.org!.id}/credentials/${c.id}/status`, { status: s, reason }))
        setDb((d) => ({ ...d, credentials: d.credentials.map((x) => (x.id === c.id ? next : x)) }))
        void refresh()
      },
    }
  }, [me, offline, spaces, space, db, loading, loadError, refresh, reloadMe, ask, toast, toasts])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
