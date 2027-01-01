import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { PrefsProvider } from './prefs'
import { StoreProvider } from './store'
import { textures } from './motion'

textures()

createRoot(document.getElementById('root')!).render(
  <StrictMode><PrefsProvider><StoreProvider><App /></StoreProvider></PrefsProvider></StrictMode>,
)
