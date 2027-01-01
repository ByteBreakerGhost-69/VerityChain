import { useState } from 'react'
import { useStore } from '../store'
import { api, ApiError, message } from '../api'
import { type Field as F, type Template } from '../data'
import { Button, Certificate, Field, Page, Switch } from '../ui'
import { useThumb } from '../motion'
import { Icon } from '../pixel/icons'

const blank = (): Template => ({ id: 'baru', version: 0, name: '', note: '', months: null, fields: [{ key: 'nama', label: 'Nama lengkap', required: true, sensitive: true, sample: '' }] })
const same = (a?: Template, b?: Template) => !!a && !!b && JSON.stringify([a.name, a.note, a.months, a.fields]) === JSON.stringify([b.name, b.note, b.months, b.fields])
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
  const [t, setT] = useState<Template>(() => db.templates[0] ?? blank())
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [moved, setMoved] = useState('')
  const tabs = useThumb<HTMLDivElement>(), id = t.id
  const saved = db.templates.find((x) => x.id === id)
  const dirty = !same(saved, t)
  const open = (x: Template) => { setT(x); setErr('') }
  const fields = (fn: (f: F[]) => F[]) => setT({ ...t, fields: fn([...t.fields]) })
  const move = (i: number, d: number) => { setMoved(t.fields[i].key); fields((f) => { [f[i], f[i + d]] = [f[i + d], f[i]]; return f }) }
  const patch = (i: number, p: Partial<F>) => fields((f) => { f[i] = { ...f[i], ...p }; return f })
  const save = async () => {
    if (!t.name.trim()) return setErr('Nama templat wajib diisi.')
    if (t.fields.some((f) => !f.label.trim())) return setErr('Setiap klaim perlu nama.')
    setErr(''); setBusy(true)
    try {
      const r = await act(() => api<Template>('POST', `/orgs/${space!.org!.id}/templates`, { ...(saved && { id }), name: t.name, note: t.note, months: t.months, fields: withKeys(t.fields) }))
      await refresh(); setT(r); toast('Templat disimpan')
    } catch (e) { setErr(e instanceof ApiError ? Object.values(e.fields)[0] ?? e.message : message(e)) } finally { setBusy(false) }
  }
  const until = t.months ? new Date(new Date().setMonth(new Date().getMonth() + t.months)).toISOString() : null
  return (
    <Page title="Templat" lead="Susun klaim apa saja yang ada di dalam sebuah kredensial. Kredensial lama tidak ikut berubah." action={staff && <Button icon="plus" onClick={() => open(blank())}>Templat baru</Button>}>
      <div className="tabs" ref={tabs} role="group" aria-label="Templat">{[...db.templates, ...(saved ? [] : [t])].map((x) => <button key={x.id} aria-pressed={id === x.id} onClick={() => x.id !== id && open(x)}>{x.name || 'Templat baru'}</button>)}</div>
      <div className="split-app">
        <section className="panel">
          <div className="grid2"><Field label="Nama templat" value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} /><Field label="Masa berlaku (bulan)" type="number" min={0} max={1200} hint="Kosongkan jika tanpa batas waktu." value={t.months ?? ''} onChange={(e) => setT({ ...t, months: +e.target.value > 0 ? +e.target.value : null })} /></div>
          <Field label="Keterangan (opsional)" value={t.note} onChange={(e) => setT({ ...t, note: e.target.value })} />
          <h2>Klaim</h2>
          <ul className="fields">{t.fields.map((f, i) => <li key={f.key} className={moved === f.key ? 'moved' : ''}>
            <div className="ord"><button className="iconbtn sm" aria-label={`Naikkan ${f.label}`} disabled={!i} onClick={() => move(i, -1)}><Icon n="up" s={14} /></button><button className="iconbtn sm" aria-label={`Turunkan ${f.label}`} disabled={i === t.fields.length - 1} onClick={() => move(i, 1)}><Icon n="down" s={14} /></button></div>
            <input aria-label="Nama klaim" placeholder="Nama klaim" value={f.label} onChange={(e) => patch(i, { label: e.target.value })} />
            <Switch label={`${f.label} wajib`} on={f.required} onChange={(v) => patch(i, { required: v })}>Wajib</Switch><Switch label={`${f.label} sensitif`} on={f.sensitive} onChange={(v) => patch(i, { sensitive: v })}>Sensitif</Switch>
            <button className="iconbtn sm" aria-label={`Hapus ${f.label}`} disabled={f.key === 'nama'} onClick={() => fields((x) => x.filter((_, k) => k !== i))}><Icon n="trash" s={14} /></button></li>)}</ul>
          <Button icon="plus" onClick={() => fields((x) => [...x, { key: '~' + Date.now(), label: '', required: false, sensitive: false, sample: '' }])}>Tambah klaim</Button>
          {err && <p className="errbox" role="alert"><Icon n="x" s={18} />{err}</p>}
          <div className="actions end"><Button disabled={!dirty || !saved} onClick={() => saved && setT(saved)}>Batalkan perubahan</Button><Button kind="primary" busy={busy} disabled={!dirty || !staff} onClick={() => void save()}>Simpan templat</Button></div>
        </section>
        <div className="preview"><Certificate c={{ id: 'VC-XXXX-XXXX', title: t.name || 'Tanpa nama', issuer: space!.name, issuedAt: new Date().toISOString(), expiresAt: until, claims: t.fields.map((f) => ({ key: f.key, label: f.label || 'Klaim baru', value: f.sample || 'Isi klaim', sensitive: f.sensitive })) }} hidden={t.fields.filter((f) => f.sensitive).map((f) => f.key)} /><p className="hint">Mozaik menandai klaim sensitif yang tertutup secara bawaan.</p></div>
      </div>
    </Page>
  )
}
