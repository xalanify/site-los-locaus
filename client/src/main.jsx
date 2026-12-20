import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { LiveProvider } from './lib/live'
import { RadioProvider } from './components/RadioProvider'
import RadioIsland from './components/RadioIsland'
import './index.css'
import './kova.css'
import './noir.css'
import './editorial.css'
import './liquid.css'
import './mobile.css'
import './gta6.css'
import './radio.css'
import './a11y.css'
import { registarSW } from './lib/pwa'
import { initLiquidSite } from './lib/liquidSite'

/* Links de autorização antigos (Railway/Vercel) ainda podem circular
   em notificações já enviadas: manda sempre para o domínio oficial.
   O token de autorização é válido em qualquer domínio. */
;(() => {
  try {
    const host = window.location.hostname.toLowerCase()
    const interno =
      host.endsWith('.vercel.app') ||
      host.endsWith('.railway.app') ||
      host.endsWith('.up.railway.app')
    if (interno && window.location.pathname.startsWith('/aprovar/')) {
      window.location.replace(
        `https://www.locaus.fun${window.location.pathname}${window.location.search}${window.location.hash}`,
      )
    }
  } catch {
    /* sem window */
  }
})()

// Tema experimental (localhost) — tira as classes para voltar ao anterior.
document.body.classList.add('kova')
document.body.classList.add('editorial')
document.documentElement.classList.add('editorial-scroll')
initLiquidSite()

// PWA: regista o service worker (cache do site + notificações push)
registarSW()

/* ------------------------------------------------------------
   Poupança de CPU/pedidos: nenhum setInterval dispara com o
   separador escondido. Quando o utilizador volta, os ciclos
   retomam no tick seguinte (as páginas já recarregam ao focar).
   ------------------------------------------------------------ */
const intervaloOriginal = window.setInterval.bind(window)
window.setInterval = (fn, ms, ...args) => {
  if (typeof fn !== 'function') return intervaloOriginal(fn, ms, ...args)
  const seguro = () => {
    if (!document.hidden) fn(...args)
  }
  return intervaloOriginal(seguro, ms)
}

// Guarda o evento beforeinstallprompt assim que dispara (antes mesmo do React)
// para o botão "Instalar app" conseguir abrir o prompt nativo num clique direto.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  window.__ajInstallPrompt = e
  window.dispatchEvent(new Event('locaus:install-disponivel'))
})
window.addEventListener('appinstalled', () => {
  window.__ajInstallPrompt = null
  try {
    localStorage.setItem('locaus:pwa-instalado', '1')
  } catch {
    /* sem armazenamento */
  }
  window.dispatchEvent(new Event('locaus:pwa-instalado'))
})

/* ------------------------------------------------------------
   PWA instalado (telemóvel): modo app nativa
   - bloqueia pinch-zoom e double-tap zoom
   - remove seleção/callout em botões, links e navegação
   - impede pull-to-refresh / overscroll elástico
   No browser normal (site) o zoom fica livre para acessibilidade.
   ------------------------------------------------------------ */
;(() => {
  let standalone = false
  try {
    const modos = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']
    standalone =
      (window.matchMedia &&
        modos.some((m) => window.matchMedia(`(display-mode: ${m})`).matches)) ||
      window.navigator.standalone === true ||
      String(document.referrer || '').startsWith('android-app://')
  } catch {
    standalone = false
  }
  if (!standalone) return

  document.documentElement.classList.add('pwa-standalone')
  document.documentElement.classList.add('pwa-no-zoom')

  // Reforça o viewport só dentro do PWA (o browser normal continua com zoom)
  try {
    const meta = document.querySelector('meta[name="viewport"]')
    if (meta) {
      meta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover',
      )
    }
  } catch {
    /* sem meta viewport */
  }

  // iOS Safari standalone: bloqueia pinch com dois dedos
  const bloquearGesto = (e) => e.preventDefault()
  document.addEventListener('gesturestart', bloquearGesto, { passive: false })
  document.addEventListener('gesturechange', bloquearGesto, { passive: false })
  document.addEventListener('gestureend', bloquearGesto, { passive: false })
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches && e.touches.length > 1) e.preventDefault()
    },
    { passive: false },
  )
  // Double-tap zoom
  document.addEventListener('dblclick', bloquearGesto, { passive: false })
  let ultimoToque = 0
  document.addEventListener(
    'touchend',
    (e) => {
      const agora = Date.now()
      if (agora - ultimoToque <= 320) e.preventDefault()
      ultimoToque = agora
    },
    { passive: false },
  )
})()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <RadioProvider>
        <LiveProvider>
          <App />
          <RadioIsland />
        </LiveProvider>
      </RadioProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
