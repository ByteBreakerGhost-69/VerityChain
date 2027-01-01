import { useSyncExternalStore, type AnchorHTMLAttributes } from 'react'
import { flushSync } from 'react-dom'

const read = () => location.hash.slice(1) || '/'
let cur = read()
let forward = false // navigasi lewat tautan; selain itu berarti tombol kembali/maju
const subs = new Set<() => void>()
const scrolls = new Map<string, number>()
let target = 0
/** Posisi gulir untuk halaman yang baru dibuka: atas untuk tautan, posisi lama untuk tombol kembali. */
export const scrollTarget = () => target

/** Hanya mesin Chromium: di WebKit (Safari, semua peramban iOS) startViewTransition terbukti membuat halaman crash saat diuji. */
const canMorph = 'userAgentData' in navigator && typeof document.startViewTransition === 'function'

addEventListener('scroll', () => { if (read() === cur) scrolls.set(cur.split('?')[0], scrollY) }, { passive: true })
addEventListener('hashchange', () => {
  const next = read(), same = next.split('?')[0] === cur.split('?')[0]
  target = forward ? 0 : scrolls.get(next.split('?')[0]) ?? 0
  forward = false
  // Dibaca ulang saat diterapkan: transisi tertunda, jadi pengguna bisa sudah pindah lagi
  const apply = () => { cur = read(); subs.forEach((f) => f()) }
  const d = document.documentElement.dataset
  if (same || d.motion === 'kurang' || d.style === 'pixel' || document.hidden || !canMorph) return apply()
  const vt = document.startViewTransition(() => flushSync(apply))
  // Transisi yang disela navigasi lain bukan kesalahan
  vt.ready.catch(() => {}); vt.finished.catch(() => {}); vt.updateCallbackDone.catch(() => {})
})
if (canMorph) document.documentElement.dataset.vt = '1'
history.scrollRestoration = 'manual'

export function useRoute() {
  const full = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => cur)
  const [path, q] = full.split('?')
  return { path, query: new URLSearchParams(q) }
}
export const go = (to: string) => { if (read() !== to) { forward = true; location.hash = to } }
export const Link = ({ to, onClick, ...p }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a href={'#' + to} onClick={(e) => { onClick?.(e); if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0 && read() !== to) forward = true }} {...p} />
)
