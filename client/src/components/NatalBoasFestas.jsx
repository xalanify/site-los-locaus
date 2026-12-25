import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { X } from 'lucide-react'

/* ============================================================
   BOM NATAL E BOAS FESTAS — mensagem simples na entrada da home.
   Aparece por cima de tudo apenas quando se entra em "/".
   ============================================================ */

export default function NatalBoasFestas() {
  const location = useLocation()
  const [aberto, setAberto] = useState(() => location.pathname === '/')

  const fechar = useCallback(() => setAberto(false), [])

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

  if (!aberto || location.pathname !== '/') return null

  return createPortal(
    <div
      className="natal-festas-overlay fixed inset-0"
      onClick={fechar}
      role="presentation"
    >
      <div
        className="natal-festas-cartao"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="natal-festas-titulo"
      >
        <button
          type="button"
          className="natal-festas-fecho"
          onClick={fechar}
          aria-label="Fechar mensagem"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="natal-festas-titulo" className="natal-festas-titulo">
          Bom Natal e Boas Festas
        </h2>

        <button
          type="button"
          className="ui-btn ui-btn-primary ui-btn-lg natal-festas-btn"
          onClick={fechar}
        >
          Continuar
        </button>
      </div>
    </div>,
    document.body,
  )
}
