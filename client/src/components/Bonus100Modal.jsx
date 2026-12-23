import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Gift, Sparkles, X } from 'lucide-react'
import { authHeaders } from '../lib/auth'
import MoedaLocaus from './MoedaLocaus'

/* ============================================================
   BÓNUS DE 100 MOEDAS — aviso único, na próxima entrada do user.
   As moedas já estão na conta; o aviso aparece só uma vez.
   ============================================================ */

const CHAVE = 'locaus:bonus100:2026-12'
const VALOR = 100

export default function Bonus100Modal({ user }) {
  const [aberto, setAberto] = useState(false)
  const uid = user?.id || user?.uid

  useEffect(() => {
    if (!uid) return undefined
    const chave = `${CHAVE}:${uid}`
    try {
      if (localStorage.getItem(chave) === '1') return undefined
    } catch {
      /* sem armazenamento: o servidor também controla o aviso */
    }

    let vivo = true
    let timer = 0
    let tentativas = 0

    // Espera que os outros avisos de entrada fechem, para não se sobreporem.
    const outroAvisoAberto = () => {
      if (window.__novidadesAberta) return true
      const overlays = document.querySelectorAll(
        'body > .aviso-overlay, body > div[role="presentation"], body > div[role="dialog"]',
      )
      return Array.from(overlays).some((el) => {
        const cls = String(el.className || '')
        return cls.includes('fixed') && cls.includes('inset-0')
      })
    }

    const tentar = async () => {
      if (!vivo) return
      if (outroAvisoAberto() && tentativas < 45) {
        tentativas += 1
        timer = setTimeout(tentar, 650)
        return
      }
      try {
        const r = await fetch('/api/users/bonus100', {
          headers: authHeaders(),
          cache: 'no-store',
        })
        if (!vivo) return
        const d = r.ok ? await r.json().catch(() => null) : null
        if (!vivo || !d?.recebido) return
        setAberto(true)
        window.dispatchEvent(new Event('locaus:moedas'))
      } catch {
        /* sem ligação: tenta na próxima visita */
      }
    }

    timer = setTimeout(tentar, 1100)
    return () => {
      vivo = false
      if (timer) clearTimeout(timer)
    }
  }, [uid])

  const fechar = useCallback(() => {
    if (!uid) return
    setAberto(false)
    try {
      localStorage.setItem(`${CHAVE}:${uid}`, '1')
    } catch {
      /* sem armazenamento */
    }
    fetch('/api/users/bonus100/visto', {
      method: 'POST',
      headers: authHeaders(),
      cache: 'no-store',
    }).catch(() => {})
    window.dispatchEvent(new Event('locaus:moedas'))
  }, [uid])

  useEffect(() => {
    if (!aberto) return undefined
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTeclar = (e) => {
      if (e.key === 'Escape') fechar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto, fechar])

  if (!aberto) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[145] overflow-y-auto overscroll-contain bg-black/80 backdrop-blur-sm"
      onClick={fechar}
      role="presentation"
    >
      <div className="flex min-h-full items-center justify-center p-3 py-6 sm:p-5 sm:py-8">
        <div
          className="aviso-bonus100 relative my-auto w-full max-w-[26rem] overflow-hidden rounded-3xl border border-amber-300/25 bg-[#14110c] text-center shadow-2xl shadow-black/70 sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bonus100-titulo"
          aria-describedby="bonus100-texto"
        >
          <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" />
          <span className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
          <span className="pointer-events-none absolute -left-14 bottom-0 h-36 w-36 rounded-full bg-[#c9a86a]/15 blur-3xl" />

          <button
            type="button"
            onClick={fechar}
            className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-zinc-300 transition hover:bg-white/[0.12] active:scale-95"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 sm:px-7 sm:pb-7 sm:pt-9">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl border border-amber-300/35 bg-amber-400/10 text-[#ffe9b8] shadow-[0_0_34px_rgba(251,191,36,0.22)] sm:h-20 sm:w-20">
              <MoedaLocaus size={38} />
            </span>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-amber-300/90">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Bónus especial</span>
            </p>
            <h2
              id="bonus100-titulo"
              className="mt-1.5 font-display text-[clamp(1.4rem,6.5vw,1.85rem)] font-black leading-tight text-white"
            >
              Recebeste {VALOR} moedas
            </h2>
            <p
              id="bonus100-texto"
              className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-[#bdb5a8]"
            >
              As moedas já estão na tua conta. Usa-as no mercado ou guarda-as para uma carta.
            </p>

            <div className="mx-auto mt-5 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-[#ffe9b8]">
              <Gift className="h-4 w-4 shrink-0" />
              <span className="font-display text-lg font-black leading-none sm:text-xl">
                +{VALOR}
              </span>
              <span className="text-[11px] font-black uppercase tracking-[0.14em]">
                Moedas Locaus
              </span>
              <MoedaLocaus size={18} />
            </div>

            <button
              type="button"
              onClick={fechar}
              className="ui-btn ui-btn-primary ui-btn-lg mt-6 min-h-[46px] w-full justify-center"
            >
              Continuar
            </button>
            <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
              Bónus entregue uma única vez
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
