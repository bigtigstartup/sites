import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Registra o service worker (só na versão publicada) para o app ser instalável
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* se falhar, o app continua funcionando normalmente */
    })
  })
}

// Pede ao navegador para não apagar os dados do app sozinho quando faltar espaço
navigator.storage?.persist?.().catch(() => {})
