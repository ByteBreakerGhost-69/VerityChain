import { useEffect, useState } from 'react'
import { api, ApiError, message, newKey } from '../api'
import { go } from '../router'
import { useStore } from '../store'
import { addMonths, type Credential, type Field as F, type Value } from '../data'
import { Button, Certificate, CopyButton, Empty, Field, Page } from '../ui'
import { burstFrom } from '../motion'
import { Icon } from '../pixel/icons'
import { Ghost } from '../pixel/ghost'
import { live, src, t, ts } from '../i18n'
import { average, averageKey, averageOk, averageText, GradeEditor, isList, Pendamping, readRows, TYPE_ERROR, type Draft as Row } from '../nilai'

// sessionStorage, bukan localStorage: draf berisi data pribadi dan harus hilang saat tab ditutup
const KEY = 'vc.draf'
const STEPS = live(() => [t('Pilih templat'), t('Isi klaim'), t('Tinjau'), t('Tanda tangani')])
type Draft = { org: string; tid: string; email: string; values: Record<string, string | Row[]>; step: number; key: string }
const fresh = (org: string): Draft => ({ org, tid: '', email: '', values: {}, step: 0, key: newKey() })

export default function Issue() {
  const { db, space, refresh, toast, act } = useStore(), org = space!.org!.id
  const [d, setD] = useState<Draft>(() => { try { const x = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Draft | null; return x?.org === org ? { ...x, step: Math.min(x.step, 2) } : fresh(org) } catch { return fresh(org) } })
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState<Credential | null>(null)
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(d)) } catch { /* draf tidak tersimpan */ } }, [d])
  const tpl = db.templates.find((x) => x.id === d.tid)
  const step = tpl ? d.step : 0
  // Setiap perubahan isi memakai kunci baru; pengiriman ulang isi yang sama memakai kunci lama supaya tidak ganda
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...('values' in p || 'email' in p || 'tid' in p ? { key: newKey() } : {}), ...p }))
  const now = new Date(), until = tpl?.months ? addMonths(now, tpl.months).toISOString() : null
  const word = (k: string) => { const v = d.values[k]; return typeof v === 'string' ? v : '' }, drafts = (k: string) => { const v = d.values[k]; return Array.isArray(v) ? v : [] }
  const valueOf = (f: F): Value => (isList(f.type) ? readRows(f.type, drafts(f.key)).rows : word(f.key).trim())
  // Kolom IPK atau rata-rata yang harus cocok dengan daftar nilainya
  const grades = tpl?.fields.find((f) => isList(f.type)), sumKey = grades && isList(grades.type) ? averageKey(grades.type) : '', rows = grades && isList(grades.type) ? readRows(grades.type, drafts(grades.key)).rows : [], mean = average(rows)
  const preview = tpl && { id: t('Kode dibuat saat terbit'), title: tpl.name, issuer: space!.name, issuedAt: now.toISOString(), expiresAt: until, claims: tpl.fields.map((f) => ({ key: f.key, label: f.label, type: f.type, value: valueOf(f), sensitive: f.sensitive })) }

  const show = (e: Record<string, string>) => { setErrs(e); setTimeout(() => document.querySelector<HTMLInputElement>('[aria-invalid=true]')?.focus()) }
  const validate = () => {
    const e: Record<string, string> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = src('Tulis alamat surel penerima yang benar.')
    for (const f of tpl!.fields) { if (isList(f.type) && readRows(f.type, drafts(f.key)).bad.length) e[f.key] = TYPE_ERROR; else if (f.required && !valueOf(f).length) e[f.key] = `${f.label} wajib diisi.` }
    if (word(sumKey).trim() && !e[sumKey] && rows.length && !averageOk(rows, word(sumKey))) e[sumKey] = src('Angka ini tidak cocok dengan daftar nilainya.')
    if (Object.keys(e).length) show(e); else setErrs({})
    return !Object.keys(e).length
  }
  const send = async () => {
    setBusy(true); setFail(''); set({ step: 3 })
    try {
      const values = Object.fromEntries(tpl!.fields.map((f) => [f.key, valueOf(f)] as [string, Value]).filter(([, v]) => v.length))
      const c = await act(() => api<Credential>('POST', `/orgs/${org}/credentials`, { templateId: tpl!.id, email: d.email.trim(), values }, { 'idempotency-key': d.key }))
      // Penerbit tidak menerima nilai sensitif kembali; kartu hasil memakai isian yang baru saja diketik
      setDone({ ...c, claims: c.claims.map((k) => ({ ...k, value: values[k.key] ?? k.value })) })
      setD(fresh(org)); void refresh(); toast(t('Kredensial diterbitkan'))
      setTimeout(() => burstFrom(document.querySelector('.stamp-in'), 90, 620), 260)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'isian_salah') { set({ step: 1 }); show(e.fields) } else setFail(message(e))
    } finally { setBusy(false) }
  }

  if (space!.org!.state !== 'terverifikasi') return <Empty pose="calm" title={t('Penerbitan belum dibuka')} body={t('Organisasi ini belum disetujui. Kamu sudah bisa menyusun templatnya sambil menunggu.')} action={<Button kind="primary" onClick={() => go('/templat')}>{t('Susun templat')}</Button>} />
  if (!db.templates.length) return <Empty pose="write" title={t('Belum ada templat')} body={t('Templat menentukan klaim apa saja yang ada di dalam kredensial. Buat satu dulu.')} action={<Button kind="primary" onClick={() => go('/templat')}>{t('Susun templat')}</Button>} />
  if (done) return (
    <Page title={t('Kredensial diterbitkan')} lead={t('Sudah ditandatangani dan dikirim ke {0}. Sidiknya dicatat di log dalam hitungan detik.', done.email)}>
      <div className="split-app"><div className="stamp-in"><Certificate tilt c={done} /></div><div className="panel celebrate"><Ghost pose="celebrate" scale={5} /><h2>{t('{0} untuk {1}', done.title, done.subject)}</h2><p>{t('Kode ini hanya menunjukkan status. Isi klaim tetap tertutup sampai pemegang membagikannya.')}</p><p className="bigcode">{done.id}</p>
        <div className="actions"><CopyButton text={done.id} /><Button onClick={() => go('/kredensial/' + done.id)}>{t('Lihat rincian')}</Button><Button kind="primary" onClick={() => setDone(null)}>{t('Terbitkan lagi')}</Button></div></div></div>
    </Page>
  )

  return (
    <Page title={t('Terbitkan kredensial')} lead={t('Isi, tinjau, lalu tanda tangani. Kamu masih bisa mengubah apa pun sebelum menandatangani.')}>
      <ol className="steps">{STEPS().map((s, i) => <li key={s} aria-current={step === i ? 'step' : undefined} className={i < step ? 'past' : ''}><span>{i < step ? <Icon n="check" s={12} /> : i + 1}</span>{s}</li>)}</ol>
      <div className="split-app">
        <section className="panel" key={step}>
          {step === 0 && <><h2>{t('Pilih templat')}</h2><div className="choices">{db.templates.map((x) => <button key={x.id} aria-pressed={d.tid === x.id} onClick={() => set({ tid: x.id })}><Icon n="template" s={24} /><span><strong>{x.name}</strong>{x.note}<small>{t('{0} klaim, {1}', x.fields.length, x.months ? t('berlaku {0} bulan', x.months) : t('tanpa batas waktu'))}</small></span></button>)}</div>
            <div className="actions end"><Button kind="primary" disabled={!tpl} onClick={() => set({ step: 1 })}>{t('Lanjut isi klaim')}</Button></div></>}
          {step === 1 && tpl && <form noValidate onSubmit={(e) => { e.preventDefault(); if (validate()) set({ step: 2 }) }}><h2>{t('Isi klaim')}</h2>
            {Object.keys(errs).length > 0 && <p className="errbox" role="alert"><Icon n="x" s={18} />{t('{0} isian perlu diperbaiki.', Object.keys(errs).length)}</p>}
            <Field label={t('Surel penerima')} type="email" inputMode="email" autoComplete="off" hint={t('Kredensial masuk ke dompet akun dengan surel ini.')} value={d.email} error={errs.email} onChange={(e) => { set({ email: e.target.value }); setErrs(({ email: _, ...r }) => r) }} />
            <Pendamping kind={tpl.kind} />
            {tpl.fields.map((f) => isList(f.type) ? <GradeEditor key={f.key} type={f.type} label={f.label + (f.required ? '' : t(' (opsional)'))} rows={drafts(f.key)} error={errs[f.key]} onChange={(r) => { set({ values: { ...d.values, [f.key]: r } }); if (errs[f.key]) setErrs(({ [f.key]: _, ...x }) => x) }} /> : <Field key={f.key} type={f.type === 'date' ? 'date' : 'text'} label={f.label + (f.required ? '' : t(' (opsional)'))} hint={f.key === sumKey && mean !== null ? t('Hitungan dari daftar nilai: {0}', averageText(mean)) : f.sensitive ? t('Sensitif. Tertutup secara bawaan saat dibagikan.') : undefined} placeholder={f.sample ? t('Contoh: ') + f.sample : undefined} autoComplete="off" value={word(f.key)} error={errs[f.key]} onChange={(e) => { set({ values: { ...d.values, [f.key]: e.target.value } }); if (errs[f.key]) setErrs(({ [f.key]: _, ...r }) => r) }} />)}
            <div className="actions end"><Button onClick={() => set({ step: 0 })}>{t('Kembali')}</Button><Button type="submit" kind="primary">{t('Lanjut tinjau')}</Button></div></form>}
          {step === 2 && tpl && <><h2>{t('Tinjau sebelum ditandatangani')}</h2><p>{t('Setelah ditandatangani, isi tidak bisa diubah. Kesalahan hanya bisa diperbaiki dengan mencabut dan menerbitkan ulang.')}</p>
            <ul className="facts"><li><Icon n="share" s={18} />{t('Dikirim ke {0}.', d.email.trim())}</li><li><Icon n="lock" s={18} />{t('Isi klaim disimpan terenkripsi.')}</li><li><Icon n="chain" s={18} />{t('Hanya sidik digital yang dicatat di log terbuka.')}</li><li><Icon n="scroll" s={18} />{t('Penerbitan tercatat di jejak audit atas namamu.')}</li></ul>
            <div className="actions end"><Button onClick={() => set({ step: 1 })}>{t('Ubah isian')}</Button><Button kind="primary" icon="stamp" onClick={() => { if (!validate()) return set({ step: 1 }); void send() }}>{t('Tanda tangani dan kirim')}</Button></div></>}
          {step === 3 && tpl && <><h2>{fail ? t('Belum terkirim') : t('Sedang menandatangani')}</h2>
            {fail ? <><p role="alert">{ts(fail)}</p><p>{t('Mencoba lagi aman: kredensial yang sama tidak akan terbit dua kali.')}</p><div className="actions end"><Button onClick={() => { setFail(''); set({ step: 2 }) }}>{t('Kembali ke tinjauan')}</Button><Button kind="primary" onClick={() => void send()}>{t('Coba lagi')}</Button></div></> : <div className="checking"><div className="scan" aria-hidden><i /><i /><i /><i /><b /></div><p role="status">{t('Menandatangani, mengenkripsi, dan mengirim ke penerima.')}</p></div>}</>}
        </section>
        <div className="preview">{preview ? <Certificate c={preview} tilt sealing={busy} stamped={false} /> : <div className="cert-empty"><Ghost pose="write" scale={4} /><p>{t('Pratinjau muncul di sini setelah kamu memilih templat.')}</p></div>}</div>
      </div>
    </Page>
  )
}
