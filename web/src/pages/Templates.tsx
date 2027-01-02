import { useState } from 'react'
import { useStore } from '../store'
import { api, ApiError, message } from '../api'
import { addMonths, type Field as F, type Template } from '../data'
import { PRESETS } from '../ijazah'
import { Pendamping } from '../nilai'
import { Button, Certificate, Dialog, Field, Page, Select, Switch } from '../ui'
import { useThumb } from '../motion'
import { Icon } from '../pixel/icons'
import { t, ts, src } from '../i18n'

const blank = (): Template => ({ id: 'baru', version: 0, name: '', note: '', kind: '', months: null, fields: [{ key: 'nama', label: t('Nama lengkap'), required: true, sensitive: true, sample: '' }] })
const same = (a?: Template, b?: Template) => !!a && !!b && JSON.stringify([a.name, a.note, a.months, a.kind, a.fields]) === JSON.stringify([b.name, b.note, b.months, b.kind, b.fields])
/** Kunci klaim ikut tertulis di kredensial, jadi dibuat dari namanya supaya terbaca sistem lain. */
function withKeys(fields: F[]): F[] {
  const used = new Set(fields.filter((f) => !f.key.startsWith('~')).map((f) => f.key))
  return fields.map((f) => {
    if (!f.key.startsWith('~')) return f
    const base = f.label.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^[^a-z]+|_+$/g, '').slice(0, 32) || 'klaim'
    let key = ['iss', 'iat', 'exp', 'nbf', 'vct', 'status', 'cnf', 'code', 'title', 'sub', 'aud', 'jti'].includes(base) ? base + '_klaim' : base
    for (let i = 2; used.has(key); i++) key = `${base}_${i}`
    used.add(key); return { ...f, key }
  })
}

export default function Templates() {
  const { db, space, act, refresh, toast } = useStore(), staff = space!.org!.role !== 'auditor'
  const [tpl, setT] = useState<Template>(() => db.templates[0] ?? blank())
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [moved, setMoved] = useState(''), [pick, setPick] = useState(false)
  const tabs = useThumb<HTMLDivElement>(), id = tpl.id
  const saved = db.templates.find((x) => x.id === id)
  const dirty = !same(saved, tpl)
  const open = (x: Template) => { setT(x); setErr('') }
  const fields = (fn: (f: F[]) => F[]) => setT({ ...tpl, fields: fn([...tpl.fields]) })
  const move = (i: number, d: number) => { setMoved(tpl.fields[i].key); fields((f) => { [f[i], f[i + d]] = [f[i + d], f[i]]; return f }) }
  const patch = (i: number, p: Partial<F>) => fields((f) => { f[i] = { ...f[i], ...p }; return f })
  const save = async () => {
    if (!tpl.name.trim()) return setErr(src('Nama templat wajib diisi.'))
    if (tpl.fields.some((f) => !f.label.trim())) return setErr(src('Setiap klaim perlu nama.'))
    setErr(''); setBusy(true)
    try {
      const r = await act(() => api<Template>('POST', `/orgs/${space!.org!.id}/templates`, { ...(saved && { id }), name: tpl.name, note: tpl.note, kind: tpl.kind, months: tpl.months, fields: withKeys(tpl.fields) }))
      await refresh(); setT(r); toast(t('Templat disimpan'))
    } catch (e) { setErr(e instanceof ApiError ? Object.values(e.fields)[0] ?? e.message : message(e)) } finally { setBusy(false) }
  }
  const until = tpl.months ? addMonths(new Date(), tpl.months).toISOString() : null
  return (
    <Page title={t('Templat')} lead={t('Susun klaim apa saja yang ada di dalam sebuah kredensial. Kredensial lama tidak ikut berubah.')} action={staff && <Button icon="plus" onClick={() => setPick(true)}>{t('Templat baru')}</Button>}>
      <Dialog open={pick} onClose={() => setPick(false)} title={t('Mulai dari mana?')}><div className="choices"><button onClick={() => { open(blank()); setPick(false) }}><Icon n="plus" s={24} /><span><strong>{t('Templat kosong')}</strong><small>{t('Susun sendiri klaimnya satu per satu.')}</small></span></button>{PRESETS().map((p) => <button key={p.id} onClick={() => { open({ ...p.make, id: 'baru', version: 0 }); setPick(false) }}><Icon n={p.make.kind === 'ijazah' ? 'stamp' : 'scroll'} s={24} /><span><strong>{p.title}</strong><small>{p.about}</small></span></button>)}</div><p className="hint">{t('Empat templat terakhir mengikuti isi minimum menurut peraturan menteri, dan hanya mendampingi dokumen aslinya. Pakai hanya kalau lembagamu memang berwenang menerbitkannya.')}</p></Dialog>
      <div className="tabs" ref={tabs} role="group" aria-label={t('Templat')}>{[...db.templates, ...(saved ? [] : [tpl])].map((x) => <button key={x.id} aria-pressed={id === x.id} onClick={() => x.id !== id && open(x)}>{x.name || t('Templat baru')}{x.note && db.templates.some((y) => y.id !== x.id && y.name === x.name) && ` (${x.note.split(',')[0]})`}</button>)}</div>
      <Pendamping kind={tpl.kind} />
      <div className="split-app">
        <section className="panel">
          <div className="grid2"><Field label={t('Nama templat')} value={tpl.name} onChange={(e) => setT({ ...tpl, name: e.target.value })} /><Field label={t('Masa berlaku (bulan)')} type="number" min={0} max={1200} hint={t('Kosongkan jika tanpa batas waktu.')} value={tpl.months ?? ''} onChange={(e) => setT({ ...tpl, months: +e.target.value > 0 ? +e.target.value : null })} /></div>
          <Field label={t('Keterangan (opsional)')} value={tpl.note} onChange={(e) => setT({ ...tpl, note: e.target.value })} />
          <h2>{t('Klaim')}</h2>
          <ul className="fields">{tpl.fields.map((f, i) => <li key={f.key} className={moved === f.key ? 'moved' : ''}>
            <div className="ord"><button className="iconbtn sm" aria-label={t('Naikkan {0}', f.label)} disabled={!i} onClick={() => move(i, -1)}><Icon n="up" s={14} /></button><button className="iconbtn sm" aria-label={t('Turunkan {0}', f.label)} disabled={i === tpl.fields.length - 1} onClick={() => move(i, 1)}><Icon n="down" s={14} /></button></div>
            <input aria-label={t('Nama klaim')} placeholder={t('Nama klaim')} value={f.label} onChange={(e) => patch(i, { label: e.target.value })} />
            <Switch label={t('{0} wajib', f.label)} on={f.required} onChange={(v) => patch(i, { required: v })}>{t('Wajib')}</Switch><Switch label={t('{0} sensitif', f.label)} on={f.sensitive} onChange={(v) => patch(i, { sensitive: v })}>{t('Sensitif')}</Switch>{f.key !== 'nama' && <Select hideLabel label={t('Jenis isian {0}', f.label)} value={f.type ?? 'text'} onChange={(v) => patch(i, { type: v === 'text' ? undefined : v as F['type'] })} options={[['text', t('Teks')], ['date', t('Tanggal')], ['courses', t('Daftar mata kuliah')], ['subjects', t('Daftar mata pelajaran')]]} />}
            <button className="iconbtn sm" aria-label={t('Hapus {0}', f.label)} disabled={f.key === 'nama'} onClick={() => fields((x) => x.filter((_, k) => k !== i))}><Icon n="trash" s={14} /></button></li>)}</ul>
          <Button icon="plus" onClick={() => fields((x) => [...x, { key: '~' + Date.now(), label: '', required: false, sensitive: false, sample: '' }])}>{t('Tambah klaim')}</Button>
          {err && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(err)}</p>}
          <div className="actions end"><Button disabled={!dirty || !saved} onClick={() => saved && setT(saved)}>{t('Batalkan perubahan')}</Button><Button kind="primary" busy={busy} disabled={!dirty || !staff} onClick={() => void save()}>{t('Simpan templat')}</Button></div>
        </section>
        <div className="preview"><Certificate c={{ id: 'VC-XXXX-XXXX', title: tpl.name || t('Tanpa nama'), issuer: space!.name, issuedAt: new Date().toISOString(), expiresAt: until, claims: tpl.fields.map((f) => ({ key: f.key, type: undefined, label: f.label || t('Klaim baru'), value: f.sample || t('Isi klaim'), sensitive: f.sensitive })) }} hidden={tpl.fields.filter((f) => f.sensitive).map((f) => f.key)} /><p className="hint">{t('Mozaik menandai klaim sensitif yang tertutup secara bawaan.')}</p></div>
      </div>
    </Page>
  )
}
