import { useState } from 'react'
import { safe, useSite, type Contact } from '../situs'
import { Button, CopyButton, Dialog, Empty } from '../ui'
import { PubPage } from '../site'
import { Icon, type IconName } from '../pixel/icons'
import { QR } from '../qr'
import { live, t } from '../i18n'

type Kind = Contact['kind']
const INFO = live((): Record<Kind, [name: string, about: string, icon: IconName]> => ({
  whatsapp: ['WhatsApp', t('Ngobrol langsung dengan pemilik project.'), 'chat'], wechat: ['WeChat', t('Tambahkan lewat ID atau pindai kodenya.'), 'chat'],
  telegram: ['Telegram', t('Pesan pribadi ke pemilik project.'), 'chat'], 'telegram-channel': [t('Kanal Telegram'), t('Pengumuman dan kabar terbaru.'), 'chat'], 'telegram-group': [t('Grup Telegram'), t('Bertanya dan berdiskusi dengan pengguna lain.'), 'chat'],
  email: [t('Surel umum'), t('Untuk pertanyaan apa pun.'), 'mail'], 'email-business': [t('Kerja sama'), t('Untuk kampus, lembaga, dan mitra.'), 'mail'], 'email-support': [t('Bantuan teknis'), t('Kalau ada yang tidak berjalan semestinya.'), 'mail'],
  'email-security': [t('Lapor celah keamanan'), t('Kirim rinciannya ke sini, jangan di tempat umum.'), 'lock'],
  repo: [t('Kode sumber'), t('Baca kodenya atau laporkan masalah di GitHub.'), 'scroll'], github: ['GitHub', t('Profil pengembangnya.'), 'scroll'], linkedin: ['LinkedIn', t('Profil profesional.'), 'building'],
}))
const GROUPS = live((): [string, Kind[]][] => [
  [t('Kirim pesan'), ['whatsapp', 'wechat', 'telegram', 'telegram-channel', 'telegram-group']],
  [t('Surel'), ['email', 'email-support', 'email-business', 'email-security']],
  [t('Project dan pengembangnya'), ['repo', 'github', 'linkedin']],
])
export default function Kontak() {
  const [site, retry] = useSite(), [wx, setWx] = useState<Contact | null>(null)
  const row = (c: Contact) => {
    const [name, info, icon] = INFO()[c.kind], url = safe(c.url), about = c.kind === 'wechat' && !c.qr ? t('Buka WeChat, pilih Tambah Kontak, lalu cari ID ini.') : info, mail = c.kind.startsWith('email')
    return (
      <li key={c.kind}><span className="node"><Icon n={icon} s={22} /></span><div><strong>{name}</strong><span>{about}</span><small>{c.value}</small></div>
        <div className="actions">{mail && <CopyButton text={c.value} label={t('Salin')} />}{url ? <a className="btn btn-plain" href={url} {...(url.startsWith('https') && { target: '_blank', rel: 'noreferrer noopener' })} aria-label={mail ? t('Tulis surel, {0}', name) : t('Buka {0}', name)}>{mail ? t('Tulis surel') : t('Buka')}</a> : !c.qr ? <CopyButton text={c.value} label={t('Salin ID')} /> : <Button onClick={() => setWx(c)} aria-label={t('Lihat {0}', name)}>{t('Lihat')}</Button>}</div></li>
    )
  }
  return (
    <PubPage title={t('Kontak')} lead={t('Pilih cara yang paling nyaman buatmu.')} pose="wave" hue="coral">
      <div className="contact-grid"><div className="contact-list">
        {site === null ? <div className="skeleton" role="status"><span className="sr">{t('Memuat')}</span><i /><i /></div> : site === false ? <section className="panel"><Empty pose="calm" title={t('Kontak belum bisa dimuat')} body={t('Periksa koneksimu, lalu coba lagi.')} action={<Button kind="primary" onClick={retry}>{t('Coba lagi')}</Button>} /></section>
          : GROUPS().map(([name, kinds]) => { const rows = kinds.flatMap((k) => site.contact.filter((c) => c.kind === k)); return rows.length ? <section key={kinds[0]} className="panel"><h2>{name}</h2><ul className="issuers contacts">{rows.map(row)}</ul></section> : null })}
        {site && site.contact.length < 2 && <p className="hint">{t('Kanal lain belum dibuka. Hanya yang tercantum di halaman ini yang resmi.')}</p>}</div>
        <aside className="panel quiet"><h2>{t('Sebelum menghubungi')}</h2><ul className="facts">
          <li><Icon n="search" s={20} />{t('Kalau pertanyaanmu tentang satu kredensial, sertakan kodenya.')}</li>
          <li><Icon n="stamp" s={20} />{t('Isi yang salah atau alasan pencabutan hanya bisa dijawab penerbitnya.')}</li>
          <li><Icon n="lock" s={20} />{t('Kami tidak pernah meminta kata sandi, frasa pemulihan, kunci privat, PIN, atau kode OTP.')}</li>
          <li><Icon n="check" s={20} />{t('Hanya kanal di halaman ini yang resmi.')}</li></ul></aside></div>
      <Dialog open={!!wx} onClose={() => setWx(null)} title="WeChat">{wx && <div className="shared">{wx.qr && <QR text={wx.qr} label={t('Kode QR untuk menambahkan kontak WeChat')} />}<div><p>{t('Buka WeChat, pilih Tambah Kontak, lalu cari ID ini.')}{wx.qr && ' ' + t('Kamu juga bisa memindai kode QR-nya.')}</p><p className="bigcode">{wx.value}</p><CopyButton text={wx.value} label={t('Salin ID')} /></div></div>}</Dialog>
    </PubPage>
  )
}
