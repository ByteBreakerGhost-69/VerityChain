import { useState } from 'react'
import { safe, useSite, type Contact } from '../situs'
import { Button, CopyButton, Dialog, Empty, Page } from '../ui'
import { Icon, type IconName } from '../pixel/icons'
import { QR } from '../qr'
import { t } from '../i18n'

const INFO: Record<Contact['kind'], [name: string, about: string, icon: IconName]> = {
  whatsapp: ['WhatsApp', t('Ngobrol langsung dengan pemilik project.'), 'chat'], wechat: ['WeChat', t('Tambahkan lewat ID atau pindai kodenya.'), 'chat'],
  telegram: ['Telegram', t('Pesan pribadi ke pemilik project.'), 'chat'], 'telegram-channel': [t('Kanal Telegram'), t('Pengumuman dan kabar terbaru.'), 'chat'], 'telegram-group': [t('Grup Telegram'), t('Bertanya dan berdiskusi dengan pengguna lain.'), 'chat'],
  email: [t('Surel umum'), t('Untuk pertanyaan apa pun.'), 'mail'], 'email-business': [t('Kerja sama'), t('Untuk kampus, lembaga, dan mitra.'), 'mail'], 'email-support': [t('Bantuan teknis'), t('Kalau ada yang tidak berjalan semestinya.'), 'mail'],
  'email-security': [t('Lapor celah keamanan'), t('Kirim rinciannya ke sini, jangan di tempat umum.'), 'lock'],
  repo: [t('Kode sumber'), t('Baca kodenya atau laporkan masalah di GitHub.'), 'scroll'], github: ['GitHub', t('Profil pengembangnya.'), 'scroll'], linkedin: ['LinkedIn', t('Profil profesional.'), 'building'],
}
export default function Kontak() {
  const [site, retry] = useSite(), [wx, setWx] = useState<Contact | null>(null)
  return (
    <Page title={t('Kontak')} lead={t('Pilih cara yang paling nyaman buatmu.')} art={{ hue: 'violet', pose: 'wave' }}>
      {site === null ? <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /></div> : site === false ? <Empty pose="calm" title={t('Kontak belum bisa dimuat')} body={t('Periksa koneksimu, lalu coba lagi.')} action={<Button kind="primary" onClick={retry}>{t('Coba lagi')}</Button>} />
        : <section className="panel"><ul className="issuers contacts">{site.contact.map((c) => { const [name, info, icon] = INFO[c.kind], url = safe(c.url), about = c.kind === 'wechat' && !c.qr ? t('Buka WeChat, pilih Tambah Kontak, lalu cari ID ini.') : info; return (
          <li key={c.kind}><span className="node"><Icon n={icon} s={22} /></span><div><strong>{name}</strong><span>{about}</span><small>{c.value}</small></div>
            <div className="actions">{url ? <a className="btn btn-plain" href={url} {...(url.startsWith('https') && { target: '_blank', rel: 'noreferrer noopener' })} aria-label={t('Buka {0}', name)}>{t('Buka')}</a> : !c.qr ? <CopyButton text={c.value} label={t('Salin ID')} /> : <Button onClick={() => setWx(c)} aria-label={t('Lihat {0}', name)}>{t('Lihat')}</Button>}</div></li>) })}</ul>
          {site.contact.length < 2 && <p className="hint">{t('Kanal lain belum dibuka. Hanya yang tercantum di halaman ini yang resmi.')}</p>}</section>}
      <Dialog open={!!wx} onClose={() => setWx(null)} title="WeChat">{wx && <div className="shared">{wx.qr && <QR text={wx.qr} label={t('Kode QR untuk menambahkan kontak WeChat')} />}<div><p>{t('Buka WeChat, pilih Tambah Kontak, lalu cari ID ini.')}{wx.qr && ' ' + t('Kamu juga bisa memindai kode QR-nya.')}</p><p className="bigcode">{wx.value}</p><CopyButton text={wx.value} label={t('Salin ID')} /></div></div>}</Dialog>
    </Page>
  )
}
