import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'

/** gaya: tampilan "biasa" (halus) atau "pixel". Tata letak dan isi keduanya sama. */
export type Style = 'biasa' | 'pixel'
type Theme = 'terang' | 'gelap'
type Motion = 'penuh' | 'kurang'
type Prefs = {
  style: Style; theme: Theme; motion: Motion; reduced: boolean; pixel: boolean
  setStyle: (s: Style) => void; setTheme: (t: Theme) => void; setMotion: (m: Motion) => void
}
const Ctx = createContext<Prefs>(null!)
export const usePrefs = () => useContext(Ctx)

function read<T extends string>(k: string, allowed: T[]): T | null {
  try { const v = localStorage.getItem(k) as T; return allowed.includes(v) ? v : null } catch { return null }
}
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* penyimpanan diblokir, pakai nilai sesi */ } }

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [style, putStyle] = useState<Style>(() => read<Style>('vc.style', ['biasa', 'pixel']) ?? 'biasa')
  const [theme, putTheme] = useState<Theme>(() => read<Theme>('vc.theme', ['terang', 'gelap']) ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'))
  const [chosen, setChosen] = useState<Motion | null>(() => read<Motion>('vc.motion', ['penuh', 'kurang']))
  const [os, setOs] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setOs(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  const motion: Motion = chosen ?? (os ? 'kurang' : 'penuh')
  useLayoutEffect(() => {
    Object.assign(document.documentElement.dataset, { style, theme, motion })
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'gelap' ? '#110a22' : '#ffffff')
  }, [style, theme, motion])
  const value = useMemo<Prefs>(() => ({
    style, theme, motion, reduced: motion === 'kurang', pixel: style === 'pixel',
    setStyle: (s) => { write('vc.style', s); putStyle(s) },
    setTheme: (t) => { write('vc.theme', t); putTheme(t) },
    setMotion: (m) => { write('vc.motion', m); setChosen(m) },
  }), [style, theme, motion])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
