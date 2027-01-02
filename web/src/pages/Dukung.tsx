import { safe, useSite } from '../situs'
import { Button, CopyButton, Empty, Page } from '../ui'
import { QR } from '../qr'
import { Icon } from '../pixel/icons'
import { Link } from '../router'
import { t } from '../i18n'

/** Hanya menampilkan tujuan resmi. Situs ini tidak pernah menyentuh dana, meminta koneksi dompet, atau menyatakan pembayaran berhasil. */
export default function Dukung() {
  const [site, retry] = useSite()
  if (site === null) return <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /></div>
  if (site === false) return <Empty pose="calm" title={t('Halaman dukungan belum bisa dimuat')} body={t('Periksa koneksimu, lalu coba lagi.')} action={<Button kind="primary" onClick={retry}>{t('Coba lagi')}</Button>} />
  const { crypto: k, qris, gopay } = site.donate
  const closed = <><p>{t('Belum dibuka.')}</p><p className="hint">{t('Kalau ada yang meminta kiriman atas nama VerityChain lewat cara ini, jangan dikirim.')}</p></>
  return (
    <Page title={t('Dukung VerityChain')} lead={t('Dukunganmu sukarela dan membantu kami merawat VerityChain.')} art={{ hue: 'sun', pose: 'wave' }}>
      <p className="notice st-active"><Icon n="check" s={22} /><span>{t('Dukungan tidak memengaruhi penerbitan, akses, maupun hasil pemeriksaan kredensial siapa pun.')}</span></p>
      <div className="split-app">
        <section className="panel"><h2>MetaMask</h2>{k ? <><QR text={k.address} label={t('Kode QR alamat dompet')} />
          <dl className="meta"><div><dt>{t('Jaringan')}</dt><dd>{k.network} ({k.chainId})</dd></div><div><dt>{t('Aset')}</dt><dd>{k.asset}</dd></div>{k.token && <div><dt>{t('Kontrak token')}</dt><dd><code className="wrap">{k.token}</code></dd></div>}<div><dt>{t('Alamat')}</dt><dd><code className="wrap">{k.address}</code></dd></div></dl>
          <div className="actions"><CopyButton text={k.address} label={t('Salin alamat')} /><a className="btn btn-plain" href={safe(k.explorer)} target="_blank" rel="noreferrer noopener">{t('Lihat di penjelajah blok')}</a></div>
          <p className="hint">{t('Kirim hanya {0} di jaringan {1}. Aset atau jaringan lain bisa hilang selamanya. Sebelum mengirim, cocokkan alamat di dompetmu dengan alamat di halaman ini.', k.asset, k.network)}</p></> : closed}</section>
        <section className="panel"><h2>GoPay</h2>{qris || gopay ? <>{qris && <><QR text={qris.payload} label={t('Kode QRIS')} /><dl className="meta"><div><dt>{t('Atas nama')}</dt><dd>{qris.merchant}</dd></div>{qris.city && <div><dt>{t('Kota')}</dt><dd>{qris.city}</dd></div>}</dl><p className="hint">{t('Pindai dengan GoPay atau aplikasi lain yang menerima QRIS. Pastikan nama yang muncul sama dengan di atas sebelum membayar.')}</p></>}{gopay && <div className="actions"><a className="btn btn-primary" href={safe(gopay)} target="_blank" rel="noreferrer noopener">{t('Buka GoPay')}</a></div>}</> : closed}</section>
      </div>
      <section className="panel"><h2>{t('Yang perlu kamu tahu')}</h2><ul className="facts"><li>{t('Kami tidak pernah meminta frasa pemulihan, kunci privat, PIN, atau kode OTP.')}</li><li>{t('Situs ini tidak memantau pembayaran. Lihat statusnya di aplikasi yang kamu pakai untuk mengirim.')}</li><li>{t('Situs ini tidak mencatat siapa yang mendukung atau berapa jumlahnya.')}</li></ul><p className="actions"><Link to="/kontak" className="textlink">{t('Ada pertanyaan? Hubungi kami')}</Link></p></section>
    </Page>
  )
}
