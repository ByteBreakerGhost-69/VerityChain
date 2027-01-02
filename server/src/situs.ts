import { getAddress, isAddress } from 'viem'
import { config } from './config.ts'

/**
 * Kontak dan dukungan. Semua berasal dari variabel lingkungan milik pemilik situs.
 * Kanal yang kosong atau salah tidak ditampilkan: lebih baik tidak ada daripada mengarahkan orang ke alamat yang keliru.
 */
type Env = Record<string, string | undefined>
export type Contact = { kind: 'whatsapp' | 'wechat' | 'telegram' | 'telegram-channel' | 'telegram-group' | 'email' | 'email-business' | 'email-support' | 'email-security' | 'github' | 'repo' | 'linkedin'; value: string; url: string | null; qr?: string }
export type Crypto = { address: string; chainId: number; network: string; asset: string; token: string | null; explorer: string }
export type Qris = { payload: string; merchant: string; city: string }
export type Site = { contact: Contact[]; donate: { crypto: Crypto | null; qris: Qris | null; gopay: string | null } }

/** Hanya jaringan utama. Jaringan uji seperti Base Sepolia sengaja tidak ada: koinnya tidak bernilai. */
const MAINNET: Record<number, { network: string; coin: string; explorer: string }> = {
  1: { network: 'Ethereum', coin: 'ETH', explorer: 'https://etherscan.io' }, 10: { network: 'OP Mainnet', coin: 'ETH', explorer: 'https://optimistic.etherscan.io' },
  137: { network: 'Polygon', coin: 'POL', explorer: 'https://polygonscan.com' }, 8453: { network: 'Base', coin: 'ETH', explorer: 'https://basescan.org' }, 42161: { network: 'Arbitrum One', coin: 'ETH', explorer: 'https://arbiscan.io' },
}
/** Alamat https di domain yang diizinkan, tanpa nama pengguna atau port titipan. */
function link(s: string, hosts: string[]) {
  let u: URL
  try { u = new URL(s) } catch { throw new Error('bukan alamat web') }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) throw new Error('harus https biasa')
  if (!hosts.some((h) => (h.startsWith('*.') ? u.hostname.endsWith(h.slice(1)) : u.hostname === h))) throw new Error(`domain harus ${hosts.join(' atau ')}`)
  return u.href
}
const match = (s: string, r: RegExp, why: string) => { if (!r.test(s)) throw new Error(why); return s }
const MAIL = /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[a-z]{2,}$/i

/** QRIS (EMV QR): TLV, CRC-16/CCITT di bagian akhir, negara ID, rupiah, dan jenis statis supaya tidak kedaluwarsa. */
export function parseQris(s: string): Qris {
  const tag = new Map<string, string>()
  for (let i = 0; i < s.length;) {
    const n = Number(s.slice(i + 2, i + 4))
    if (!/^\d{4}$/.test(s.slice(i, i + 4)) || i + 4 + n > s.length) throw new Error('isi QRIS rusak')
    tag.set(s.slice(i, i + 2), s.slice(i + 4, i + 4 + n)); i += 4 + n
  }
  let crc = 0xffff
  for (const b of Buffer.from(s.slice(0, -4))) { crc ^= b << 8; for (let k = 0; k < 8; k++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff }
  if (!s.slice(-8).startsWith('6304') || s.slice(-4).toUpperCase() !== crc.toString(16).toUpperCase().padStart(4, '0')) throw new Error('kode pemeriksa QRIS tidak cocok')
  if (tag.get('00') !== '01' || tag.get('58') !== 'ID' || tag.get('53') !== '360') throw new Error('bukan QRIS Indonesia')
  if (tag.get('01') === '12') throw new Error('QRIS dinamis hanya untuk satu pembayaran. Gunakan QRIS statis')
  if (!tag.get('59')) throw new Error('QRIS tanpa nama pedagang')
  return { payload: s, merchant: tag.get('59')!, city: tag.get('60') ?? '' }
}
function crypto(env: Env): Crypto | null {
  const address = env.DONATE_CRYPTO_ADDRESS?.trim(), id = env.DONATE_CHAIN_ID?.trim(), asset = env.DONATE_ASSET?.trim(), token = env.DONATE_TOKEN?.trim()
  if (!address && !id && !asset && !token) return null
  if (!address || !id || !asset) throw new Error('isi DONATE_CRYPTO_ADDRESS, DONATE_CHAIN_ID, dan DONATE_ASSET bersama-sama')
  // Huruf besar-kecil alamat adalah kode pemeriksa (EIP-55), jadi salah ketik ketahuan
  const check = (a: string, name: string) => { if (!isAddress(a) || getAddress(a) !== a || /^0x0{40}$/.test(a)) throw new Error(`${name} salah atau tidak memakai huruf besar-kecil asli dari dompet`); return a }
  const net = MAINNET[Number(id)]
  if (!net) throw new Error(`jaringan ${id} tidak didukung untuk dukungan sungguhan`)
  match(asset, /^[A-Za-z0-9.]{2,12}$/, 'nama aset salah')
  if (asset === net.coin ? !!token : !token) throw new Error(asset === net.coin ? `${asset} adalah koin bawaan, kosongkan DONATE_TOKEN` : `isi DONATE_TOKEN dengan alamat kontrak ${asset}`)
  return { address: check(address, 'DONATE_CRYPTO_ADDRESS'), chainId: Number(id), network: net.network, asset, token: token ? check(token, 'DONATE_TOKEN') : null, explorer: `${net.explorer}/address/${address}` }
}

export function readSite(env: Env): { site: Site; problems: string[] } {
  const problems: string[] = [], contact: Contact[] = []
  const take = <T,>(name: string, f: (v: string) => T): T | null => { const v = env[name]?.trim(); if (!v) return null; try { return f(v) } catch (e) { problems.push(`${name}: ${(e as Error).message}`); return null } }
  const add = (name: string, f: (v: string) => Contact) => { const c = take(name, f); if (c) contact.push(c) }
  add('CONTACT_WHATSAPP', (v) => { const n = match(v.replace(/[\s()+-]/g, ''), /^[1-9]\d{7,14}$/, 'tulis nomor lengkap dengan kode negara, misalnya 628...'), text = env.CONTACT_WHATSAPP_TEXT?.trim().slice(0, 300); return { kind: 'whatsapp', value: '+' + n, url: `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}` } })
  add('CONTACT_WECHAT_ID', (v) => { const qr = take('CONTACT_WECHAT_QR', (q) => link(q, ['u.wechat.com', 'weixin.qq.com'])); return { kind: 'wechat', value: match(v, /^[A-Za-z][\w-]{5,19}$/, 'WeChat ID salah'), url: null, ...(qr && { qr }) } })
  const tg = (v: string) => (v.startsWith('https://') ? link(v, ['t.me']) : `https://t.me/${match(v.replace(/^@/, ''), /^[A-Za-z]\w{4,31}$/, 'nama Telegram salah')}`)
  for (const [name, kind] of [['CONTACT_TELEGRAM', 'telegram'], ['CONTACT_TELEGRAM_CHANNEL', 'telegram-channel'], ['CONTACT_TELEGRAM_GROUP', 'telegram-group']] as const) add(name, (v) => { const url = tg(v); return { kind, value: url.slice('https://'.length), url } })
  for (const [name, kind] of [['CONTACT_EMAIL', 'email'], ['CONTACT_EMAIL_BUSINESS', 'email-business'], ['CONTACT_EMAIL_SUPPORT', 'email-support'], ['CONTACT_EMAIL_SECURITY', 'email-security']] as const) add(name, (v) => ({ kind, value: match(v, MAIL, 'alamat surel salah'), url: 'mailto:' + v }))
  contact.push({ kind: 'repo', value: 'ByteBreakerGhost-69/VerityChain', url: 'https://github.com/ByteBreakerGhost-69/VerityChain' })
  add('CONTACT_GITHUB', (v) => { const n = match(v.replace(/^@/, ''), /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/, 'nama GitHub salah'); return { kind: 'github', value: n, url: 'https://github.com/' + n } })
  add('CONTACT_LINKEDIN', (v) => { const url = link(v, ['linkedin.com', '*.linkedin.com']); match(url, /linkedin\.com\/(in|company)\/[^/?#]+/, 'harus alamat profil atau perusahaan'); return { kind: 'linkedin', value: decodeURIComponent(url.match(/\/(?:in|company)\/([^/?#]+)/)![1]), url } })
  let coin: Crypto | null = null
  try { coin = crypto(env) } catch (e) { problems.push('Dukungan kripto: ' + (e as Error).message) }
  return { problems, site: { contact, donate: { crypto: coin, qris: take('DONATE_QRIS', parseQris), gopay: take('DONATE_GOPAY_URL', (v) => link(v, ['gopay.co.id', '*.gopay.co.id', 'gojek.link'])) } } }
}
export const { site, problems } = readSite(process.env)
/** RFC 9116. Hanya ada jika pemilik mengisi surel keamanan. */
export function securityTxt(now = new Date()) {
  const s = site.contact.find((c) => c.kind === 'email-security')
  return s ? `Contact: ${s.url}\nExpires: ${new Date(Math.floor(+now / 864e5) * 864e5 + 180 * 864e5).toISOString()}\nPreferred-Languages: id, en, zh\nCanonical: ${config.origin}/.well-known/security.txt\n` : null
}
