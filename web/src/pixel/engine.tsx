import { useEffect, useRef, type CSSProperties } from 'react'
import { usePrefs } from '../prefs'

export type Ctx = CanvasRenderingContext2D

/** Satu requestAnimationFrame untuk semua kanvas, supaya animasi murah dan serempak. */
type Sub = { fn: (t: number) => void; gap: number; last: number }
const subs = new Set<Sub>()
let raf = 0
function loop(now: number) {
  for (const s of subs) {
    if (now - s.last >= s.gap - 4) {
      s.last = now
      s.fn(now / 1000)
    }
  }
  raf = subs.size ? requestAnimationFrame(loop) : 0
}
export function onTick(fn: (t: number) => void, fps: number) {
  const s: Sub = { fn, gap: 1000 / fps, last: 0 }
  subs.add(s)
  if (!raf) raf = requestAnimationFrame(loop)
  return () => void subs.delete(s)
}

/** Jalankan `fn` hanya saat elemen terlihat di layar. */
export function tickWhileVisible(el: Element, fn: (t: number) => void, fps: number) {
  let stop: (() => void) | null = null
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !stop) stop = onTick(fn, fps)
    else if (!e.isIntersecting && stop) { stop(); stop = null }
  })
  io.observe(el)
  return () => { io.disconnect(); stop?.() }
}

export function surface(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return [c, g]
}

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Ambang dither Bayer 4x4, hasil 0..1 */
export const bayer = (x: number, y: number) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16

export const noise = (x: number, y = 0) => {
  let n = (x * 374761393 + y * 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

type Props = {
  w: number
  h: number
  scale?: number
  fps?: number
  /** f = nomor frame, t = detik sejak tampil */
  draw: (g: Ctx, f: number, t: number) => void
  /** Frame yang dipakai saat gerak dikurangi */
  still?: number
  label?: string
  className?: string
  style?: CSSProperties
}
export function PixelCanvas({ w, h, scale = 3, fps = 8, draw, still = 0, label, className, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fn = useRef(draw)
  fn.current = draw
  const { reduced } = usePrefs()
  useEffect(() => {
    const el = ref.current!
    const g = el.getContext('2d')!
    g.imageSmoothingEnabled = false
    const paint = (f: number) => {
      g.clearRect(0, 0, w, h)
      fn.current(g, f, f / fps)
    }
    paint(still)
    if (reduced) return
    let f = 0
    return tickWhileVisible(el, () => paint(f++), fps)
  }, [w, h, fps, reduced, still])
  // Saat gerak dikurangi, gambar ulang jika isi berubah
  useEffect(() => {
    if (!reduced) return
    const g = ref.current!.getContext('2d')!
    g.clearRect(0, 0, w, h)
    fn.current(g, still, still / fps)
  })
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className={'px-canvas ' + (className ?? '')}
      style={{ width: w * scale, height: h * scale, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
