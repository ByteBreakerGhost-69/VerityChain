import { useEffect, useMemo, useRef, useState } from 'react'
import { Brand, PrefButtons } from '../App'
import { Link, go } from '../router'
import { useStore } from '../store'
import { CONTOH, RESULTS, ROLE, type Result } from '../data'
import { Fingerprint, RESULT_ICON, StateArt } from '../pixel/art'
import { Ghost, GhostHero, type Pose } from '../pixel/ghost'
import { Icon } from '../pixel/icons'
import { Button, Certificate, LinkButton, Switch } from '../ui'
import { usePauseOffscreen, useProgress, useThumb } from '../motion'
import { lang, t } from '../i18n'

const WHAT: [string, string, string, Pose, string][] = [
  [t('Penerbit'), t('Buat templat, terbitkan, dan cabut kredensial atas nama organisasimu.'), 'violet', 'write', '/masuk?lanjut=/organisasi-baru'],
  [t('Pemegang'), t('Simpan kredensial dan pilih apa yang dibagikan.'), 'coral', 'carry', '/masuk?daftar=1'],
  [t('Pemeriksa'), t('Periksa bukti tanpa akun dan tanpa melihat data yang tidak perlu.'), 'ink', 'search', '/verifikasi'],
]
const Roles = ({ onPick }: { onPick: (to: string) => void }) => <div className="roles">{WHAT.map(([n, d, hue, pose, to]) => <button key={n} className={`role hue-${hue}`} onClick={() => onPick(to)}><strong>{n}</strong><span>{d}</span><Ghost bare pose={pose} scale={6} /></button>)}</div>

const jumpTo = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'kurang' ? 'auto' : 'smooth' }) }
const ORIGINAL = t('Nara Wibisana lulus uji Pengelasan Bawah Air tahun 2026')
async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('')
}
function useSha(s: string) {
  const [h, setH] = useState('0'.repeat(64))
  useEffect(() => { let live = true; void sha(s).then((x) => live && setH(x)); return () => { live = false } }, [s])
  return h
}

export function Landing() {
  const { me, role } = useStore(), home = role ? ROLE[role].home : '/masuk'
  usePauseOffscreen()
  return (
    <div className="landing">
      <header className="topbar"><Brand /><nav aria-label={t('Halaman')} className="toplinks"><a href="#perjalanan" onClick={jumpTo('perjalanan')}>{t('Cara kerja')}</a><a href="#privasi" onClick={jumpTo('privasi')}>{t('Privasi')}</a><a href="#bukti" onClick={jumpTo('bukti')}>{t('Bukti')}</a><a href="#status" onClick={jumpTo('status')}>{t('Status')}</a></nav><PrefButtons /><LinkButton to={home} kind="primary">{me ? t('Buka') : t('Masuk')}</LinkButton></header>
      <main id="isi" tabIndex={-1}>
        <section className="hero">
          <div className="hero-copy"><h1 tabIndex={-1}><span className="sr">{t('Buktikan yang perlu saja.')}</span>{t('Buktikan|yang perlu|saja.').split('|').map((l, i) => <span key={l} className="line" aria-hidden>{[...l].map((c, k) => <i key={k} style={{ animationDelay: 120 + i * 130 + k * 32 + 'ms' }}>{c === ' ' ? '\u00a0' : c}</i>)}</span>)}</h1>
            <p>{t('Terbitkan, simpan, dan periksa kredensial digital tanpa membuka data pribadi yang tidak diminta.')}</p>
            <div className="actions"><LinkButton to={me ? home : '/masuk?daftar=1'} kind="primary">{me ? t('Buka aplikasi') : t('Mulai sekarang')}</LinkButton><LinkButton to="/verifikasi" kind="plain">{t('Periksa kredensial')}</LinkButton></div></div>
          <div className="hero-ghost"><GhostHero /></div>
        </section>
        <Statement />
        <Journey />
        <Disclosure />
        <Tamper />
        <Statuses />
        <section className="band"><h2>{t('Satu platform, tiga sudut pandang.')}</h2><p className="lead">{t('Setiap peran hanya melihat yang dibutuhkannya.')}</p><Roles onPick={(to) => go(to === '/verifikasi' ? to : me ? home : to)} /></section>
        <section className="closing"><h2>{t('Siap memulai?')}</h2><LinkButton to={me ? home : '/masuk?daftar=1'} kind="primary">{me ? t('Buka aplikasi') : t('Mulai sekarang')}</LinkButton><Ghost bare pose="wave" scale={11} /></section>
      </main>
      <footer className="foot"><Brand /><p>{t('Nara dan Akademi Teluk Senja di halaman ini adalah ilustrasi.')}</p><Link to="/verifikasi" className="textlink">{t('Periksa kredensial')}</Link><Link to="/kontak" className="textlink">{t('Kontak')}</Link><Link to="/dukung" className="textlink">{t('Dukung')}</Link></footer>
    </div>
  )
}

/** Kata dipisah "|"; yang diawali "*" adalah data pribadi. Bahasa Mandarin tidak memakai spasi antarkata. */
const WORDS = t('Setiap|kali|membuktikan|sesuatu,|*nama,|*nilai,|dan|*nomor|*induk|ikut|terbawa.|Seharusnya|tidak.').split('|').map((w): [string, boolean] => [w.replace('*', ''), w.startsWith('*')]), GAP = lang === 'zh' ? '' : ' '
/** Kalimat yang menyala kata demi kata saat digulir; data pribadi di dalamnya lalu tersensor. */
function Statement() {
  const ref = useProgress<HTMLElement>((p, el) => {
    const still = document.documentElement.dataset.motion === 'kurang'
    el.querySelectorAll<HTMLElement>('p > span').forEach((w, i) => {
      w.classList.toggle('lit', still || p * 1.45 > i / WORDS.length)
      w.classList.toggle('hid', still || p * 1.2 > 0.9 + (i % 5) * 0.03)
    })
  })
  return (
    <section className="statement" ref={ref}><div>
      <p className="sr">{t('Setiap kali membuktikan sesuatu, nama, nilai, dan nomor induk ikut terbawa. Seharusnya tidak.')}</p>
      <p aria-hidden>{WORDS.map(([w, s], i) => <span key={i} className={s ? 'secret' : ''}>{w}{GAP}</span>)}</p></div>
    </section>
  )
}

const STAGES = [
  [t('Diterbitkan.'), t('Akademi mengisi kredensial, lalu mengunci isinya dengan tanda tangan digital.')],
  [t('Dicatat.'), t('Hanya sidik digitalnya yang masuk ke log terbuka, yang isinya hanya bisa ditambah. Nama dan nilai tidak pernah ikut.')],
  [t('Disimpan.'), t('Kredensial masuk ke dompet pemegang. Dari sini, hanya pemegang yang bisa membagikannya.')],
  [t('Diperiksa.'), t('Pemeriksa melihat klaim yang dibuka saja, beserta status terbaru dari penerbit.')],
]
function Journey() {
  const [i, setI] = useState(0)
  const box = useRef<HTMLOListElement>(null)
  const c = useMemo(() => ({ ...CONTOH, claims: CONTOH.claims.slice(0, 4) }), [])
  const hex = useSha(ORIGINAL)
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setI(Number((e.target as HTMLElement).dataset.i))), { rootMargin: matchMedia('(max-width: 820px)').matches ? '-79% 0px -20% 0px' : '-50% 0px -49% 0px' })
    box.current!.querySelectorAll('li').forEach((l) => io.observe(l))
    return () => io.disconnect()
  }, [])
  return (
    <section className="journey" id="perjalanan">
      <h2>{t('Ikuti satu kredensial, dari terbit sampai diperiksa.')}</h2>
      <div className="journey-grid">
        <div className="jv-wrap"><div className={`jv at-${i}`} aria-hidden>
          <div className="jv-chain">{[0, 1, 2, 3, 4].map((k) => <i key={k} />)}</div>
          <div className="jv-bits">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ left: 8 + ((k * 37) % 84) + '%', animationDelay: -k * 0.17 + 's' }} />)}</div>
          <div className="jv-phone"><b>{t('Dompet')}</b></div>
          <div className="jv-card"><Certificate compact c={c} stamped hidden={i === 3 ? ['nama', 'skor'] : []} /></div>
          <div className="jv-print"><Fingerprint hex={hex} scale={5} /></div>
          <div className="jv-ok"><Icon n="check" s={24} />{t('Cocok dan masih berlaku')}</div>
          <div className="jv-ghost"><Ghost bare pose={(['write', 'idle', 'carry', 'search'] as const)[i]} scale={4} /></div>
          <div className="jv-dots">{STAGES.map(([t], k) => <i key={t} className={k <= i ? 'on' : ''} />)}</div>
        </div></div>
        <ol ref={box} className="jsteps">{STAGES.map(([t, b], k) => <li key={t} data-i={k} className={i === k ? 'on' : ''}><p><strong>{t}</strong> {b}</p></li>)}</ol>
      </div>
    </section>
  )
}

function Disclosure() {
  const c = CONTOH
  const [open, setOpen] = useState<string[]>(['bidang', 'tingkat'])
  return (
    <section className="band split" id="privasi">
      <div><h2>{t('Kamu yang memilih apa yang terlihat.')}</h2><p className="lead">{t('Galangan kapal bertanya apakah Nara kompeten mengelas di bawah air. Mereka tidak perlu tahu skor atau nomor pesertanya. Coba buka dan tutup setiap klaim.')}</p>
        <ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={t('Buka {0}', k.label)} on={open.includes(k.key)} onChange={(v) => setOpen(v ? [...open, k.key] : open.filter((x) => x !== k.key))}><span>{k.label}</span><em>{open.includes(k.key) ? t('Terlihat') : t('Tertutup')}</em></Switch></li>)}</ul></div>
      <div className="stage hue-sun"><p className="viewer"><Icon n="eye" s={24} />{t('Pemeriksa melihat {0} dari {1} klaim', open.length, c.claims.length)}</p><Certificate tilt c={c} hidden={c.claims.map((k) => k.key).filter((k) => !open.includes(k))} /></div>
    </section>
  )
}

function Tamper() {
  const [text, setText] = useState(ORIGINAL)
  const base = useSha(ORIGINAL), now = useSha(text)
  const same = base === now
  let diff = 0
  for (let i = 0; i < 64; i++) { let v = parseInt(base[i], 16) ^ parseInt(now[i], 16); while (v) { diff += v & 1; v >>= 1 } }
  return (
    <section className="inkband" id="bukti"><div>
      <h2>{t('Ubah satu huruf. Sidiknya berubah total.')}</h2>
      <p className="lead">{t('Sidik di kiri dicatat saat kredensial terbit. Sunting kalimatnya, lalu lihat sidik di kanan dihitung ulang dengan SHA-256 langsung di perambanmu.')}</p>
      <div className="tamper">
        <figure><Fingerprint hex={base} /><figcaption>{t('Saat diterbitkan')}<code>{base.slice(0, 16)}</code></figcaption></figure>
        <div className="tamper-mid"><label htmlFor="isi-surat">{t('Isi kredensial')}</label><textarea id="isi-surat" rows={3} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} />
          <p className={'verdict ' + (same ? 'ok' : 'no')} role="status"><Icon n={same ? 'check' : 'x'} s={24} />{same ? t('Cocok. Isinya sama seperti saat diterbitkan.') : t('Tidak cocok. {0} dari 256 titik berbeda.', diff)}</p>
          <Button disabled={same} onClick={() => setText(ORIGINAL)}>{t('Kembalikan isi asli')}</Button></div>
        <figure><Fingerprint hex={now} compare={base} /><figcaption>{t('Isi sekarang')}<code>{now.slice(0, 16)}</code></figcaption></figure>
      </div>
      <div className="proves">
        <div><h3>{t('Yang bisa dibuktikan')}</h3><ul><li><Icon n="check" s={24} />{t('Isinya tidak berubah sejak ditandatangani.')}</li><li><Icon n="check" s={24} />{t('Penerbit mana yang menandatangani.')}</li><li><Icon n="check" s={24} />{t('Statusnya saat diperiksa.')}</li></ul></div>
        <div><h3>{t('Yang tidak bisa dibuktikan')}</h3><ul><li><Icon n="x" s={24} />{t('Bahwa pernyataan penerbit itu benar.')}</li><li><Icon n="x" s={24} />{t('Bahwa pembawanya adalah pemiliknya.')}</li><li><Icon n="x" s={24} />{t('Bahwa penerbitnya tidak pernah keliru.')}</li></ul></div>
      </div></div>
    </section>
  )
}

const ORDER: [Result, string][] = [['valid', t('Berlaku')], ['expired', t('Kedaluwarsa')], ['suspended', t('Ditangguhkan')], ['revoked', t('Dicabut')], ['tampered', t('Tidak cocok')], ['unknown', t('Tidak ditemukan')], ['malformed', t('Tidak terbaca')], ['unavailable', t('Belum pasti')]]
function Statuses() {
  const [s, setS] = useState<Result>('valid')
  const r = RESULTS[s], pick = useThumb<HTMLDivElement>()
  return (
    <section className="band" id="status">
      <h2>{t('Delapan jawaban yang jujur.')}</h2>
      <p className="lead">{t('Saat sistem tidak tahu, sistem bilang tidak tahu. Pilih satu untuk melihat artinya.')}</p>
      <div className="statuses"><div className="pick" ref={pick} role="group" aria-label={t('Status')}>{ORDER.map(([k, l]) => <button key={k} aria-pressed={s === k} onClick={() => setS(k)}><Icon n={RESULT_ICON[k]} s={24} />{l}</button>)}</div>
        <div className={'answer res-' + s} aria-live="polite"><div key={s}><StateArt state={s} size={144} /><h3>{r.title}</h3><p>{r.body}</p><p><b>{t('Langkah berikutnya:')}</b> {r.next}</p></div></div></div>
    </section>
  )
}
