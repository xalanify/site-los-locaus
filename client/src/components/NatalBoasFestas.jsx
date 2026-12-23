import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { Sparkles, Snowflake, X } from 'lucide-react'

/* ============================================================
   BOAS FESTAS — mensagem simples na entrada da página inicial.
   Aparece por cima de tudo e só quando se entra no site em "/".
   Fecha ao clicar fora, em "Boas festas" ou com Escape.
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
        aria-describedby="natal-festas-mensagem"
      >
        <button
          type="button"
          className="natal-festas-fecho"
          onClick={fechar}
          aria-label="Fechar mensagem de boas festas"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="natal-festas-selo">
          <Snowflake className="h-3 w-3" /> Los Locaus
        </span>

        <h2 id="natal-festas-titulo" className="natal-festas-titulo">
          Boas Festas e <em>Bom Natal</em> a todos!
        </h2>

        <p id="natal-festas-mensagem" className="natal-festas-mensagem">
          A equipa Los Locaus deseja a todos um Natal feliz, cheio de paz e de bons momentos
          junto de quem mais gostas.
        </p>

        <div className="natal-festas-divisor" aria-hidden="true" />

        <blockquote className="natal-festas-frase">
          <p>
            “Daqui a vinte anos vais ficar mais desiludido com as coisas que não fizeste do que
            com as que fizeste. Por isso, solta as amarras. Zarpa do porto seguro. Apanha os
            ventos de feição nas tuas velas. Explora. Sonha. Descobre.”
          </p>
          <footer className="natal-festas-autor">— Desconhecido</footer>
        </blockquote>

        <button type="button" className="natal-festas-btn" onClick={fechar}>
          <Sparkles className="h-4 w-4" /> Boas festas!
        </button>
      </div>
    </div>,
    document.body,
  )
}
