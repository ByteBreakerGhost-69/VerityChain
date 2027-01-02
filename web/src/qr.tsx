import { useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { PixelCanvas } from './pixel/engine'

export function QR({ text, label }: { text: string; label: string }) {
  const q = useMemo(() => { const x = qrcode(0, text.length > 200 ? 'L' : 'M'); x.addData(text); x.make(); return x }, [text])
  // Terbuka dari tengah selama 0,5 detik, berapa pun besarnya: sebelum selesai kodenya belum bisa dipindai
  const n = q.getModuleCount()
  return <PixelCanvas w={n + 8} h={n + 8} scale={n > 50 ? 4 : 5} fps={20} still={999} label={label} className="qr" draw={(g, f) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, n + 8, n + 8); g.fillStyle = '#221f42'
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x) && Math.hypot(x - n / 2, y - n / 2) < f * n / 14) g.fillRect(x + 4, y + 4, 1, 1)
  }} />
}
