import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { PrefsProvider } from './prefs'
import { StoreProvider } from './store'
import { textures } from './motion'
import { onLang } from './i18n'

textures()

const root = createRoot(document.getElementById('root')!)
/** Dipanggil lagi saat bahasa berganti. Elemennya baru, jadi semua komponen digambar ulang; keadaannya tetap. */
const draw = () => root.render(<StrictMode><PrefsProvider><StoreProvider><App /></StoreProvider></PrefsProvider></StrictMode>)
onLang(draw)
draw()
