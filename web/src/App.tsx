import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, go, scrollTarget, useRoute } from './router'
import { Bursts, Guard, useThumb, useTilt } from './motion'
import { useStore } from './store'
import { ORG_ROLE, ROLE, type OrgRole, type Role } from './data'
import { Icon, type IconName } from './pixel/icons'
import { Ghost, type Pose } from './pixel/ghost'
import { Dissolve } from './pixel/art'
import { Avatar, Button, ConfirmPassword, Dialog, Empty, Select, Toasts } from './ui'
import { Landing } from './pages/Landing'
import { AcceptInvite, ConfirmEmail, NewOrg, ResetPassword, SignIn } from './pages/SignIn'
import { Brand, LangMenu, LookMenu, SiteLayout, isPublic } from './site'
import { api, message } from './api'
import { live, t, tn, ts } from './i18n'
/** Muat halaman sesuai kebutuhan; jaringan ponsel yang putus sesaat dicoba sekali lagi. */
const loaders = {
  Issuer: () => import('./pages/Issuer'), Issue: () => import('./pages/Issue'), Templates: () => import('./pages/Templates'), Wallet: () => import('./pages/Wallet'),
  Detail: () => import('./pages/Detail'), Verify: () => import('./pages/Verify'), Audit: () => import('./pages/Audit'), Admin: () => import('./pages/Admin'), Org: () => import('./pages/Org'), Account: () => import('./pages/Account'),
  Jawab: () => import('./pages/Jawab'), Kontak: () => import('./pages/Kontak'), Dukung: () => import('./pages/Dukung'), Hukum: () => import('./pages/Hukum'),
}
const again = <T,>(f: () => Promise<T>) => f().catch(() => new Promise<T>((ok, no) => setTimeout(() => f().then(ok, no), 900)))
const Issuer = lazy(() => again(loaders.Issuer)), Issue = lazy(() => again(loaders.Issue)), Templates = lazy(() => again(loaders.Templates)), Wallet = lazy(() => again(loaders.Wallet))
const Detail = lazy(() => again(loaders.Detail)), Verify = lazy(() => again(loaders.Verify)), AuditLog = lazy(() => again(loaders.Audit)), Admin = lazy(() => again(loaders.Admin)), Org = lazy(() => again(loaders.Org)), Account = lazy(() => again(loaders.Account))
const Jawab = lazy(() => again(loaders.Jawab)), Kontak = lazy(() => again(loaders.Kontak)), Dukung = lazy(() => again(loaders.Dukung)), Hukum = lazy(() => again(loaders.Hukum))
/** Siapkan halaman lain saat peramban senggang supaya perpindahan terasa seketika. */
function preload() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  setTimeout(() => Object.values(loaders).forEach((f) => void f().catch(() => {})), 1800)
}

type Nav = { to: string; label: string; icon: IconName; roles: Role[] | null; org?: OrgRole[]; tip: string; pose: Pose }
const NAV = live((): Nav[] => [
  { to: '/penerbit', label: t('Ringkasan'), icon: 'building', roles: ['penerbit'], pose: 'idle', tip: t('Pilih salah satu kotak status untuk menyaring daftar di bawahnya.') },
  { to: '/terbitkan', label: t('Terbitkan'), icon: 'stamp', roles: ['penerbit'], org: ['admin', 'petugas'], pose: 'write', tip: t('Draf bertahan selama tab ini terbuka, lalu hilang demi privasi penerimanya.') },
  { to: '/templat', label: t('Templat'), icon: 'template', roles: ['penerbit'], pose: 'point', tip: t('Tandai klaim sensitif supaya pemegang menyembunyikannya sejak awal.') },
  { to: '/dompet', label: t('Dompet'), icon: 'wallet', roles: ['pemegang'], pose: 'carry', tip: t('Buka satu kredensial untuk memilih klaim mana yang mau kamu bagikan.') },
  { to: '/verifikasi', label: t('Verifikasi'), icon: 'search', roles: null, pose: 'search', tip: t('Aku cuma mengantar kodenya. Hasilnya datang dari tanda tangan dan status penerbit.') },
  { to: '/audit', label: t('Jejak audit'), icon: 'scroll', roles: ['penerbit', 'pengelola'], pose: 'idle', tip: t('Catatan ini hanya bisa dibaca. Isi klaim tidak pernah masuk ke sini.') },
  { to: '/organisasi', label: t('Organisasi'), icon: 'tools', roles: ['penerbit'], org: ['admin'], pose: 'idle', tip: t('Beri setiap orang peran sekecil mungkin yang cukup untuk tugasnya.') },
  { to: '/admin', label: t('Pengelolaan'), icon: 'tools', roles: ['pengelola'], pose: 'calm', tip: t('Kamu hanya melihat data pendukung, bukan isi kredensial pengguna.') },
])

export function App() {
  const { path, query } = useRoute()
  const { space } = useStore()
  const first = useRef(true)
  useTilt()
  useEffect(preload, [])
  useLayoutEffect(() => { scrollTo(0, scrollTarget()) }, [path])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const id = setTimeout(() => {
      // Pindahkan fokus ke judul untuk pembaca layar, tetapi jangan rebut dari orang yang sudah mulai mengisi
      if (!document.activeElement?.matches('input, textarea, select, dialog *')) document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    }, 30)
    return () => clearTimeout(id)
  }, [path])
  // Judul tab mengikuti judul halamannya, dalam bahasa yang sedang dipakai
  useEffect(() => { const id = setTimeout(() => { const h = path === '/' ? '' : document.querySelector('h1 .sr, h1')?.textContent?.trim().replace(/\.$/, ''); document.title = h ? `${h} | VerityChain` : 'VerityChain' }, 60); return () => clearTimeout(id) })
  let body: ReactNode
  if (path === '/') body = <Landing />
  else if (path === '/masuk') body = <SignIn />
  else if (path === '/konfirmasi-surel') body = <ConfirmEmail />
  else if (path === '/atur-sandi') body = <ResetPassword />
  else if (path === '/undangan') body = <AcceptInvite />
  else if (path === '/organisasi-baru') body = <NewOrg />
  else {
    const cred = path.match(/^\/kredensial\/([\w-]+)$/), Frame = isPublic(path) ? SiteLayout : Shell
    body = (
      <Frame path={path}>
        <Guard key={isPublic(path) ? path : path + space?.key} fallback={(retry) => <Empty pose="calm" title={t('Halaman gagal dimuat')} body={t('Koneksimu mungkin terputus. Datamu aman, coba muat lagi.')} action={<><Button kind="primary" onClick={retry}>{t('Coba lagi')}</Button><Button onClick={() => location.reload()}>{t('Muat ulang situs')}</Button></>} />}>
        <Suspense fallback={<div className="skeleton" role="status"><span className="sr">{t('Memuat halaman')}</span><i /><i /><i /></div>}>
          {path === '/penerbit' ? <Issuer /> : path === '/terbitkan' ? <Issue /> : path === '/templat' ? <Templates /> : path === '/dompet' ? <Wallet />
            : cred ? <Detail id={cred[1]} /> : path === '/verifikasi' ? <Verify initial={query.get('kode') ?? ''} /> : path === '/audit' ? <AuditLog /> : path === '/admin' ? <Admin /> : path === '/organisasi' ? <Org /> : path === '/akun' ? <Account /> : path === '/jawab' ? <Jawab key={query.get('kode')} initial={query.get('kode') ?? ''} /> : path === '/kontak' ? <Kontak /> : path === '/dukung' ? <Dukung /> : path === '/privasi' || path === '/ketentuan' ? <Hukum key={path} which={path === '/privasi' ? 'privasi' : 'ketentuan'} />
            : <Empty title={t('Halaman ini tidak ada')} body={t('Alamatnya mungkin salah ketik atau sudah dipindahkan.')} action={<Button kind="primary" onClick={() => go('/')}>{t('Ke beranda')}</Button>} />}
        </Suspense></Guard>
      </Frame>
    )
  }
  return <><a className="skip" href="#isi" onClick={(e) => { e.preventDefault(); document.getElementById('isi')?.focus() }}>{t('Lewati ke isi')}</a>{body}<Dissolve k={path} /><Bursts /><ConfirmPassword /><Toasts /></>
}

function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { role, me, space, spaces, setSpace, loading, loadError, offline, refresh, reloadMe, db } = useStore(), orgRole = space?.org?.role
  const [menu, setMenu] = useState(false)
  const [cmd, setCmd] = useState(false)
  const [tip, setTip] = useState(true)
  const navRef = useThumb<HTMLElement>(), barRef = useThumb<HTMLElement>()
  const items = NAV().filter((n) => (!n.roles || (role && n.roles.includes(role))) && (!n.org || (!!orgRole && n.org.includes(orgRole))))
  const isCred = path.startsWith('/kredensial')
  const at = NAV().find((n) => n.to === path) ?? (isCred ? NAV().find((n) => n.to === (role === 'penerbit' ? '/penerbit' : '/dompet')) : undefined)
  const guest = me === null
  const denied = isCred ? role === 'pengelola' : path !== '/akun' && !!at && !items.includes(at)
  // Kerangka hanya saat memuat pertama kali; penyegaran tidak mengganggu halaman
  const first = loading && !db.credentials.length && !db.templates.length && !db.audit.length && !db.issuers.length
  useEffect(() => setMenu(false), [path])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((v) => !v) } }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  return (
    <div className="shell">
      <header className="topbar">
        <button className="iconbtn burger" aria-label={t('Menu')} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon n={menu ? 'x' : 'menu'} s={18} /></button>
        <Brand />
        <button className="cmdbtn" onClick={() => setCmd(true)}><Icon n="search" s={16} /><span>{t('Cari halaman atau kode')}</span><kbd>Ctrl K</kbd></button>
        <div className="sitetools"><LangMenu /><LookMenu /></div>
      </header>
      <aside className={'side' + (menu ? ' open' : '')}>
        <div className="who">
          {me ? <><Select label={t('Ruang')} value={space!.key} onChange={(v) => go(setSpace(v))} options={spaces.map((x) => [x.key, x.name])} /></> : me === null && <><p>{t('Kamu melihat sebagai tamu.')}</p><Link to="/masuk" className="btn btn-primary">{t('Masuk')}</Link></>}
        </div>
        <nav aria-label={t('Utama')} ref={navRef}>{items.map((n) => <Link key={n.to} to={n.to} className="nav" aria-current={at === n ? 'page' : undefined}><Icon n={n.icon} s={24} />{n.label}</Link>)}</nav>
        <div className="side-end">{at && tip && !denied && <div className="tip"><button className="iconbtn sm" aria-label={t('Sembunyikan petunjuk')} onClick={() => setTip(false)}><Icon n="x" s={12} /></button><p>{isCred ? t('Catatan log hanya menyimpan sidik digital, bukan isinya.') : at.tip}</p><Ghost key={at.to} pose={at.pose} scale={2} /></div>}
          {me && <Link to="/akun" className="me" aria-current={path === '/akun' ? 'page' : undefined}><Avatar name={me.name} /><span><strong>{me.name}</strong><small>{orgRole ? ORG_ROLE()[orgRole] : role && ROLE()[role].name}</small></span><Icon n="down" s={14} /></Link>}
          <nav className="sidelinks" aria-label={t('Bantuan')}><Link to="/kontak">{t('Kontak')}</Link><Link to="/dukung">{t('Dukung')}</Link><Link to="/privasi">{t('Privasi')}</Link><Link to="/ketentuan">{t('Ketentuan')}</Link></nav></div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <main id="isi" tabIndex={-1}>
        {me && !me.terms && <Setuju />}
        {offline ? <Empty pose="sleep" title={t('Server tidak bisa dihubungi')} body={t('Periksa koneksimu. Data kredensialmu aman di server.')} action={<Button kind="primary" onClick={() => void reloadMe()}>{t('Coba lagi')}</Button>} />
          : me === undefined ? <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /><i /></div>
          : guest ? <Empty pose="wave" title={t('Masuk untuk melanjutkan')} body={t('Halaman ini hanya untuk pemilik akun.')} action={<Button kind="primary" onClick={() => go('/masuk?lanjut=' + encodeURIComponent(location.hash.slice(1)))}>{t('Masuk')}</Button>} />
          : denied ? <Empty pose="calm" title={t('Ruang ini tidak punya halaman itu')} body={t('Pindah ruang lewat menu, atau minta admin organisasi mengubah peranmu.')} action={<Button kind="primary" onClick={() => go(ROLE()[role!].home)}>{t('Ke halaman utama')}</Button>} />
          : path === '/akun' || path === '/jawab' ? children
          : loadError ? <Empty pose="calm" title={t('Data belum bisa dimuat')} body={ts(loadError)} action={<Button kind="primary" onClick={() => void refresh()}>{t('Coba lagi')}</Button>} />
          : first ? <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /><i /></div> : children}
      </main>
      {items.length > 1 && <nav className="tabbar" aria-label={t('Navigasi cepat')} ref={barRef}>{items.map((n) => <Link key={n.to} to={n.to} aria-current={at === n ? 'page' : undefined}><Icon n={n.icon} s={24} /><span>{n.label}</span></Link>)}</nav>}
      <Command open={cmd} onClose={() => setCmd(false)} items={items} />
    </div>
  )
}

/** Akun yang dibuat sebelum ada ketentuan, atau sebelum ketentuannya berubah. Tidak menghalangi pekerjaan, hanya menetap di atas. */
function Setuju() {
  const { reloadMe, toast } = useStore(), [busy, setBusy] = useState(false)
  const yes = async () => { setBusy(true); try { const s = await api<{ terms: string }>('GET', '/site'); await api('POST', '/auth/terms', { version: s.terms }); await reloadMe() } catch (e) { toast(message(e), true) } finally { setBusy(false) } }
  return <div className="notice st-suspended terms" role="region" aria-label={t('Ketentuan')}><p>{tn('Kami punya {0} dan {1} yang baru. Baca dulu, lalu setujui.', <Link to="/privasi" className="textlink">{t('kebijakan privasi')}</Link>, <Link to="/ketentuan" className="textlink">{t('ketentuan layanan')}</Link>)}</p><Button busy={busy} onClick={() => void yes()}>{t('Saya setuju')}</Button></div>
}
function Command({ open, onClose, items }: { open: boolean; onClose: () => void; items: Nav[] }) {
  const { db, role } = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  useEffect(() => { if (open) { setQ(''); setI(0) } }, [open])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const pages = items.filter((n) => n.label.toLowerCase().includes(s)).map((n) => ({ to: n.to, icon: n.icon, a: n.label, b: t('Halaman') }))
    const creds = role === 'penerbit' || role === 'pemegang' ? db.credentials.filter((c) => s && (c.id.toLowerCase().includes(s) || (c.title + c.subject).toLowerCase().includes(s))).slice(0, 6).map((c) => ({ to: '/kredensial/' + c.id, icon: 'scroll' as IconName, a: c.title, b: c.id })) : []
    return [...pages, ...creds]
  }, [q, items, db, role])
  const pick = (k: number) => { if (list[k]) { onClose(); go(list[k].to) } }
  return (
    <Dialog open={open} onClose={onClose} title={t('Cari')}>
      <input className="cmd-in" data-first placeholder={t('Ketik nama halaman atau kode')} aria-label={t('Kata kunci')} role="combobox" aria-expanded aria-controls="cmd-list" aria-activedescendant={list[i] ? 'cmd-' + i : undefined} value={q} onChange={(e) => { setQ(e.target.value); setI(0) }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((i + 1) % Math.max(1, list.length)) } if (e.key === 'ArrowUp') { e.preventDefault(); setI((i - 1 + list.length) % Math.max(1, list.length)) } if (e.key === 'Enter') pick(i) }} />
      <ul id="cmd-list" role="listbox" className="cmd-list">{list.map((x, k) => <li key={x.to} id={'cmd-' + k} role="option" aria-selected={k === i} onMouseMove={() => setI(k)} onClick={() => pick(k)}><Icon n={x.icon} s={18} /><span>{x.a}</span><small>{x.b}</small></li>)}</ul>
      {!list.length && <p className="hint">{t('Tidak ada yang cocok. Coba potongan kode, misalnya 7K2M.')}</p>}
    </Dialog>
  )
}
