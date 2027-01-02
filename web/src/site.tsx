import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, go, useRoute } from './router'
import { useStore } from './store'
import { usePrefs } from './prefs'
import { ROLE } from './data'
import { useThumb } from './motion'
import { Icon } from './pixel/icons'
import { Ghost, type Pose } from './pixel/ghost'
import { LinkButton } from './ui'
import { LANGS, lang, live, setLang, src, t, type Lang } from './i18n'

export const Brand = () => <Link to="/" className="brand" aria-label={t('VerityChain, beranda')}><img src="favicon.svg" alt="" width="34" height="34" /><span>VerityChain</span></Link>

const PUBLIC = live(() => [['/', t('Beranda')], ['/verifikasi', t('Periksa kredensial')], ['/kontak', t('Kontak')], ['/dukung', t('Dukung')]] as [string, string][])
/** Halaman yang selalu memakai kerangka situs publik, baik untuk tamu maupun pemilik akun. */
export const isPublic = (path: string) => path === '/privasi' || path === '/ketentuan' || PUBLIC().some(([to]) => to === path)

/** Tombol dengan panel di bawahnya. Esc dan klik di luar menutup, lalu fokus kembali ke tombolnya. */
function Popover({ label, face, className = '', role, children }: { label: string; face: ReactNode; className?: string; role: 'menu' | 'group'; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), id = useId()
  const close = () => { setOpen(false); btn.current?.focus() }
  useEffect(() => {
    if (!open) return
    (box.current!.querySelector<HTMLElement>('[aria-checked="true"]') ?? box.current!.querySelector<HTMLElement>('[role="menuitemradio"]'))?.focus()
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('focusin', out)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('focusin', out) }
  }, [open])
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && open) { e.stopPropagation(); e.preventDefault(); close(); return }
    if (role !== 'menu') return
    if (!open) { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true) } return }
    const all = [...box.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]')], i = all.indexOf(document.activeElement as HTMLElement)
    const to = e.key === 'ArrowDown' ? (i + 1) % all.length : e.key === 'ArrowUp' ? (i - 1 + all.length) % all.length : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1
    if (to >= 0) { e.preventDefault(); all[to].focus() }
  }
  return (
    <div className={'pop ' + className} ref={box} onKeyDown={keys}>
      <button ref={btn} type="button" className="popbtn" aria-haspopup={role === 'menu' ? 'menu' : undefined} aria-expanded={open} aria-controls={open ? id : undefined} aria-label={role === 'menu' ? undefined : label} onClick={() => setOpen(!open)}>{face}</button>
      {open && <div id={id} className="popover" role={role} aria-label={label}>{children(close)}</div>}
    </div>
  )
}

function useSwitchLang() {
  const { toast } = useStore(), [busy, setBusy] = useState<Lang | null>(null)
  return { busy, change: async (l: Lang) => { if (l === lang) return; setBusy(l); if (!(await setLang(l))) toast(src('Bahasa belum bisa diganti. Periksa koneksimu, lalu coba lagi.'), true); setBusy(null) } }
}
const Langs = ({ role, onPick }: { role: 'menuitemradio' | 'radio'; onPick?: () => void }) => {
  const { busy, change } = useSwitchLang()
  return <>{LANGS.map(([l, , name]) => <button key={l} type="button" role={role} aria-checked={lang === l} tabIndex={role === 'menuitemradio' ? -1 : undefined} className="opt-row" lang={l === 'zh' ? 'zh-CN' : l} data-lang={l} onClick={() => void change(l).then(onPick)}><span>{name}</span>{busy === l ? <span className="spin" aria-hidden /> : lang === l && <Icon n="check" s={18} />}</button>)}</>
}
/** Nama bahasa ditulis dalam bahasanya sendiri, supaya tetap bisa ditemukan oleh orang yang tidak bisa membaca tampilan saat ini. */
export const LangMenu = () => {
  const [, short, name] = LANGS.find(([l]) => l === lang)!
  return <Popover role="menu" className="langmenu" label={t('Bahasa')} face={<><Icon n="globe" s={18} /><span className="sr">{t('Bahasa')}: </span><span className="full">{name}</span><span className="short" aria-hidden>{short}</span><Icon n="down" s={14} /></>}>{(close) => <Langs role="menuitemradio" onPick={close} />}</Popover>
}

function Looks() {
  const { style, setStyle, theme, setTheme, motion, setMotion } = usePrefs(), a = useThumb<HTMLDivElement>(), b = useThumb<HTMLDivElement>(), c = useThumb<HTMLDivElement>()
  const row = (name: string, ref: React.RefObject<HTMLDivElement | null>, opts: [string, string, boolean, () => void][]) => <div className="look"><span>{name}</span><div className="seg" ref={ref} role="group" aria-label={name}>{opts.map(([k, l, on, f]) => <button key={k} type="button" aria-pressed={on} onClick={f}>{l}</button>)}</div></div>
  return <>
    {row(t('Gaya'), a, [['biasa', t('Biasa'), style === 'biasa', () => setStyle('biasa')], ['pixel', t('Pixel'), style === 'pixel', () => setStyle('pixel')]])}
    {row(t('Tema'), b, [['terang', t('Terang'), theme === 'terang', () => setTheme('terang')], ['gelap', t('Gelap'), theme === 'gelap', () => setTheme('gelap')]])}
    {row(t('Gerak'), c, [['penuh', t('Penuh'), motion === 'penuh', () => setMotion('penuh')], ['kurang', t('Kurang'), motion === 'kurang', () => setMotion('kurang')]])}
  </>
}
export const LookMenu = () => <Popover role="group" className="lookmenu" label={t('Tampilan')} face={<Icon n="sun" s={18} />}>{() => <Looks />}</Popover>

function useAction() {
  const { me, role } = useStore()
  return me ? { to: role ? ROLE()[role].home : '/dompet', label: t('Buka aplikasi') } : { to: '/masuk', label: t('Masuk') }
}

export function SiteHeader() {
  const { path } = useRoute(), act = useAction(), [menu, setMenu] = useState(false), dlg = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = dlg.current!; if (menu && !d.open) d.showModal(); if (!menu && d.open) d.close() }, [menu])
  useEffect(() => setMenu(false), [path])
  // Layar yang melebar (misalnya HP diputar) menampilkan tautannya langsung, jadi menunya tidak perlu lagi
  useEffect(() => { const m = matchMedia('(min-width: 961px)'), f = () => m.matches && setMenu(false); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  // Di beranda bilahnya menyatu dengan latar hero sampai hero-nya lewat
  const [over, setOver] = useState(path === '/')
  useEffect(() => { if (path !== '/') { setOver(false); return } const f = () => setOver(scrollY < innerHeight * 0.72); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [path])
  const links = (cls: string) => PUBLIC().map(([to, l]) => <Link key={to} to={to} className={cls} aria-current={path === to ? 'page' : undefined} onClick={() => setMenu(false)}>{l}</Link>)
  const enter = path !== '/masuk' && <LinkButton to={act.to} kind="primary">{act.label}</LinkButton>
  return (
    <header className={'sitebar' + (over ? ' over' : '')}><div className="sitebar-in">
      <Brand />
      <nav className="sitenav" aria-label={t('Utama')}>{links('navlink')}</nav>
      <div className="sitetools"><LangMenu /><LookMenu />{enter}<button type="button" className="popbtn burger" aria-label={t('Menu')} aria-expanded={menu} aria-haspopup="dialog" onClick={() => setMenu(true)}><Icon n="menu" s={20} /></button></div></div>
      <dialog ref={dlg} className="mmenu" aria-label={t('Menu')} onClose={() => setMenu(false)} onClick={(e) => e.target === dlg.current && setMenu(false)}>
        {menu && <div className="mmenu-in"><div className="mmenu-top"><Brand /><button type="button" className="popbtn" aria-label={t('Tutup')} onClick={() => setMenu(false)}><Icon n="x" s={20} /></button></div>
          <nav aria-label={t('Menu')}>{links('mlink')}</nav>{enter}
          <section aria-label={t('Bahasa')}><h2>{t('Bahasa')}</h2><div role="radiogroup" aria-label={t('Bahasa')}><Langs role="radio" /></div></section>
          <section aria-label={t('Tampilan')}><h2>{t('Tampilan')}</h2><Looks /></section></div>}
      </dialog>
    </header>
  )
}

export function SiteFooter() {
  const act = useAction()
  return (
    <footer className="sitefoot"><div className="sitefoot-in">
      <div className="foot-brand"><Brand /><p>{t('Kredensial digital yang bisa diperiksa siapa pun, tanpa membuka data yang tidak diminta.')}</p></div>
      <nav aria-label={t('Produk')}><h2>{t('Produk')}</h2><Link to="/">{t('Beranda')}</Link><Link to="/verifikasi">{t('Periksa kredensial')}</Link><Link to={act.to}>{act.label}</Link></nav>
      <nav aria-label={t('Bantuan')}><h2>{t('Bantuan')}</h2><Link to="/kontak">{t('Kontak')}</Link><Link to="/dukung">{t('Dukung')}</Link></nav>
      <nav aria-label={t('Aturan')}><h2>{t('Aturan')}</h2><Link to="/privasi">{t('Kebijakan privasi')}</Link><Link to="/ketentuan">{t('Ketentuan layanan')}</Link></nav>
      <p className="foot-note">{t('Versi beta. Belum diaudit pihak independen, jadi jangan dijadikan satu-satunya bukti untuk keputusan penting.')}</p></div>
    </footer>
  )
}

export const SiteLayout = ({ children }: { children: ReactNode }) => <div className="site"><SiteHeader /><main id="isi" tabIndex={-1}>{children}</main><SiteFooter /></div>
/** Kepala halaman publik. Ghost-nya berdiri di atas panel pertama. */
export const PubPage = ({ title, lead, pose, hue, children }: { title: string; lead: string; pose: Pose; hue: string; children: ReactNode }) => (
  <><div className={`pub-band hue-${hue}`}><header className="pub-head"><div><h1 tabIndex={-1}>{title}</h1><p>{lead}</p></div><Ghost bare pose={pose} scale={5} className="pub-ghost" /></header></div><div className="pub">{children}</div></>
)
export const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'kurang' ? 'auto' : 'smooth' })
export { go }
