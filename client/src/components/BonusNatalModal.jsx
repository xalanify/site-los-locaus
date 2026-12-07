import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Gift, Snowflake, X } from 'lucide-react'
import { authHeaders } from '../lib/auth'
import MoedaLocaus from './MoedaLocaus'

/* ============================================================
   BÓNUS DE NATAL — aviso único de 10 moedas.
   Aparece depois do card de novidades e só para quem recebeu.
   ============================================================ */

const CHAVE = 'locaus:natal-2026-10-moedas'
const VALOR = 10

export default function BonusNatalModal({ user }) {
  const [aberto, setAberto] = useState(false)

  useEffect(() => {
    if (!user?.id) return undefined
    const chave = `${CHAVE}:${user.id}`
    try {
      if (localStorage.getItem(chave) === '1') return undefined
    } catch {
      return undefined
    }

    let vivo = true
    let tentativas = 0
    let timer = null

    const tentar = async () => {
      if (!vivo) return
      // Espera que o card de novidades feche, para não aparecerem os dois.
      if (window.__novidadesAberta && tentativas < 30) {
        tentativas += 1
        timer = setTimeout(tentar, 700)
        return
      }
      try {
        const r = await fetch('/api/users/natal-bonus', {
          headers: authHeaders(),
          cache: 'no-store',
        })
        const d = r.ok ? await r.json().catch(() => null) : null
        if (vivo && d?.recebido) setAberto(true)
      } catch {
        /* sem ligação: tenta na próxima visita */
      }
    }

    timer = setTimeout(tentar, 1100)
    return () => {
      vivo = false
      if (timer) clearTimeout(timer)
    }
  }, [user?.id])

  const fechar = () => {
    setAberto(false)
    try {
      localStorage.setItem(`${CHAVE}:${user.id}`, '1')
    } catch {
      /* sem armazenamento */
    }
    window.dispatchEvent(new Event('locaus:moedas'))
  }

  if (!aberto) return null

  return createPortal(
    <div
      className="aviso-overlay fixed inset-0 z-[126] flex items-center justify-center bg-black/80 p-3 sm:p-5"
      onClick={fechar}
      role="presentation"
    >
      <div
        className="aviso-sheet relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#c9a86a]/30 bg-[#14110c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Bónus de Natal"
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e4cf9f]/70 to-transparent" />
        <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#c9a86a]/20 blur-3xl" />
        <span className="pointer-events-none absolute -left-12 bottom-0 h-32 w-32 rounded-full bg-[#8fbf9f]/12 blur-3xl" />

        <button
          type="button"
          onClick={fechar}
          className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/5 text-zinc-300 hover:bg-white/10"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative px-6 pb-6 pt-8 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl border border-[#e4cf9f]/30 bg-[#c9a86a]/12 text-[#ffe9b8] shadow-[0_0_30px_rgba(201,168,106,0.18)]">
            <Gift className="h-8 w-8" />
          </span>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[9px] font-black uppercase tracking-[0.24em] text-[#e4cf9f]">
            <Snowflake className="h-3 w-3" /> Bónus de Natal
          </p>
          <h2 className="mt-1 font-display text-2xl font-black text-white">
            Recebeste {VALOR} moedas
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-[#bdb5a8]">
            Está a chegar o Natal e ainda vão ser entregues mais moedas.
          </p>

          <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-[#e4cf9f]/30 bg-[#c9a86a]/12 px-4 py-2 font-display text-lg font-black text-[#ffe9b8]">
            +{VALOR} <MoedaLocaus size={18} />
          </div>

          <button
            type="button"
            onClick={fechar}
            className="ui-btn ui-btn-primary ui-btn-lg mt-6 w-full justify-center"
          >
            Continuar
          </button>
          <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            As moedas já estão na tua conta
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
