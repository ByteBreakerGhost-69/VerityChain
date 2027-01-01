import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { noise, onTick, surface } from './pixel/engine'
import { usePrefs } from './prefs'

const COLORS = ['#ff7a59', '#ffc94d', '#5b34d6', '#96dfc2', '#b9a4ff']
const calm = () => document.documentElement.dataset.motion === 'kurang'

/* ---------- Butiran pixel: dipakai tombol, ghost, dan perayaan ---------- */
type Bit = { x: number; y: number; vx: number; vy: number; s: number; life: number; max: number; c: string }
let bits: Bit[] = []
let wake: () => void = () => {}
export function burst(x: number, y: number, n = 10, power = 190) {
  if (calm()) return
  for (let i = 0; i < n && bits.length < 260; i++) {
    const a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random() * 0.65), max = 0.45 + Math.random() * (power / 420)
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.45, s: [4, 6, 8, 10][i % 4], life: 0, max, c: COLORS[i % 5] })
  }
  wake()
}
export const burstFrom = (el: Element | null, n = 70, power = 520) => {
  if (!el) return
  const r = el.getBoundingClientRect()
  burst(r.left + r.width / 2, Math.min(innerHeight * 0.6, r.top + r.height / 2), n, power)
}
export function Bursts() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!
    let stop: (() => void) | null = null, prev = 0
    const frame = (t: number) => {
      const dt = Math.min(0.05, prev ? t - prev : 0.016); prev = t
      g.clearRect(0, 0, el.width, el.height)
      bits = bits.filter((b) => (b.life += dt) < b.max)
      for (const b of bits) {
        b.vy += 760 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt
        g.globalAlpha = Math.min(1, (1 - b.life / b.max) * 2.2); g.fillStyle = b.c
        g.fillRect(Math.round(b.x / 2) * 2, Math.round(b.y / 2) * 2, b.s, b.s)
      }
      if (!bits.length) { stop?.(); stop = null; prev = 0; el.style.display = 'none' }
    }
    wake = () => { if (stop) return; el.width = innerWidth; el.height = innerHeight; el.style.display = 'block'; stop = onTick(frame, 60) }
    const down = (e: PointerEvent) => { if ((e.target as Element).closest?.('.btn-primary:not(:disabled)')) burst(e.clientX, e.clientY) }
    addEventListener('pointerdown', down, { passive: true })
    return () => { removeEventListener('pointerdown', down); stop?.(); wake = () => {} }
  }, [])
  return <canvas ref={ref} className="bursts" aria-hidden />
}

/* ---------- Kartu miring mengikuti kursor (elemen dengan data-tilt) ---------- */
export function useTilt() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let last: HTMLElement | null = null
    const clear = () => { last?.style.removeProperty('--rx'); last?.style.removeProperty('--ry'); last?.classList.remove('tilting'); last = null }
    const move = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>('[data-tilt]') ?? null
      if (el !== last) clear()
      if (!el || calm()) return
      last = el
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      const q = document.documentElement.dataset.style === 'pixel' ? (v: number) => Math.round(v / 3) * 3 : (v: number) => v
      el.classList.add('tilting')
      el.style.setProperty('--ry', q(x * 13) + 'deg'); el.style.setProperty('--rx', q(-y * 11) + 'deg')
      el.style.setProperty('--gx', (x + 0.5) * 100 + '%'); el.style.setProperty('--gy', (y + 0.5) * 100 + '%')
    }
    addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', clear)
    return () => { removeEventListener('pointermove', move); document.removeEventListener('pointerleave', clear) }
  }, [])
}

/* ---------- Penanda yang meluncur ke pilihan aktif ---------- */
export function useThumb<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const put = () => {
      const a = el.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]')
      el.dataset.thumb = a ? '1' : '0'
      if (a) for (const [k, v] of [['--tx', a.offsetLeft], ['--ty', a.offsetTop], ['--tw', a.offsetWidth], ['--th', a.offsetHeight]] as const) el.style.setProperty(k, v + 'px')
    }
    put()
    const ro = new ResizeObserver(put); ro.observe(el)
    return () => ro.disconnect()
  })
  return ref
}

/* ---------- Angka yang menghitung naik ---------- */
export function Count({ n }: { n: number }) {
  const { reduced } = usePrefs()
  const [v, setV] = useState(reduced ? n : 0)
  const from = useRef(0)
  useEffect(() => {
    if (reduced) { setV(n); return }
    const a = from.current, t0 = performance.now(); let id = 0
    const f = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - (1 - p) ** 3; from.current = a + (n - a) * e; setV(Math.round(from.current)); if (p < 1) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [n, reduced])
  return <><span aria-hidden>{v}</span><span className="sr">{n}</span></>
}

/** Panggil fn(0..1) selama elemen melewati layar. Hanya aktif saat elemen terlihat. */
export function useProgress<T extends HTMLElement>(fn: (p: number, el: T) => void) {
  const ref = useRef<T>(null), cb = useRef(fn)
  cb.current = fn
  useEffect(() => {
    const el = ref.current!
    let id = 0
    const run = () => { id = 0; const r = el.getBoundingClientRect(); cb.current(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))), el) }
    const ask = () => { if (!id) id = requestAnimationFrame(run) }
    const io = new IntersectionObserver(([e]) => { removeEventListener('scroll', ask); if (e.isIntersecting) { addEventListener('scroll', ask, { passive: true }); ask() } })
    io.observe(el); run()
    return () => { io.disconnect(); removeEventListener('scroll', ask); cancelAnimationFrame(id) }
  }, [])
  return ref
}

/** Hentikan animasi CSS di bagian yang tidak terlihat untuk menghemat baterai dan GPU. */
export function usePauseOffscreen() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '120px' })
    document.querySelectorAll('.jv, .inkband, .answer').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

/** Tekstur pixel untuk sensor dan tepi bagian, dibuat sekali saat aplikasi mulai. */
export function textures() {
  const [m, a] = surface(48, 8)
  for (let y = 0; y < 8; y++) for (let x = 0; x < 48; x++) { a.fillStyle = ['#8a74d8', '#b9a4ff', '#dcd1ff'][(noise(x, y) * 3) | 0]; a.fillRect(x, y, 1, 1) }
  const [e, b] = surface(120, 7)
  for (let y = 0; y < 7; y++) for (let x = 0; x < 120; x++) if (noise(x + 7, y + 3) < ((y + 1) / 7.4) ** 1.5) b.fillRect(x, y, 1, 1)
  const s = document.documentElement.style
  s.setProperty('--mosaic', `url(${m.toDataURL()})`); s.setProperty('--edge', `url(${e.toDataURL()})`)
}

/* ---------- Jaring pengaman ---------- */
export class Guard extends Component<{ children: ReactNode; fallback: (retry: () => void) => ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() { return this.state.bad ? this.props.fallback(() => this.setState({ bad: false })) : this.props.children }
}
