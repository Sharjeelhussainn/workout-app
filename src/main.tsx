import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles.css'
import App from './App.tsx'
import { requestPersistence } from './store.ts'
import { startWidgetSync } from './widgetSync.ts'

registerSW({ immediate: true })
requestPersistence()
startWidgetSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
