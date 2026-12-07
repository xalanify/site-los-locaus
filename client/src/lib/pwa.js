import { authHeaders } from './auth'

/* ============================================================
   PWA — service worker + Web Push

   O service worker (public/sw.js) é quem mostra a notificação
   quando o site está fechado; aqui só pedimos a permissão e
   guardamos a subscrição no servidor.
   ============================================================ */

/** true quando o browser pode instalar/PWA-izar (não em Safari antigo, etc.) */
export const temPWA = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'Notification' in window

/** true em telemóvel/tablet (não em PC, mesmo com janela estreita). */
export const eDispositivoMovel = () => {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const movel = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile|Windows Phone/i.test(ua)
  const ipadNovo = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1
  return movel || ipadNovo
}

/** true quando o site já está a correr como app instalada. */
export const pwaInstalado = () => {
  if (typeof window === 'undefined') return false
  try {
    if (localStorage.getItem('locaus:pwa-instalado') === '1') return true
  } catch {
    /* sem armazenamento */
  }
  const modos = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']
  const porModo = modos.some(
    (m) => window.matchMedia && window.matchMedia(`(display-mode: ${m})`).matches,
  )
  const ios = window.navigator.standalone === true
  const android = String(document.referrer || '').startsWith('android-app://')
  return Boolean(porModo || ios || android)
}

const bytes = (b64) => {
  const norm = String(b64).replace(/-/g, '+').replace(/_/g, '/')
  const pad = '='.repeat((4 - (norm.length % 4)) % 4)
  const bin = atob(norm + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/* Recarrega com um URL novo para garantir que não fica preso a uma
   versão antiga do service worker/cache. */
function recarregarComVersaoNova() {
  if (typeof window === 'undefined') return
  if (window.__locausSWReloading) return
  window.__locausSWReloading = true
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('atualizado', String(Date.now()))
    window.location.replace(url.toString())
  } catch {
    window.location.reload()
  }
}

/* Quando o service worker novo assume o controlo, recarrega
   automaticamente para a versão nova. Sem card de "Atualizar" preso. */
let ouvinteControlo = false
let tinhaControloInicial = false
function ouvirControlo() {
  if (ouvinteControlo) return
  ouvinteControlo = true
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaControloInicial && !window.__locausSWReload) return
    recarregarComVersaoNova()
  })
}

function avisarNovaVersao(reg) {
  if (!reg || !reg.waiting || !navigator.serviceWorker.controller) return
  window.dispatchEvent(new CustomEvent('locaus:sw-update', { detail: { reg } }))
}

function esperarInstalar(worker) {
  if (!worker || worker.state === 'installed') return Promise.resolve()
  return new Promise((resolve) => {
    const terminar = () => {
      worker.removeEventListener('statechange', verificar)
      resolve()
    }
    const verificar = () => {
      if (worker.state === 'installed' || worker.state === 'redundant') terminar()
    }
    worker.addEventListener('statechange', verificar)
    setTimeout(terminar, 5000)
  })
}

/** Regista o SW e avisa quando há uma versão nova pronta. */
export async function registarSW() {
  if (!temPWA()) return null
  try {
    tinhaControloInicial = Boolean(navigator.serviceWorker.controller)
    ouvirControlo()

    const reg = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })

    reg.addEventListener('updatefound', () => {
      const novo = reg.installing
      if (!novo) return
      novo.addEventListener('statechange', () => {
        if (novo.state === 'installed') avisarNovaVersao(reg)
      })
    })

    if (reg.waiting) avisarNovaVersao(reg)

    // procura já uma versão nova (o PWA instalado atualiza mais depressa)
    try {
      await reg.update()
    } catch {
      /* sem update imediato */
    }
    if (reg.waiting) avisarNovaVersao(reg)
    return reg
  } catch {
    return null
  }
}

/** Aplica a versão nova e recarrega o site. */
export async function aplicarAtualizacao(reg = null) {
  window.__locausSWReload = true
  try {
    const alvo = reg || (await navigator.serviceWorker.getRegistration())
    if (!alvo) {
      recarregarComVersaoNova()
      return true
    }

    const ativar = () => {
      if (!alvo.waiting) return false
      alvo.waiting.postMessage({ type: 'SKIP_WAITING' })
      // rede de segurança: se o browser não disparar controllerchange
      window.setTimeout(recarregarComVersaoNova, 1400)
      return true
    }

    if (ativar()) return true

    // Ainda não há worker à espera: procura e espera que instale.
    try {
      await alvo.update()
    } catch {
      /* sem update imediato */
    }
    if (ativar()) return true

    if (alvo.installing) {
      await esperarInstalar(alvo.installing)
      if (ativar()) return true
    }

    // Sem worker à espera: recarrega com URL novo para buscar o build atual.
    window.setTimeout(recarregarComVersaoNova, 350)
    return true
  } catch {
    recarregarComVersaoNova()
    return false
  }
}

async function chavePublica() {
  try {
    const r = await fetch('/api/notifications/push/public-key')
    const d = await r.json()
    return d.key || null
  } catch {
    return null
  }
}

/** Já está subscrito neste dispositivo? */
export async function pushLigado() {
  if (!temPWA()) return false
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager?.getSubscription()
    return !!sub
  } catch {
    return false
  }
}

/** Recupera a sessão perdida usando a subscrição push deste dispositivo.
 *  Só funciona se as notificações estiverem ativas e a subscrição ainda
 *  existir no servidor. É uma recuperação temporária pós-atualização. */
export async function restaurarSessaoPorPush() {
  if (!temPWA()) return null
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null
  try {
    let reg = await navigator.serviceWorker.getRegistration()
    if (!reg) {
      reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
      ])
    }
    const sub = await reg?.pushManager?.getSubscription()
    if (!sub) return null
    const json = sub.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return null
    const r = await fetch('/api/users/restore-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
    })
    if (!r.ok) return null
    const d = await r.json().catch(() => null)
    if (!d?.token || !d?.user) return null
    return d
  } catch {
    return null
  }
}

/** Pede permissão, subscreve o dispositivo e avisa o servidor. */
export async function ativarPush() {
  if (!temPWA()) return { ok: false, erro: 'Este browser não suporta notificações.' }

  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') {
    return { ok: false, erro: 'Permissão de notificações recusada.' }
  }

  try {
    // garante que o service worker está registado/ativo (evita "push
    // service error" quando o browser ainda não tem o SW pronto)
    const existente = await navigator.serviceWorker.getRegistration()
    if (!existente) await registarSW()
    const reg = await navigator.serviceWorker.ready
    if (!reg) return { ok: false, erro: 'Sem service worker.' }

    const chave = await chavePublica()
    if (!chave) return { ok: false, erro: 'Push não está configurado no servidor.' }

    const enviarSub = async (sub) => {
      const r = await fetch('/api/notifications/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(sub.toJSON()),
      })
      if (!r.ok) throw new Error('Falhou o registo no servidor')
    }

    // se já existe uma subscrição válida, reaproveita-a (não estraga o que
    // já estava a funcionar)
    try {
      const existente = await reg.pushManager.getSubscription()
      if (existente) {
        await enviarSub(existente)
        return { ok: true, reutilizada: true }
      }
    } catch {
      /* segue para criar uma nova */
    }

    // remove uma subscrição antiga/inválida
    try {
      const antiga = await reg.pushManager.getSubscription()
      if (antiga) await antiga.unsubscribe()
    } catch {
      /* segue para a nova subscrição */
    }

    const opcoes = {
      userVisibleOnly: true,
      applicationServerKey: bytes(chave),
    }

    let sub = null
    try {
      sub = await reg.pushManager.subscribe(opcoes)
    } catch (primeiroErro) {
      // segunda tentativa depois de garantir o SW pronto
      await new Promise((r) => setTimeout(r, 800))
      try {
        sub = await reg.pushManager.subscribe(opcoes)
      } catch (segundoErro) {
        const msg = String((segundoErro && segundoErro.message) || primeiroErro?.message || '')
        if (/push service error|registration failed/i.test(msg)) {
          return {
            ok: false,
            erro:
              'O browser não conseguiu ligar ao serviço de push. Usa Chrome ou Edge, desativa VPN/firewall temporariamente e confirma que as notificações do Windows estão ligadas. No Brave, ativa “Use Google services for push messaging”.',
          }
        }
        return { ok: false, erro: msg || 'Não deu para subscrever as notificações.' }
      }
    }

    if (!sub) return { ok: false, erro: 'Não deu para criar a subscrição de push.' }

    const r = await fetch('/api/notifications/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(sub.toJSON()),
    })
    if (!r.ok) throw new Error('Falhou o registo no servidor')
    return { ok: true }
  } catch (e) {
    return { ok: false, erro: e.message || 'Não deu para ativar.' }
  }
}

/** Desliga as notificações deste dispositivo. */
export async function desligarPush() {
  if (!temPWA()) return { ok: true }
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager?.getSubscription()
    if (!sub) return { ok: true }
    const endpoint = sub.endpoint
    await sub.unsubscribe()
    await fetch('/api/notifications/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ endpoint }),
    })
    return { ok: true }
  } catch {
    return { ok: false }
  }
}
