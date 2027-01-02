import { useEffect, useRef } from 'react'
import { PixelCanvas, bayer, hashStr, noise } from './engine'
import { Icon, type IconName } from './icons'
import { usePrefs } from '../prefs'
import { t } from '../i18n'
import type { Result } from '../data'

/** Tanda penerbit: pola simetris 7x7 yang selalu sama untuk nama yang sama. */
export function Seal({ seed, size = 56, broken }: { seed: string; size?: number; broken?: boolean }) {
  const { pixel } = usePrefs()
  const h = hashStr(seed), cells: [number, number][] = []
  for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) if (noise(h % 9973 + x, y) > 0.46) { cells.push([x, y]); if (x < 3) cells.push([6 - x, y]) }
  return (
    <svg className={'seal' + (broken ? ' broken' : '')} viewBox="0 0 7 7" width={size} height={size} aria-hidden shapeRendering={pixel ? 'crispEdges' : undefined}>
      {cells.map(([x, y]) => <rect key={x + '.' + y} x={x + (pixel ? 0 : 0.06)} y={y + (pixel ? 0 : 0.06)} width={pixel ? 1 : 0.88} height={pixel ? 1 : 0.88} rx={pixel ? 0 : 0.44} style={{ animationDelay: (x + y) * 22 + 'ms' }} />)}
    </svg>
  )
}
const HUES = ['violet', 'coral', 'sun', 'mint', 'ink']
const FIXED: Record<string, string> = { 'Akademi Teluk Senja': 'violet', 'Balai Bahasa Kirana': 'coral', 'RS Pelita Samudra': 'mint', 'Koperasi Pelaut Lentera': 'sun' }
export const hueOf = (issuer: string) => FIXED[issuer] ?? HUES[hashStr(issuer) % HUES.length]

export const RESULT_ICON: Record<Result, IconName> = { valid: 'check', revoked: 'ban', tampered: 'x', expired: 'clock', suspended: 'pauseRound', unknown: 'question', malformed: 'torn', unavailable: 'plug' }
export const StateArt = ({ state, size = 120 }: { state: Result; size?: number }) => (
  <span className={`state res-${state}`} style={{ width: size, height: size }}><Icon n={RESULT_ICON[state]} s={Math.round(size / 24) * 12} /></span>
)

/** Nilai klaim yang disembunyikan. */
export function Mosaic({ seed, w = 40 }: { seed: string; w?: number }) {
  const h = hashStr(seed) % 999
  return <PixelCanvas w={w} h={6} scale={3} fps={4} className="mosaic" label={t('Nilai disembunyikan')}
    draw={(g, f) => { for (let y = 0; y < 6; y++) for (let x = 0; x < w; x++) { const n = noise(x + h, y + (noise(x, y) > 0.8 ? f : 0)); g.fillStyle = n > 0.62 ? '#8a74d8' : n > 0.3 ? '#b9a4ff' : '#dcd1ff'; g.fillRect(x, y, 1, 1) } }} />
}

/** Sidik SHA-256 sebagai mozaik 16x16 bit. Sel yang berbeda dari pembanding berwarna koral. */
export function Fingerprint({ hex, compare, scale = 14 }: { hex: string; compare?: string; scale?: number }) {
  const { reduced } = usePrefs()
  const at = useRef(0)
  useEffect(() => { at.current = 0 }, [hex])
  const bit = (s: string, i: number) => (parseInt(s[i >> 2] || '0', 16) >> (3 - (i & 3))) & 1
  return <PixelCanvas w={16} h={16} scale={scale} fps={16} className="print" label={t('Sidik digital {0}', hex.slice(0, 8))}
    draw={(g) => {
      const k = reduced ? 99 : at.current++
      for (let i = 0; i < 256; i++) {
        const x = i % 16, y = i >> 4, on = bit(hex, i), diff = compare && on !== bit(compare, i)
        g.fillStyle = k <= bayer(x, y) * 12 ? (noise(i, k) > 0.5 ? '#ffc94d' : '#3a2a63') : diff ? (on ? '#ff7a59' : '#7d3346') : on ? '#f4eedf' : '#33245a'
        g.fillRect(x, y, 1, 1)
      }
    }} />
}

/** Transisi gaya pixel: layar larut ke konten baru tanpa menahan interaksi. */
export function Dissolve({ k }: { k: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { reduced, pixel, style } = usePrefs()
  const last = useRef(k + style)
  useEffect(() => {
    const changedStyle = !last.current.endsWith(style)
    if (last.current === k + style) return
    last.current = k + style
    if (reduced || (!pixel && !changedStyle)) return
    const el = ref.current!, S = changedStyle ? 28 : 20, ms = changedStyle ? 620 : 280
    const w = (el.width = Math.ceil(innerWidth / S)), h = (el.height = Math.ceil(innerHeight / S)), g = el.getContext('2d')!
    el.style.cssText = `display:block;width:${w * S}px;height:${h * S}px`
    const t0 = performance.now()
    let id = 0
    const step = (now: number) => {
      const p = Math.max(0, (now - t0) / ms)
      g.clearRect(0, 0, w, h)
      if (p >= 1) { el.style.display = 'none'; return }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = noise(x, y) * 0.55 + (x / w) * 0.45 - p
        if (v > 0) { g.fillStyle = v < 0.05 ? '#ffc94d' : v < 0.11 ? '#ff7a59' : '#f4eedf'; g.fillRect(x, y, 1, 1) }
      }
      id = requestAnimationFrame(step)
    }
    step(t0)
    return () => { cancelAnimationFrame(id); el.style.display = 'none' }
  }, [k, style, reduced, pixel])
  return <canvas ref={ref} className="dissolve px-canvas" aria-hidden />
}
