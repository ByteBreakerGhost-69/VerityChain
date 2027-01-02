import { PubPage } from '../site'
import { Link } from '../router'
import { useSite } from '../situs'
import { live, locale, t, tn } from '../i18n'

type Part = [title: string, ...text: string[]]
/** Isi halaman ini harus cocok dengan kode: masa simpan di server/src/bersih.ts, isi surel di surat.ts, dan kolom yang disegel di kunci.ts. */
const PRIVASI = live((): Part[] => [
  [t('Siapa yang bertanggung jawab'), t('Untuk data akunmu, VerityChain yang menentukan cara dan tujuan pemakaiannya. Untuk isi kredensial, penerbitnya yang menentukan; kami hanya menyimpan dan memprosesnya atas nama mereka.')],
  [t('Data yang kami simpan'),
    t('Akun: nama, surel, bahasa pilihanmu, dan kata sandi dalam bentuk hash yang tidak bisa dibaca kembali.'), t('Sesi: jenis peramban dan kapan terakhir dipakai, supaya kamu bisa mengenali perangkatmu.'), t('Kredensial: isinya tersimpan terenkripsi, bersama status dan riwayatnya.'),
    t('Berbagi bukti: kepada siapa, untuk apa, klaim mana yang dibuka, dan berapa kali diperiksa.'), t('Jejak audit: tindakan penting dengan nama samaran, tanpa isi klaim.'), t('Alamat internet: hanya sebagai kode acak untuk membatasi percobaan berlebihan, paling lama dua hari. Penyedia hosting kami bisa mencatat alamat aslinya di log mereka.')],
  [t('Untuk apa dipakai'), t('Hanya untuk menjalankan layanan: membuka akunmu, menerbitkan dan memeriksa kredensial, mengirim surel tentang akunmu, dan mencegah penyalahgunaan.'), t('Kami tidak menjual data, tidak memasang iklan, dan tidak memakai pelacak atau analitik pihak ketiga.'), t('Kami hanya memakai satu cookie untuk menjaga kamu tetap masuk. Pilihan bahasa dan tampilan disimpan di perangkatmu sendiri.')],
  [t('Siapa yang ikut memproses'), t('Vercel menjalankan situs, Neon menyimpan database di Singapura, dan Brevo mengirim surel. Artinya datamu diproses di luar Indonesia.'), t('Pemeriksa hanya melihat klaim yang kamu buka. Penerbit tidak melihat kepada siapa kamu membagikan bukti.')],
  [t('Catatan yang tidak bisa dihapus'), t('Sidik digital kredensial masuk ke log terbuka yang hanya bisa ditambah. Sidik itu tidak bisa dibaca balik menjadi namamu atau isi klaimmu.')],
  [t('Berapa lama disimpan'), t('Sesi berakhir paling lama 7 hari. Jawaban bukti langsung dihapus 1 jam setelah permintaannya berakhir. Kode bukti dihapus 90 hari setelah berakhir atau ditarik. Akun yang tidak dikonfirmasi dihapus setelah 30 hari.'), t('Kredensial disimpan selama penerbitnya membutuhkannya. Jejak audit disimpan selama layanan berjalan.')],
  [t('Hakmu'), t('Di halaman Akun kamu bisa mengunduh semua datamu, memperbaiki namamu, dan menghapus akunmu. Akun yang pernah mengurus organisasi harus ditutup lewat kami, karena jejak penerbitannya tetap dibutuhkan.'), t('Kalau isi kredensialmu salah, minta penerbitnya memperbaiki. Kalau kamu keberatan dengan cara kami memproses datamu, hubungi kami lewat halaman Kontak.')],
  [t('Kalau terjadi kebocoran'), t('Kami akan memberi tahu kamu dan lembaga yang berwenang secara tertulis paling lambat 3 x 24 jam setelah mengetahuinya, sesuai UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.')],
  [t('Anak di bawah 18 tahun'), t('Pakai layanan ini hanya dengan persetujuan orang tua atau wali.')],
])
const KETENTUAN = live((): Part[] => [
  [t('Layanan ini masih beta'), t('Fiturnya bisa berubah dan layanan bisa terhenti. Keamanannya belum diaudit pihak independen, jadi jangan jadikan hasilnya satu-satunya dasar untuk keputusan penting.')],
  [t('Arti hasil pemeriksaan'), t('Hasil "cocok" berarti kredensial ditandatangani penerbit yang tertera, isinya tidak berubah, dan statusnya masih berlaku. Hasil itu tidak membuktikan bahwa pernyataan penerbit benar, atau bahwa orang di depanmu adalah pemiliknya.')],
  [t('Akunmu'), t('Pakai data yang benar, jaga kata sandimu, dan aktifkan verifikasi dua langkah kalau kamu mengurus organisasi. Satu akun hanya untuk satu orang.')],
  [t('Kewajiban penerbit'), t('Terbitkan hanya pernyataan yang benar dan memang wewenangmu. Pastikan kamu punya dasar yang sah untuk memproses data penerimanya, dan jangan memasukkan data yang tidak perlu.'), t('Cabut kredensial yang salah secepatnya, dan segera beri tahu kami kalau kunci atau akunmu bocor.')],
  [t('Yang tidak boleh dilakukan'), t('Menerbitkan kredensial palsu, menyamar sebagai lembaga lain, mengumpulkan data orang lewat permintaan bukti, mengganggu layanan, atau mencoba membuka data milik orang lain.'), t('Menguji keamanan boleh, asalkan hanya memakai akun dan datamu sendiri serta melaporkan temuannya kepada kami lebih dulu.')],
  [t('Penghentian'), t('Kami bisa membekukan penerbit atau menutup akun yang melanggar ketentuan ini. Alasannya kami sampaikan lewat surel, dan kamu bisa mengajukan keberatan lewat halaman Kontak.'), t('Kamu boleh berhenti kapan saja. Unduh kredensialmu lebih dulu kalau masih membutuhkannya.')],
  [t('Batas tanggung jawab'), t('Layanan diberikan sebagaimana adanya tanpa biaya. Ketentuan ini tidak mengurangi hak yang dijamin hukum untukmu.')],
  [t('Hukum yang berlaku'), t('Ketentuan ini mengikuti hukum Republik Indonesia. Perselisihan diselesaikan lebih dulu lewat musyawarah.')],
  [t('Perubahan'), t('Kalau ketentuan ini berubah, kami meminta persetujuanmu lagi saat kamu masuk.')],
])
export default function Hukum({ which }: { which: 'privasi' | 'ketentuan' }) {
  const [site] = useSite(), privasi = which === 'privasi', parts = privasi ? PRIVASI() : KETENTUAN()
  return (
    <PubPage title={privasi ? t('Kebijakan privasi') : t('Ketentuan layanan')} lead={privasi ? t('Data apa yang kami simpan, untuk apa, dan apa yang bisa kamu lakukan.') : t('Yang bisa kamu harapkan dari kami, dan sebaliknya.')} pose={privasi ? 'calm' : 'write'} hue={privasi ? 'mint' : 'sun'}>
      <article className="panel legal"><p className="notice st-suspended" role="note">{t('Draf untuk masa beta. Belum ditinjau ahli hukum.')}{site && ' ' + t('Versi {0}.', new Date(site.terms).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
        {parts.map(([title, ...text]) => <section key={title}><h2>{title}</h2>{text.length > 2 ? <ul>{text.map((x) => <li key={x}>{x}</li>)}</ul> : text.map((x) => <p key={x}>{x}</p>)}</section>)}
        <p className="hint">{tn('Lihat juga {0}.', privasi ? <Link to="/ketentuan" className="textlink">{t('Ketentuan layanan')}</Link> : <Link to="/privasi" className="textlink">{t('Kebijakan privasi')}</Link>)}</p></article>
    </PubPage>
  )
}
