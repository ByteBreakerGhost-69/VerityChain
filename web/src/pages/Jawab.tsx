import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, message } from '../api'
import { dateTime, statusOf, type Credential } from '../data'
import { answer, bindHere, boundHere, type Ask } from '../perangkat'
import { Icon } from '../pixel/icons'
import { go } from '../router'
import { useStore } from '../store'
import { Button, Certificate, Empty, Field, Page, Select, Switch } from '../ui'
import { t, ts } from '../i18n'

/** Pemegang menjawab permintaan pemeriksa dengan tanda tangan dari perangkat ini. */
export default function Jawab({ initial }: { initial: string }) {
  const { me, act, toast, refresh } = useStore()
  const [code, setCode] = useState(initial), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [ask, setAsk] = useState<Ask | null>(null)
  const [list, setList] = useState<Credential[] | null>(null), [id, setId] = useState(''), [keys, setKeys] = useState<string[]>([]), [here, setHere] = useState<boolean | null>(null), [done, setDone] = useState(false)
  const load = useCallback(async () => { const w = await api<{ credentials: Credential[] }>('GET', '/wallet'); setList(w.credentials.filter((c) => statusOf(c) === 'active')) }, [])
  const open = useCallback(async (v: string) => {
    setBusy(true); setErr('')
    try { const [a] = await Promise.all([api<Ask>('POST', '/wallet/requests/open', { code: v.trim().toUpperCase() }), load()]); setAsk(a) } catch (e) { setErr(message(e)) } finally { setBusy(false) }
  }, [load])
  useEffect(() => { if (initial) void open(initial) }, [initial, open])
  const c = list?.find((x) => x.id === id) ?? list?.[0]
  useEffect(() => { if (!c) return; setKeys(c.claims.filter((k) => !k.sensitive).map((k) => k.key)); setHere(null); let live = true; void boundHere(me!.id, c.id).then((x) => live && setHere(x), () => live && setHere(false)); return () => { live = false } }, [c?.id, me]) // eslint-disable-line
  const send = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      if (!here) { await act(() => bindHere(me!.id, c!.id)); setHere(true) }
      await answer(me!.id, c!.id, keys, ask!); setDone(true); toast(t('Jawaban terkirim')); void refresh()
    } catch (x) { setErr(message(x)) } finally { setBusy(false) }
  }
  if (done) return <Empty pose="wave" title={t('Jawaban terkirim')} body={t('{0} sekarang melihat klaim yang kamu buka. Permintaan ini tidak bisa dipakai lagi.', ask!.audience)} action={<Button kind="primary" onClick={() => go('/dompet')}>{t('Ke dompet')}</Button>} />
  return (
    <Page title={t('Jawab permintaan')} lead={t('Buktikan langsung bahwa kredensial ini milikmu, tanpa membuka lebih dari yang perlu.')} art={{ hue: 'mint', pose: 'carry' }}>
      {!ask ? <section className="panel verify-form"><form onSubmit={(e) => { e.preventDefault(); void open(code) }}><Field label={t('Kode permintaan')} placeholder="RQ-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} error={err} onChange={(e) => { setCode(e.target.value); setErr('') }} /><Button type="submit" kind="primary" icon="search" busy={busy}>{t('Buka')}</Button></form><p className="hint">{t('Kode ini ditunjukkan oleh pemeriksa dan berlaku 10 menit.')}</p></section>
        : <><section className="panel"><h2>{t('Siapa yang meminta')}</h2><dl className="meta"><div><dt>{t('Nama')}</dt><dd>{ask.audience}</dd></div><div><dt>{t('Keperluan')}</dt><dd>{t(ask.purpose)}</dd></div><div><dt>{t('Berakhir')}</dt><dd>{dateTime(ask.expiresAt)}</dd></div></dl><p className="hint">{t('Nama ini ditulis sendiri oleh peminta dan tidak kami periksa. Lanjutkan hanya jika kamu memang sedang berurusan dengannya.')}</p></section>
          {!c ? <Empty pose="carry" title={t('Tidak ada kredensial aktif')} body={t('Kamu perlu satu kredensial yang masih berlaku untuk menjawab.')} /> : <form onSubmit={send} className="split-app"><div className="panel">
            <Select label={t('Kredensial')} value={c.id} onChange={setId} options={list!.map((x) => [x.id, `${x.title}, ${x.issuer}`])} />
            <fieldset><legend>{t('Klaim yang dibuka')}</legend><ul className="toggles">{c.claims.map((k) => <li key={k.key}><Switch label={t('Buka {0}', k.label)} on={keys.includes(k.key)} onChange={(v) => setKeys(v ? [...keys, k.key] : keys.filter((x) => x !== k.key))}><span>{k.label}{k.sensitive && <small>{t('Sensitif')}</small>}</span><em>{keys.includes(k.key) ? t('Terlihat') : t('Tertutup')}</em></Switch></li>)}</ul></fieldset>
            <p className="hint">{here === false ? t('Kredensial ini belum diikat ke perangkat ini. Kami akan mengikatnya dulu dan meminta kata sandimu. Ikatan di perangkat lain berhenti berlaku.') : t('Perangkat ini akan menandatangani jawaban khusus untuk permintaan ini.')}</p>
            {err && <p className="errbox" role="alert"><Icon n="x" s={18} />{ts(err)}</p>}
            <div className="actions end"><Button onClick={() => go('/dompet')}>{t('Batal')}</Button><Button type="submit" kind="primary" icon="lock" busy={busy || here === null}>{t('Tanda tangani dan jawab')}</Button></div></div>
            <div><p className="viewer"><Icon n="eye" s={24} />{t('Yang akan dilihat penerima')}</p><Certificate compact c={c} hidden={c.claims.map((k) => k.key).filter((k) => !keys.includes(k))} /></div></form>}</>}
    </Page>
  )
}
