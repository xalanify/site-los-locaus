import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Maximize2, X } from 'lucide-react'
import CartaEnigma2 from './CartaEnigma2'

/* ============================================================
   ENIGMA — cartão compacto da página inicial.
   Clicar na carta abre-a ao centro com zoom.
   ============================================================ */
export default function EnigmaHome() {
  const [zoom, setZoom] = useState(false)

  const nomeConta = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').username || 'membro'
    } catch {
      return 'membro'
    }
  })()

  useEffect(() => {
    if (!zoom) return
    const fechar = (e) => e.key === 'Escape' && setZoom(false)
    document.addEventListener('keydown', fechar)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', fechar)
      document.body.style.overflow = ''
    }
  }, [zoom])

  return (
    <section className="enigma-home home-card relative mb-4 overflow-hidden rounded-2xl border border-[#e6e0d5]/9 bg-[#08090d]/60 p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-medium uppercase tracking-[0.32em] text-[#e4cf9f]/80">
            Enigma 2
          </p>
          <h2 className="mt-1 font-display text-2xl italic leading-tight text-[#e6e0d5] sm:text-3xl">
            Em breve
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#948e84]">
            Cinco etapas, uma carta dourada exclusiva.
          </p>
          <Link to="/enigmas" className="ui-btn ui-btn-ghost ui-btn-sm mt-3">
            Ver enigmas <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setZoom(true)}
          className="group relative w-[86px] shrink-0 rounded-xl sm:w-[108px]"
          aria-label="Ver a carta do Enigma 2 em zoom"
        >
          <CartaEnigma2 nome={nomeConta} />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 rounded-b-xl bg-black/55 px-1 py-1 text-[8px] font-medium uppercase tracking-[0.14em] text-[#e4cf9f] opacity-90 backdrop-blur-sm transition group-hover:opacity-100">
            <Maximize2 className="h-2.5 w-2.5" /> clique para zoom
          </span>
        </button>
      </div>

      {zoom &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setZoom(false)}
            role="presentation"
          >
            <div className="w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
              <CartaEnigma2 nome={nomeConta} ampliada />
              <div className="mt-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#c9a86a]">
                  Enigma 2 · em breve
                </p>
                <button
                  type="button"
                  onClick={() => setZoom(false)}
                  className="ui-btn ui-btn-ghost ui-btn-sm mt-2 w-full justify-center"
                >
                  <X className="h-3 w-3" /> fechar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  )
}
