import { useEffect, useState } from 'react'
import { api } from './api'
export type Contact = { kind: 'whatsapp' | 'wechat' | 'telegram' | 'telegram-channel' | 'telegram-group' | 'email' | 'email-business' | 'email-support' | 'email-security' | 'github' | 'repo' | 'linkedin'; value: string; url: string | null; qr?: string }
export type Site = { signup: boolean; externalWallet: boolean; terms: string; contact: Contact[]; donate: { crypto: { address: string; chainId: number; network: string; asset: string; token: string | null; explorer: string } | null; qris: { payload: string; merchant: string; city: string } | null; gopay: string | null } }
/** Semua alamat diatur pemilik situs di server dan sudah diperiksa di sana. null: memuat, false: gagal. */
export function useSite() {
  const [s, set] = useState<Site | null | false>(null), [n, again] = useState(0)
  useEffect(() => { let live = true; set(null); void api<Site>('GET', '/site').then((x) => live && set(x), () => live && set(false)); return () => { live = false } }, [n])
  return [s, () => again((x) => x + 1)] as const
}
/** Lapis kedua setelah pemeriksaan di server: hanya https dan mailto yang boleh menjadi tautan. */
export const safe = (u: string | null) => (u && /^(https:\/\/|mailto:)/.test(u) ? u : undefined)
