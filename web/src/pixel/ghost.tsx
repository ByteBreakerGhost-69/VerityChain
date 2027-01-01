import { useEffect, useRef } from 'react'
import { noise, tickWhileVisible, type Ctx } from './engine'
import { usePrefs } from '../prefs'
import { burst } from '../motion'
import { t } from '../i18n'

/**
 * Ghost dari banner GitHub ByteBreakerGhost-69, disalin sel demi sel (14 x 16).
 * Sisi kanannya pecah menjadi butiran yang melayang ke kanan atas.
 * Ghost hanya memandu dan tidak pernah menyatakan kredensial sah.
 */
const GRID = [
  '....#####.....', '..##########..', '.##########...', '.########.###.', '#############.', '##############', '#############.', '#############.',
  '#############.', '########.#.#..', '###########..#', '##########.###', '#########.##.#', '#########.##.#', '###.####.##.#.', '.#...##...#...',
]
// Baris 5 sampai 7: lubang mata diisi, karena mata digambar terpisah supaya bisa berekspresi.
export const CREAM = '#f4eedf'
const INK = '#1b1036', CORAL = '#ff7a59', SUN = '#ffc94d'
const CELLS: [number, number][] = []
GRID.forEach((r, y) => [...r].forEach((c, x) => c === '#' && CELLS.push([x, y])))

export type Pose = 'idle' | 'wave' | 'point' | 'celebrate' | 'calm' | 'carry' | 'search' | 'sleep' | 'write'

function eyes(g: Ctx, pose: Pose, t: number, lx: number, ly: number) {
  g.fillStyle = INK
  const blink = pose !== 'sleep' && t % 4.2 > 4.05
  for (const x of [3, 9]) {
    if (pose === 'celebrate' || pose === 'wave') {
      g.fillRect(x - 0.5, 6.5, 1, 1); g.fillRect(x + 0.25, 5.5, 1.5, 1); g.fillRect(x + 1.5, 6.5, 1, 1)
    } else if (pose === 'sleep' || blink) g.fillRect(x - 0.25, 6.75, 2.5, 0.75)
    else if (pose === 'calm') g.fillRect(x + lx, 6, 2, 2)
    else g.fillRect(x + lx, 5 + ly, 2, 3)
  }
}
/** Butiran yang lepas, sama seperti di banner. */
function sparks(g: Ctx, t: number, n: number, snap: (v: number) => number, far = 7) {
  for (let i = 0; i < n; i++) {
    const p = (t * 0.16 + noise(i, 5)) % 1, s = [0.5, 1, 1, 1.5][i % 4]
    const x = 10 + noise(i, 1) * 3 + p * far, y = 4 + noise(i, 2) * 11 - p * 4.5
    g.globalAlpha = Math.min(1, p * 6, (1 - p) * 3)
    g.fillStyle = [CREAM, CORAL, CREAM, SUN][i % 4]
    g.fillRect(snap(x), snap(y), s, s)
  }
  g.globalAlpha = 1
}

// Posisi penunjuk terakhir, supaya semua ghost bisa melirik ke arahnya
const at = { x: -1, y: -1 }
addEventListener('pointermove', (e) => { at.x = e.clientX; at.y = e.clientY }, { passive: true })

const VW = 21, VH = 20
export function Ghost({ pose = 'idle', scale = 3, bare, className }: { pose?: Pose; scale?: number; bare?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduced, pixel } = usePrefs()
  const u = scale * 2
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!, d = pixel ? 1 : Math.min(2, Math.ceil(devicePixelRatio || 1)) // bentuknya kotak, resolusi 3x tidak menambah detail
    el.width = VW * u * d; el.height = VH * u * d
    const snap = pixel ? (v: number) => Math.round(v * 2) / 2 : (v: number) => v
    let n = 0, lx = 0, ly = 0, wx = 0, wy = 0, joy = -9, now = 0
    const paint = (t: number) => {
      now = t
      const glad = t - joy < 1.1
      if (n++ % 12 === 0 && at.x >= 0) { const r = el.getBoundingClientRect(); wx = Math.max(-1, Math.min(1, (at.x - r.left - r.width * 0.4) / 320)); wy = Math.max(-0.5, Math.min(0.7, (at.y - r.top - r.height * 0.4) / 420)) }
      lx += (wx - lx) * 0.14; ly += (wy - ly) * 0.14
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height)
      const jump = glad || pose === 'celebrate' ? -Math.abs(Math.sin(t * 5)) * 1.4 : Math.sin(t * 1.5) * 0.5
      g.setTransform(u * d, 0, 0, u * d, 2 * u * d, Math.round((2.5 + snap(jump)) * u * d))
      g.fillStyle = CREAM
      for (const [x, y] of CELLS) {
        const loose = x > 8 && y > 8 ? snap(Math.max(0, Math.sin(t * 1.3 + noise(x, y) * 9)) * 0.5) : 0
        g.fillRect(x + loose, y - loose * 0.5, 1.01, 1.01)
      }
      const scan = pose === 'search' ? snap(Math.sin(t * 2.4)) : pose === 'point' ? 1 : at.x >= 0 ? snap(lx) : snap(Math.sin(t * 0.7) > 0.75 ? 0.5 : 0)
      eyes(g, glad ? 'celebrate' : pose, t, scan, pose === 'write' || pose === 'carry' ? 0.5 : snap(ly))
      if (pose === 'carry' || pose === 'write') {
        g.fillStyle = INK; g.fillRect(2.5, 9.5, 8, 5); g.fillStyle = SUN; g.fillRect(3, 10, 7, 4)
        g.fillStyle = INK; g.fillRect(3.5, 10.5, 3, 0.5); g.fillRect(3.5, 11.5, pose === 'write' ? snap((t * 2) % 5) : 4.5, 0.5); g.fillStyle = CORAL; g.fillRect(8, 12, 1.5, 1.5)
      }
      sparks(g, t, pose === 'sleep' ? 4 : 9, snap, 4.4)
    }
    paint(1.1)
    if (reduced) return
    const poke = (e: PointerEvent) => { joy = now; burst(e.clientX, e.clientY, 12, 230) }
    el.addEventListener('pointerdown', poke)
    const stop = tickWhileVisible(el, paint, pixel ? 12 : 60)
    return () => { stop(); el.removeEventListener('pointerdown', poke) }
  }, [pose, u, reduced, pixel])
  return <span className={`ghost ${bare ? 'bare' : ''} ${className ?? ''}`}><canvas ref={ref} style={{ width: VW * u, height: VH * u }} aria-hidden /></span>
}

/** Ghost besar di beranda: tiap sel punya pegas, menyebar saat disentuh kursor lalu menyatu lagi. */
export function GhostHero() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduced, pixel } = usePrefs()
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!, box = el.parentElement!
    let u = 20, ox = 0, oy = 0, w = 0, h = 0, d = 1, mx = 1e4, my = 1e4, ex = 0, ey = 0, happy = 0, prev = 0, t = 0, left = 0, out = 0, slow = 0, cap = matchMedia('(pointer: coarse)').matches ? 1.5 : 2, few = false
    // Setiap sel dibagi 2x2 supaya pecahannya lebih halus
    const ps = CELLS.flatMap(([x, y]) => [0, 0.5].flatMap((a) => [0, 0.5].map((b) => {
      const k = noise(x * 2 + a * 2, y * 2 + b * 2)
      return { hx: x + a, hy: y + b, x: reduced ? x + a : x + a + 8 + k * 16, y: reduced ? y + b : y + b - 10 + noise(k * 1e4) * 18, vx: 0, vy: 0, k }
    })))
    const snap = pixel ? (v: number) => Math.round(v * 2) / 2 : (v: number) => v
    const paint = () => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height)
      const bob = reduced ? 0 : snap(Math.sin(t * 1.2) * 0.4)
      g.setTransform(u * d, 0, 0, u * d, Math.round(ox * d), Math.round((oy + bob * u) * d))
      sparks(g, t + 2, few ? 10 : 22, snap)
      g.fillStyle = CREAM
      const s = 0.5 + 1 / u // tumpang tindih tipis supaya tidak ada celah antarsel
      for (const p of ps) g.fillRect(snap(p.x), snap(p.y), s, s)
      if (reduced || t > 0.55) eyes(g, t < 0.8 && !reduced ? 'sleep' : happy > 0 ? 'celebrate' : 'idle', t, snap(ex), snap(ey))
    }
    const size = () => {
      const r = box.getBoundingClientRect()
      w = r.width; h = r.height; d = Math.min(cap, devicePixelRatio || 1)
      el.width = w * d; el.height = h * d; el.style.width = w + 'px'; el.style.height = h + 'px'
      u = Math.max(8, Math.floor(Math.min(w / 19, h / 17.5) / 2) * 2); ox = Math.round((w - 18 * u) / 2 + u * 0.5); oy = Math.round((h - 16 * u) / 2)
      paint()
    }
    const ro = new ResizeObserver(size); ro.observe(box); size()
    if (reduced) return () => ro.disconnect()
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left - ox) / u; my = (e.clientY - r.top - oy) / u }
    const down = (e: PointerEvent) => {
      move(e)
      if (mx < -1 || mx > 15 || my < -1 || my > 17) return
      happy = 1.6
      burst(e.clientX, e.clientY, 16, 300)
      for (const p of ps) { const a = Math.atan2(p.y - my, p.x - mx), f = 14 + p.k * 26; p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f }
    }
    addEventListener('pointermove', move, { passive: true }); el.addEventListener('pointerdown', down)
    const stop = tickWhileVisible(el, (now) => {
      const past = Math.min(0.5, now - prev); prev = now; t += past; happy = Math.max(0, happy - past)
      // Langkah tetap 1/60 detik: geraknya sama cepat di perangkat lambat maupun cepat
      // Perangkat yang tidak sanggup 30 fps mendapat resolusi dan butiran lebih sedikit
      if (!few && t > 2 && (slow = past > 0.034 ? slow + 1 : Math.max(0, slow - 1)) > 45) { few = true; cap = 1; size() }
      out = Math.max(0, Math.min(1, (scrollY - h * 0.12) / (h * 0.75)))
      left = Math.min(0.5, left + past)
      const n = Math.floor(left * 60), dt = 1 / 60; left -= n * dt
      const near = Math.hypot(mx - 7, my - 6) < 90
      ex += ((near ? Math.max(-1, Math.min(1, (mx - 7) / 9)) : 0) - ex) * 0.12
      ey += ((near ? Math.max(-0.7, Math.min(0.7, (my - 6) / 10)) : 0) - ey) * 0.12
      for (let k = 0; k < n; k++) for (const p of ps) {
        const loose = p.hx > 8.5 && p.hy > 8.5 ? Math.max(0, Math.sin(t * 1.1 + p.k * 20)) * 0.7 : 0
        let ax = (p.hx + loose + out * out * (4 + p.k * 15) - p.x) * (46 + p.k * 34), ay = (p.hy - loose * 0.6 + out * out * (noise(p.k * 999) - 0.75) * 14 - p.y) * (46 + p.k * 34)
        const dx = p.x - mx, dy = p.y - my, q = Math.hypot(dx, dy)
        if (q < 2.6) { const f = (2.6 - q) * 130; ax += (dx / (q || 1)) * f; ay += (dy / (q || 1)) * f }
        p.vx = (p.vx + ax * dt) * 0.86; p.vy = (p.vy + ay * dt) * 0.86
        p.x += p.vx * dt; p.y += p.vy * dt
      }
      paint()
    }, 60)
    return () => { ro.disconnect(); removeEventListener('pointermove', move); el.removeEventListener('pointerdown', down); stop() }
  }, [reduced, pixel])
  return <canvas ref={ref} role="img" aria-label={t('Maskot ghost berwarna krem. Sisi kanannya pecah menjadi butiran pixel.')} />
}
