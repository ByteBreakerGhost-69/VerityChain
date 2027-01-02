import { useState } from 'react'
import { api, ApiError, message } from '../api'
import { useStore } from '../store'
import { QR } from '../qr'
import { Button, CopyButton, Dialog, Field } from '../ui'
import { t, ts } from '../i18n'

/** Verifikasi dua langkah. Kuncinya baru berlaku setelah satu kode benar, dan kode pemulihan hanya tampil sekali. */
export function DuaLangkah() {
  const { me, act, toast, reloadMe } = useStore(), [step, setStep] = useState<'pindai' | 'pulih' | 'mati' | null>(null), [s, setS] = useState<{ secret: string; uri: string } | null>(null)
  const [code, setCode] = useState(''), [codes, setCodes] = useState<string[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const close = () => { setStep(null); setS(null); setCode(''); setCodes([]); setErr('') }
  // Jendela yang digantikan langkah berikutnya juga mengirim tanda tutup; itu tidak boleh menghapus kode pemulihan yang baru tampil
  const left = (from: typeof step) => { if (step === from) close() }
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); try { await f() } catch (e) { setErr(message(e)) } finally { setBusy(false) } }
  const input = <Field label={t('Kode verifikasi')} inputMode={step === 'mati' ? 'text' : 'numeric'} autoComplete="one-time-code" value={code} error={err} hint={step === 'mati' ? t('6 angka dari aplikasi autentikator, atau satu kode pemulihan.') : t('6 angka yang muncul di aplikasimu.')} onChange={(e) => { setCode(e.target.value); setErr('') }} />
  return <section className="panel"><h2>{t('Verifikasi dua langkah')}</h2>
    <p>{me!.mfa ? t('Aktif. Setiap masuk butuh kata sandi dan kode dari aplikasimu. Kode pemulihan tersisa: {0}.', me!.recoveryLeft) : t('Selain kata sandi, masuk juga butuh kode dari aplikasi autentikator di HP-mu. Kata sandi yang dicuri saja jadi tidak cukup.')}</p>
    {!me!.mfa && me!.orgs.length + Number(me!.platformAdmin) > 0 && <p className="notice st-suspended">{t('Akunmu bisa bertindak atas nama organisasi. Sebaiknya aktifkan ini sekarang.')}</p>}
    {err && !step && <p className="errbox" role="alert">{ts(err)}</p>}
    <div className="actions">{me!.mfa ? <Button onClick={() => setStep('mati')}>{t('Matikan')}</Button> : <Button kind="primary" icon="lock" busy={busy} onClick={() => void run(async () => { setS(await act(() => api<{ secret: string; uri: string }>('POST', '/auth/mfa/setup'))); setStep('pindai') })}>{t('Aktifkan')}</Button>}</div>
    <Dialog open={step === 'pindai'} onClose={() => left('pindai')} title={t('Pindai dengan aplikasi autentikator')}>{s && <form onSubmit={(e) => { e.preventDefault(); void run(async () => { const r = await act(() => api<{ recovery: string[] }>('POST', '/auth/mfa/enable', { code })); setCodes(r.recovery); setStep('pulih'); void reloadMe() }) }}>
      <div className="shared"><QR text={s.uri} label={t('Kode QR untuk aplikasi autentikator')} /><div><p>{t('Pakai Google Authenticator, Microsoft Authenticator, 2FAS, atau aplikasi sejenis. Tidak bisa memindai? Ketik kunci ini di aplikasimu:')}</p><p><code className="wrap">{s.secret.match(/.{1,4}/g)!.join(' ')}</code></p><CopyButton text={s.secret} label={t('Salin kunci')} /></div></div>
      {input}<div className="actions end"><Button onClick={close}>{t('Batal')}</Button><Button type="submit" kind="primary" busy={busy}>{t('Aktifkan')}</Button></div></form>}</Dialog>
    <Dialog open={step === 'pulih'} onClose={() => left('pulih')} title={t('Simpan kode pemulihan')}><p>{t('Kalau HP-mu hilang, satu kode ini menggantikan kode dari aplikasi. Tiap kode hanya bisa dipakai sekali, dan daftar ini tidak akan ditampilkan lagi.')}</p>
      <ul className="recovery">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul><div className="actions end"><CopyButton text={codes.join('\n')} label={t('Salin semua')} /><Button kind="primary" onClick={() => { close(); toast(t('Verifikasi dua langkah aktif')) }}>{t('Sudah kusimpan')}</Button></div></Dialog>
    <Dialog open={step === 'mati'} onClose={() => left('mati')} title={t('Matikan verifikasi dua langkah?')}><form onSubmit={(e) => { e.preventDefault(); void run(async () => { await act(() => api('POST', '/auth/mfa/disable', { code })); await reloadMe(); close(); toast(t('Verifikasi dua langkah dimatikan')) }) }}>
      <p>{t('Setelah dimatikan, akunmu hanya dijaga kata sandi.')}</p>{input}<div className="actions end"><Button onClick={close}>{t('Batal')}</Button><Button type="submit" kind="danger" busy={busy}>{t('Matikan')}</Button></div></form></Dialog></section>
}

/** Hak atas data pribadi: memperbaiki nama dan mengunduh semuanya. */
export function DataPribadi() {
  const { me, act, toast, reloadMe } = useStore(), [name, setName] = useState(me!.name), [err, setErr] = useState(''), [busy, setBusy] = useState('')
  const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy('nama'); setErr(''); try { await api('POST', '/auth/profile', { name }); await reloadMe(); toast(t('Nama diperbarui')) } catch (x) { setErr(x instanceof ApiError ? x.fields.name ?? x.message : message(x)) } finally { setBusy('') } }
  const take = async () => {
    setBusy('unduh')
    try { const d = await act(() => api<object>('POST', '/auth/export')), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'veritychain-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000) } catch (e) { toast(message(e), true) } finally { setBusy('') }
  }
  return <section className="panel"><h2>{t('Data pribadimu')}</h2>
    <form onSubmit={save}><Field label={t('Nama akun')} autoComplete="name" value={name} error={err} hint={t('Nama di dalam kredensial tidak ikut berubah. Itu hanya bisa diperbaiki penerbitnya.')} onChange={(e) => { setName(e.target.value); setErr('') }} /><div className="actions"><Button type="submit" busy={busy === 'nama'} disabled={name.trim() === me!.name}>{t('Simpan nama')}</Button></div></form>
    <p>{t('Unduh semua yang kami simpan tentangmu dalam satu berkas JSON. Isinya lengkap termasuk klaim sensitif, jadi simpan di tempat yang aman.')}</p><div className="actions"><Button icon="download" busy={busy === 'unduh'} onClick={() => void take()}>{t('Unduh dataku')}</Button></div></section>
}
