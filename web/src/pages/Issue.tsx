import { useEffect, useState } from 'react'
import { api, ApiError, message, newKey } from '../api'
import { go } from '../router'
import { useStore } from '../store'
import type { Credential } from '../data'
import { Button, Certificate, CopyButton, Empty, Field, Page } from '../ui'
import { burstFrom } from '../motion'
import { Icon } from '../pixel/icons'
import { Ghost } from '../pixel/ghost'

// sessionStorage, bukan localStorage: draf berisi data pribadi dan harus hilang saat tab ditutup
const KEY = 'vc.draf'
const STEPS = ['Pilih templat', 'Isi klaim', 'Tinjau', 'Tanda tangani']
type Draft = { org: string; tid: string; email: string; values: Record<string, string>; step: number; key: string }
const fresh = (org: string): Draft => ({ org, tid: '', email: '', values: {}, step: 0, key: newKey() })

export default function Issue() {
  const { db, space, refresh, toast } = useStore(), org = space!.org!.id
  const [d, setD] = useState<Draft>(() => { try { const x = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Draft | null; return x?.org === org ? { ...x, step: Math.min(x.step, 2) } : fresh(org) } catch { return fresh(org) } })
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState<Credential | null>(null)
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(d)) } catch { /* draf tidak tersimpan */ } }, [d])
  const t = db.templates.find((x) => x.id === d.tid)
  const step = t ? d.step : 0
  // Setiap perubahan isi memakai kunci baru; pengiriman ulang isi yang sama memakai kunci lama supaya tidak ganda
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...('values' in p || 'email' in p || 'tid' in p ? { key: newKey() } : {}), ...p }))
  const now = new Date(), until = t?.months ? new Date(new Date().setMonth(now.getMonth() + t.months)).toISOString() : null
  const preview = t && { id: 'Kode dibuat saat terbit', title: t.name, issuer: space!.name, issuedAt: now.toISOString(), expiresAt: until, claims: t.fields.map((f) => ({ key: f.key, label: f.label, value: d.values[f.key] ?? '', sensitive: f.sensitive })) }

  const show = (e: Record<string, string>) => { setErrs(e); setTimeout(() => document.querySelector<HTMLInputElement>('[aria-invalid=true]')?.focus()) }
  const validate = () => {
    const e: Record<string, string> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = 'Tulis alamat surel penerima yang benar.'
    for (const f of t!.fields) if (f.required && !(d.values[f.key] ?? '').trim()) e[f.key] = `${f.label} wajib diisi.`
    if (Object.keys(e).length) show(e); else setErrs({})
    return !Object.keys(e).length
  }
  const send = async () => {
    setBusy(true); setFail(''); set({ step: 3 })
    try {
      const values = Object.fromEntries(t!.fields.map((f) => [f.key, (d.values[f.key] ?? '').trim()]).filter(([, v]) => v))
      const c = await api<Credential>('POST', `/orgs/${org}/credentials`, { templateId: t!.id, email: d.email.trim(), values }, { 'idempotency-key': d.key })
      // Penerbit tidak menerima nilai sensitif kembali; kartu hasil memakai isian yang baru saja diketik
      setDone({ ...c, claims: c.claims.map((k) => ({ ...k, value: values[k.key] ?? k.value })) })
      setD(fresh(org)); void refresh(); toast('Kredensial diterbitkan')
      setTimeout(() => burstFrom(document.querySelector('.stamp-in'), 90, 620), 260)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'isian_salah') { set({ step: 1 }); show(e.fields) } else setFail(message(e))
    } finally { setBusy(false) }
  }

  if (space!.org!.state !== 'terverifikasi') return <Empty pose="calm" title="Penerbitan belum dibuka" body="Organisasi ini belum disetujui. Kamu sudah bisa menyusun templatnya sambil menunggu." action={<Button kind="primary" onClick={() => go('/templat')}>Susun templat</Button>} />
  if (!db.templates.length) return <Empty pose="write" title="Belum ada templat" body="Templat menentukan klaim apa saja yang ada di dalam kredensial. Buat satu dulu." action={<Button kind="primary" onClick={() => go('/templat')}>Susun templat</Button>} />
  if (done) return (
    <Page title="Kredensial diterbitkan" lead={`Sudah ditandatangani dan dikirim ke ${done.email}. Sidiknya dicatat di log dalam hitungan detik.`}>
      <div className="split-app"><div className="stamp-in"><Certificate tilt c={done} /></div><div className="panel celebrate"><Ghost pose="celebrate" scale={5} /><h2>{done.title} untuk {done.subject}</h2><p>Kode ini hanya menunjukkan status. Isi klaim tetap tertutup sampai pemegang membagikannya.</p><p className="bigcode">{done.id}</p>
        <div className="actions"><CopyButton text={done.id} /><Button onClick={() => go('/kredensial/' + done.id)}>Lihat rincian</Button><Button kind="primary" onClick={() => setDone(null)}>Terbitkan lagi</Button></div></div></div>
    </Page>
  )

  return (
    <Page title="Terbitkan kredensial" lead="Isi, tinjau, lalu tanda tangani. Kamu masih bisa mengubah apa pun sebelum menandatangani.">
      <ol className="steps">{STEPS.map((s, i) => <li key={s} aria-current={step === i ? 'step' : undefined} className={i < step ? 'past' : ''}><span>{i < step ? <Icon n="check" s={12} /> : i + 1}</span>{s}</li>)}</ol>
      <div className="split-app">
        <section className="panel" key={step}>
          {step === 0 && <><h2>Pilih templat</h2><div className="choices">{db.templates.map((x) => <button key={x.id} aria-pressed={d.tid === x.id} onClick={() => set({ tid: x.id })}><Icon n="template" s={24} /><span><strong>{x.name}</strong>{x.note}<small>{x.fields.length} klaim, {x.months ? `berlaku ${x.months} bulan` : 'tanpa batas waktu'}</small></span></button>)}</div>
            <div className="actions end"><Button kind="primary" disabled={!t} onClick={() => set({ step: 1 })}>Lanjut isi klaim</Button></div></>}
          {step === 1 && t && <form noValidate onSubmit={(e) => { e.preventDefault(); if (validate()) set({ step: 2 }) }}><h2>Isi klaim</h2>
            {Object.keys(errs).length > 0 && <p className="errbox" role="alert"><Icon n="x" s={18} />{Object.keys(errs).length} isian perlu diperbaiki.</p>}
            <Field label="Surel penerima" type="email" inputMode="email" autoComplete="off" hint="Kredensial masuk ke dompet akun dengan surel ini." value={d.email} error={errs.email} onChange={(e) => { set({ email: e.target.value }); setErrs(({ email: _, ...r }) => r) }} />
            {t.fields.map((f) => <Field key={f.key} label={f.label + (f.required ? '' : ' (opsional)')} hint={f.sensitive ? 'Sensitif. Tertutup secara bawaan saat dibagikan.' : undefined} placeholder={f.sample ? 'Contoh: ' + f.sample : undefined} autoComplete="off" value={d.values[f.key] ?? ''} error={errs[f.key]} onChange={(e) => { set({ values: { ...d.values, [f.key]: e.target.value } }); if (errs[f.key]) setErrs(({ [f.key]: _, ...r }) => r) }} />)}
            <div className="actions end"><Button onClick={() => set({ step: 0 })}>Kembali</Button><Button type="submit" kind="primary">Lanjut tinjau</Button></div></form>}
          {step === 2 && t && <><h2>Tinjau sebelum ditandatangani</h2><p>Setelah ditandatangani, isi tidak bisa diubah. Kesalahan hanya bisa diperbaiki dengan mencabut dan menerbitkan ulang.</p>
            <ul className="facts"><li><Icon n="share" s={18} />Dikirim ke {d.email.trim()}.</li><li><Icon n="lock" s={18} />Isi klaim disimpan terenkripsi.</li><li><Icon n="chain" s={18} />Hanya sidik digital yang dicatat di log terbuka.</li><li><Icon n="scroll" s={18} />Penerbitan tercatat di jejak audit atas namamu.</li></ul>
            <div className="actions end"><Button onClick={() => set({ step: 1 })}>Ubah isian</Button><Button kind="primary" icon="stamp" onClick={() => { if (!validate()) return set({ step: 1 }); void send() }}>Tanda tangani dan kirim</Button></div></>}
          {step === 3 && t && <><h2>{fail ? 'Belum terkirim' : 'Sedang menandatangani'}</h2>
            {fail ? <><p role="alert">{fail}</p><p>Mencoba lagi aman: kredensial yang sama tidak akan terbit dua kali.</p><div className="actions end"><Button onClick={() => { setFail(''); set({ step: 2 }) }}>Kembali ke tinjauan</Button><Button kind="primary" onClick={() => void send()}>Coba lagi</Button></div></> : <div className="checking"><div className="scan" aria-hidden><i /><i /><i /><i /><b /></div><p role="status">Menandatangani, mengenkripsi, dan mengirim ke penerima.</p></div>}</>}
        </section>
        <div className="preview">{preview ? <Certificate c={preview} tilt sealing={busy} stamped={false} /> : <div className="cert-empty"><Ghost pose="write" scale={4} /><p>Pratinjau muncul di sini setelah kamu memilih templat.</p></div>}</div>
      </div>
    </Page>
  )
}
