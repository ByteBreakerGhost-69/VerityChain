import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SiteFooter, SiteHeader, jump } from '../site'
import { go } from '../router'
import { useStore } from '../store'
import { useSite } from '../situs'
import { CONTOH, ROLE } from '../data'
import { Fingerprint } from '../pixel/art'
import { Ghost, GhostHero, type Pose } from '../pixel/ghost'
import { Icon, type IconName } from '../pixel/icons'
import { Button, Certificate, Field, LinkButton, Switch } from '../ui'
import { usePrefs } from '../prefs'
import { usePauseOffscreen, useProgress, useThumb } from '../motion'
import { lang, live, t } from '../i18n'

const ORIGINAL = live(() => t('Nara Wibisana lulus uji Pengelasan Bawah Air tahun 2026'))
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
  const { me, role } = useStore(), home = role ? ROLE()[role].home : '/masuk'
  const [site] = useSite(), closed = !!site && !site.signup
  usePauseOffscreen()
  return (
    <div className="landing">
      <SiteHeader />
      <main id="isi" tabIndex={-1}>
        <section className="hero">
          <div className="hero-copy"><h1 tabIndex={-1} key={lang}><span className="sr">{t('Buktikan yang perlu saja.')}</span>{t('Buktikan|yang perlu|saja.').split('|').map((l, i) => <span key={l} className="line" aria-hidden>{[...l].map((c, k) => <i key={k} style={{ animationDelay: 120 + i * 130 + k * 32 + 'ms' }}>{c === ' ' ? '\u00a0' : c}</i>)}</span>)}</h1>
            <p>{t('Terbitkan, simpan, dan periksa kredensial digital tanpa membuka data pribadi yang tidak diminta.')}</p>
            <div className="actions">{me ? <LinkButton to={home} kind="primary">{t('Buka aplikasi')}</LinkButton> : <LinkButton to="/verifikasi" kind="primary">{t('Periksa kredensial')}</LinkButton>}<Button onClick={() => jump('perjalanan')}>{t('Lihat cara kerjanya')}</Button></div></div>
          <div className="hero-ghost"><GhostHero /><HeroCard /></div>
        </section>
        <div className="quick-wrap"><Quick /></div>
        <About />
        <Statement />
        <Journey />
        <Disclosure />
        <Features />
        <Paths home={me ? home : null} closed={closed} />
        <Tamper />
        <Faq closed={closed} />
        <section className="closing"><h2>{t('Punya kode untuk diperiksa?')}</h2><LinkButton to="/verifikasi" kind="primary">{t('Periksa kredensial')}</LinkButton><Ghost bare pose="search" scale={11} /></section>
      </main>
      <SiteFooter />
    </div>
  )
}

/** Kredensial contoh yang membuka dan menyensor isinya sendiri, satu keperluan demi satu keperluan. */
const ASKS = live((): [string, string[]][] => [[t('Untuk melamar kerja'), ['bidang']], [t('Untuk mendaftar studi'), ['nama', 'bidang', 'skor']], [t('Untuk masuk lokasi kerja'), ['nama', 'bidang']]])
function HeroCard() {
  const { reduced } = usePrefs(), [i, setI] = useState(0), c = { ...CONTOH(), claims: CONTOH().claims.filter((k) => ['nama', 'bidang', 'skor'].includes(k.key)) }, [why, open] = ASKS()[i]
  useEffect(() => { if (reduced) return; const id = setInterval(() => { if (!document.hidden) setI((x) => (x + 1) % 3) }, 3400); return () => clearInterval(id) }, [reduced])
  return <div className="hero-card" aria-hidden><p key={i}><Icon n="eye" s={18} />{why}</p><Certificate compact c={c} hidden={c.claims.map((k) => k.key).filter((k) => !open.includes(k))} /></div>
}

/** Jalan pintas untuk pengunjung yang sudah memegang kode. Pemeriksaannya sendiri terjadi di halaman verifikasi. */
function Quick() {
  const [v, setV] = useState('')
  const send = (e: FormEvent) => { e.preventDefault(); go('/verifikasi' + (v.trim() ? '?kode=' + encodeURIComponent(v.trim()) : '')) }
  return <form className="quick" onSubmit={send}><Field label={t('Sudah punya kode?')} placeholder="PR-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={v} onChange={(e) => setV(e.target.value)} /><Button type="submit" kind="primary" icon="search">{t('Periksa')}</Button><p>{t('Tanpa akun. Hasilnya keluar dalam hitungan detik.')}</p></form>
}

const ABOUT = live((): [string, string][] => [
  [t('Masalahnya'), t('Berkas pindaian mudah diubah. Mengirimnya juga berarti mengirim semua data di dalamnya.')],
  [t('Caranya'), t('Tanda tangan digital mengunci isi kredensial. Kalau satu huruf berubah, pemeriksaannya gagal.')],
  [t('Untuk siapa'), t('Lembaga yang menerbitkan, orang yang memilikinya, dan siapa pun yang perlu memeriksanya.')],
])
const About = () => (
  <section className="band about"><div><h2>{t('Kredensial yang bisa diperiksa siapa pun.')}</h2><p className="lead">{t('Lembaga menerbitkan sertifikat bertanda tangan digital. Pemiliknya menyimpannya di dompet dan memilih bagian mana yang diperlihatkan. Pemeriksa cukup memasukkan kode untuk tahu apakah sertifikat itu asli dan masih berlaku.')}</p></div>
    <dl>{ABOUT().map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>
)

/** Kata dipisah "|"; yang diawali "*" adalah data pribadi. Bahasa Mandarin tidak memakai spasi antarkata. */
const WORDS = live(() => t('Setiap|kali|membuktikan|sesuatu,|*nama,|*nilai,|dan|*nomor|*induk|ikut|terbawa.|Seharusnya|tidak.').split('|').map((w): [string, boolean] => [w.replace('*', ''), w.startsWith('*')]))
/** Kalimat yang menyala kata demi kata saat digulir; data pribadi di dalamnya lalu tersensor. */
function Statement() {
  const words = WORDS(), gap = lang === 'zh' ? '' : ' '
  const ref = useProgress<HTMLElement>((p, el) => {
    const still = document.documentElement.dataset.motion === 'kurang'
    el.querySelectorAll<HTMLElement>('p > span').forEach((w, i) => {
      w.classList.toggle('lit', still || p * 1.45 > i / words.length)
      w.classList.toggle('hid', still || p * 1.2 > 0.9 + (i % 5) * 0.03)
    })
  })
  return (
    <section className="statement" ref={ref}><div>
      <p className="sr">{t('Setiap kali membuktikan sesuatu, nama, nilai, dan nomor induk ikut terbawa. Seharusnya tidak.')}</p>
      <p aria-hidden>{words.map(([w, s], i) => <span key={i} className={s ? 'secret' : ''}>{w}{gap}</span>)}</p></div>
    </section>
  )
}

const STAGES = live((): [string, string][] => [
  [t('Diterbitkan.'), t('Akademi mengisi kredensial, lalu mengunci isinya dengan tanda tangan digital.')],
  [t('Dicatat.'), t('Hanya sidik digitalnya yang masuk ke log terbuka, yang isinya hanya bisa ditambah. Nama dan nilai tidak pernah ikut.')],
  [t('Disimpan.'), t('Kredensial masuk ke dompet pemegang. Dari sini, hanya pemegang yang bisa membagikannya.')],
  [t('Diperiksa.'), t('Pemeriksa melihat klaim yang dibuka saja, beserta status terbaru dari penerbit.')],
])
function Journey() {
  const [i, setI] = useState(0)
  const box = useRef<HTMLOListElement>(null)
  const c = { ...CONTOH(), claims: CONTOH().claims.slice(0, 4) }
  const hex = useSha(ORIGINAL())
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setI(Number((e.target as HTMLElement).dataset.i))), { rootMargin: matchMedia('(max-width: 820px)').matches ? '-79% 0px -20% 0px' : '-50% 0px -49% 0px' })
    box.current!.querySelectorAll('li').forEach((l) => io.observe(l))
    return () => io.disconnect()
  }, [])
  return (
    <section className="journey" id="perjalanan">
      <h2>{t('Ikuti satu kredensial, dari terbit sampai diperiksa.')}</h2><p className="sample">{t('Nara dan Akademi Teluk Senja di halaman ini adalah ilustrasi.')}</p>
      <div className="journey-grid">
        <div className="jv-wrap"><div className={`jv at-${i}`} aria-hidden>
          <div className="jv-chain">{[0, 1, 2, 3, 4].map((k) => <i key={k} />)}</div>
          <div className="jv-bits">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ left: 8 + ((k * 37) % 84) + '%', animationDelay: -k * 0.17 + 's' }} />)}</div>
          <div className="jv-phone"><b>{t('Dompet')}</b></div>
          <div className="jv-card"><Certificate compact c={c} stamped hidden={i === 3 ? ['nama', 'skor'] : []} /></div>
          <div className="jv-print"><Fingerprint hex={hex} scale={5} /></div>
          <div className="jv-ok"><Icon n="check" s={24} />{t('Cocok dan masih berlaku')}</div>
          <div className="jv-ghost"><Ghost bare pose={(['write', 'idle', 'carry', 'search'] as const)[i]} scale={4} /></div>
          <div className="jv-dots">{STAGES().map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        </div></div>
        <ol ref={box} className="jsteps">{STAGES().map(([a, b], k) => <li key={k} data-i={k} className={i === k ? 'on' : ''}><p><strong>{a}</strong> {b}</p></li>)}</ol>
      </div>
    </section>
  )
}

function Disclosure() {
  const c = CONTOH()
  const [open, setOpen] = useState<string[]>(['bidang', 'tingkat'])
  return (
    <section className="band split" id="privasi">
      <div><h2>{t('Kamu yang memilih apa yang terlihat.')}</h2><p className="lead">{t('Galangan kapal bertanya apakah Nara kompeten mengelas di bawah air. Mereka tidak perlu tahu skor atau nomor pesertanya. Coba buka dan tutup setiap klaim.')}</p>
        <ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={t('Buka {0}', k.label)} on={open.includes(k.key)} onChange={(v) => setOpen(v ? [...open, k.key] : open.filter((x) => x !== k.key))}><span>{k.label}</span><em>{open.includes(k.key) ? t('Terlihat') : t('Tertutup')}</em></Switch></li>)}</ul><p className="sample">{t('Contoh ilustrasi. Orang dan lembaganya karangan.')}</p></div>
      <div className="stage hue-sun"><p className="viewer"><Icon n="eye" s={24} />{t('Pemeriksa melihat {0} dari {1} klaim', open.length, c.claims.length)}</p><Certificate tilt c={c} hidden={c.claims.map((k) => k.key).filter((k) => !open.includes(k))} /></div>
    </section>
  )
}

const FEATURES = live((): [IconName, string, string][] => [
  ['stamp', t('Tanda tangan penerbit'), t('Setiap kredensial ditandatangani dengan kunci milik penerbitnya.')],
  ['eye', t('Buka sebagian saja'), t('Pemegang memilih klaim yang terlihat. Nilai lainnya tidak dikirim ke pemeriksa.')],
  ['clock', t('Status terbaru'), t('Penerbit bisa menangguhkan atau mencabut, dan pemeriksa langsung melihatnya.')],
  ['lock', t('Bukti dari perangkat'), t('Pemegang bisa menjawab permintaan langsung dari perangkatnya. Salinan berkas saja tidak cukup.')],
  ['scroll', t('Log terbuka'), t('Sidik setiap kredensial dicatat di log yang hanya bisa ditambah, jadi perubahan diam-diam ketahuan.')],
  ['tools', t('Jejak audit'), t('Penerbitan, pencabutan, dan perubahan anggota tercatat tanpa menyalin isi kredensialnya.')],
])
const Features = () => (
  <section className="band"><h2>{t('Yang sudah bisa dipakai.')}</h2><ul className="features">{FEATURES().map(([n, a, b]) => <li key={n}><Icon n={n} s={28} /><h3>{a}</h3><p>{b}</p></li>)}</ul>
    <p className="sample">{t('Pencatatan ke blockchain masih eksperimental dan tidak aktif di beta publik ini.')}</p></section>
)

type Who = 'penerbit' | 'pemegang' | 'pemeriksa'
const PATHS = live((): Record<Who, { name: string; lead: string; hue: string; pose: Pose; steps: string[] }> => ({
  penerbit: { name: t('Penerbit'), lead: t('Lembaga yang mengeluarkan kredensial.'), hue: 'violet', pose: 'write', steps: [t('Ajukan organisasi, lalu tunggu peninjauan.'), t('Susun templat: klaim apa saja yang ada, dan mana yang sensitif.'), t('Isi data penerima, tinjau, lalu tanda tangani.'), t('Tangguhkan atau cabut kalau ada yang berubah.')] },
  pemegang: { name: t('Pemegang'), lead: t('Orang yang namanya ada di kredensial.'), hue: 'sun', pose: 'carry', steps: [t('Buat akun dengan surel yang dikenal penerbitmu.'), t('Kredensialmu masuk ke dompet.'), t('Pilih klaim yang dibuka, lalu bagikan kodenya.'), t('Tarik aksesnya kapan saja.')] },
  pemeriksa: { name: t('Pemeriksa'), lead: t('Siapa pun yang perlu memastikan keasliannya.'), hue: 'mint', pose: 'search', steps: [t('Minta kode dari pemegang, atau buat permintaan bukti langsung.'), t('Masukkan kodenya. Kamu tidak perlu akun.'), t('Baca hasilnya, lalu cocokkan identitas orangnya.')] },
}))
function Paths({ home, closed }: { home: string | null; closed: boolean }) {
  const [who, setWho] = useState<Who>('pemeriksa'), p = PATHS()[who], seg = useThumb<HTMLDivElement>()
  return (
    <section className="band" id="alur"><h2>{t('Satu platform, tiga sudut pandang.')}</h2><p className="lead">{t('Setiap peran hanya melihat yang dibutuhkannya.')}</p>
      <div className="seg big" role="group" aria-label={t('Pilih peran')} ref={seg}>{(Object.keys(PATHS()) as Who[]).map((k) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)}>{PATHS()[k].name}</button>)}</div>
      <div className={`path hue-${p.hue}`}><div aria-live="polite"><h3>{p.lead}</h3><ol>{p.steps.map((x, i) => <li key={who + i}><b>{i + 1}</b><span>{x}</span></li>)}</ol>
        {who === 'pemeriksa' ? <LinkButton to="/verifikasi" kind="primary">{t('Periksa kredensial')}</LinkButton> : closed && !home ? <p className="path-note"><Icon n="clock" s={20} />{t('Pendaftaran belum dibuka di beta ini. Memeriksa kredensial sudah bisa.')}</p> : <LinkButton to={who === 'penerbit' ? (home ? '/organisasi-baru' : '/masuk?lanjut=/organisasi-baru') : home ?? '/masuk?daftar=1'} kind="primary">{who === 'penerbit' ? t('Ajukan organisasi') : home ? t('Buka aplikasi') : t('Buat akun')}</LinkButton>}</div>
        <Ghost key={who} bare pose={p.pose} scale={11} /></div></section>
  )
}

const FAQ = live((): [string, string, 'closed'?][] => [
  [t('Apakah saya perlu akun untuk memeriksa?'), t('Tidak. Cukup masukkan kode dari pemegang kredensial.')],
  [t('Apakah hasilnya sama dengan pengesahan resmi?'), t('Tidak. Hasilnya membuktikan siapa yang menandatangani dan bahwa isinya tidak berubah. Pengakuan resmi tetap mengikuti aturan lembaga dan negara yang bersangkutan.')],
  [t('Apa yang terjadi kalau kredensial dicabut?'), t('Pemeriksa langsung melihat status dicabut, termasuk lewat kode yang sudah dibagikan sebelumnya.')],
  [t('Apakah data saya masuk ke blockchain?'), t('Tidak. Nama dan isi klaim tidak pernah dicatat di log maupun blockchain. Log hanya berisi sidik digital.')],
  [t('Bisakah saya mengunggah ijazah atau transkrip?'), t('Belum. VerityChain memakai data terstruktur yang ditandatangani penerbit, dan tidak menyimpan berkas dokumen.')],
  [t('Apakah VerityChain sudah diaudit?'), t('Belum ada audit keamanan independen. Selama masa beta, jangan jadikan hasilnya satu-satunya dasar untuk keputusan penting.')],
  [t('Kenapa pendaftaran belum dibuka?'), t('Pengiriman surel untuk konfirmasi akun sedang disiapkan. Memeriksa kredensial tetap bisa tanpa akun.'), 'closed'],
])
const Faq = ({ closed }: { closed: boolean }) => <section className="band faq" id="tanya"><h2>{t('Yang sering ditanyakan.')}</h2><div>{FAQ().filter(([, , x]) => !x || closed).map(([q, a]) => <details key={q}><summary>{q}<Icon n="plus" s={20} /></summary><p>{a}</p></details>)}</div></section>
function Tamper() {
  // null berarti belum disunting, jadi kalimat contohnya ikut berganti bahasa
  const [edit, setText] = useState<string | null>(null), text = edit ?? ORIGINAL()
  const base = useSha(ORIGINAL()), now = useSha(text)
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
          <Button disabled={same} onClick={() => setText(null)}>{t('Kembalikan isi asli')}</Button></div>
        <figure><Fingerprint hex={now} compare={base} /><figcaption>{t('Isi sekarang')}<code>{now.slice(0, 16)}</code></figcaption></figure>
      </div>
      <div className="proves">
        <div><h3>{t('Yang bisa dibuktikan')}</h3><ul><li><Icon n="check" s={24} />{t('Isinya tidak berubah sejak ditandatangani.')}</li><li><Icon n="check" s={24} />{t('Penerbit mana yang menandatangani.')}</li><li><Icon n="check" s={24} />{t('Statusnya saat diperiksa.')}</li></ul></div>
        <div><h3>{t('Yang tidak bisa dibuktikan')}</h3><ul><li><Icon n="x" s={24} />{t('Bahwa pernyataan penerbit itu benar.')}</li><li><Icon n="x" s={24} />{t('Bahwa pembawanya adalah pemiliknya.')}</li><li><Icon n="x" s={24} />{t('Bahwa penerbitnya tidak pernah keliru.')}</li></ul></div>
      </div></div>
    </section>
  )
}
