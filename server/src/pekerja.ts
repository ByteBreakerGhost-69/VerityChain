/**
 * Pekerjaan berkala yang melambat saat tidak ada yang dikerjakan, dan langsung bangun saat ada pekerjaan baru.
 * Tanpa ini server bertanya ke database tiap beberapa detik selamanya, jadi database gratis yang seharusnya tidur
 * (Neon tidur setelah 5 menit sepi) menyala terus dan jatah bulanannya habis.
 */
const bells = new Map<string, () => void>()
const due = new Set<string>()
let stopped = false
/** Bangunkan satu pekerjaan. Aman dipanggil sebelum transaksinya selesai: jeda berikutnya kembali pendek. */
export const wake = (name: string) => { due.add(name); bells.get(name)?.() }
export const stopWorkers = () => { stopped = true; for (const ring of bells.values()) ring() }

/** `job` mengembalikan true jika ada yang dikerjakan. Jeda mulai dari `least` detik dan berlipat sampai `most`. */
export async function worker(name: string, least: number, most: number, job: () => Promise<unknown>, unit = 1000) {
  let pause = least, rung = false, ring = () => {}
  bells.set(name, () => { rung = true; ring() })
  while (!stopped) {
    rung = false
    let busy = false
    try { busy = (await job()) === true } catch (e) { busy = true; console.error(JSON.stringify({ level: 'error', msg: 'pekerjaan gagal', name, error: (e as Error).message })) }
    pause = busy || rung ? least : Math.min(most, pause * 2)
    if (stopped) break
    const woken = await new Promise<boolean>((done) => { const t = setTimeout(() => done(false), pause * unit); t.unref(); ring = () => { clearTimeout(t); done(true) }; if (rung) ring() })
    ring = () => {}
    // Beri waktu transaksi yang membangunkan untuk selesai
    if (woken && !stopped) { pause = least; await new Promise((r) => setTimeout(r, 0.3 * unit).unref()) }
  }
}

/**
 * Untuk hosting yang membekukan server di antara permintaan (misalnya Vercel): tidak ada pewaktu, pekerjaan diselesaikan
 * di akhir permintaan yang membutuhkannya. Sekali tiap `every` milidetik semua pekerjaan ikut diperiksa.
 */
export function inlineJobs(jobs: Record<string, { every: number; run: () => Promise<unknown> }>) {
  const last: Record<string, number> = {}
  return async (limit: number) => {
    const now = Date.now(), todo = Object.entries(jobs).filter(([name, j]) => due.delete(name) || now - (last[name] ?? 0) > j.every)
    if (!todo.length) return
    const all = Promise.all(todo.map(async ([name, j]) => { last[name] = now; try { await j.run() } catch (e) { due.add(name); console.error(JSON.stringify({ level: 'error', msg: 'pekerjaan gagal', name, error: (e as Error).message })) } }))
    let t: NodeJS.Timeout
    await Promise.race([all, new Promise((r) => { t = setTimeout(r, limit) })]); clearTimeout(t!)
  }
}
