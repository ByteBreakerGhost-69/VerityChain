import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import '@fontsource/jersey-15/400.css'
import './styles.css'
import { App } from './App'
import { PrefsProvider } from './prefs'
import { StoreProvider } from './store'
import { textures } from './motion'

textures()

createRoot(document.getElementById('root')!).render(
  <StrictMode><PrefsProvider><StoreProvider><App /></StoreProvider></PrefsProvider></StrictMode>,
)
