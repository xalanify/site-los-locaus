import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/* ============================================================
   Modal acessível do Studio
   - portal para body, fundo bloqueado
   - fecha com Escape e clique no fundo
   - foco inicial no fecho, ciclo de Tab preso ao diálogo
   - devolve o foco ao elemento que abriu
   ============================================================ */

const FOCAVEIS =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  open,
  onClose,
  label,
  labelledBy,
  children,
  className = '',
  closeLabel = 'Fechar',
  hideClose = false,
}) {
  const caixaRef = useRef(null)
  const fecharRef = useRef(null)
  const anteriorRef = useRef(null)

  const fechar = useCallback(() => {
    if (onClose) onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    anteriorRef.current = document.activeElement
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const t = window.setTimeout(() => {
      const alvo = fecharRef.current || caixaRef.current
      if (alvo && typeof alvo.focus === 'function') alvo.focus({ preventScroll: true })
    }, 20)

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        fechar()
        return
      }
      if (e.key !== 'Tab') return
      const caixa = caixaRef.current
      if (!caixa) return
      const lista = [...caixa.querySelectorAll(FOCAVEIS)].filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )
      if (!lista.length) {
        e.preventDefault()
        caixa.focus()
        return
      }
      const primeiro = lista[0]
      const ultimo = lista[lista.length - 1]
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflowAnterior
      const anterior = anteriorRef.current
      if (anterior && typeof anterior.focus === 'function' && document.contains(anterior)) {
        anterior.focus({ preventScroll: true })
      }
    }
  }, [open, fechar])

  if (!open) return null

  return createPortal(
    <div
      className="st-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) fechar()
      }}
    >
      <div
        ref={caixaRef}
        className={`st-modal-box ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {!hideClose && (
          <button
            ref={fecharRef}
            type="button"
            className="st-modal-close"
            onClick={fechar}
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {hideClose && <span ref={fecharRef} tabIndex={-1} />}
        {children}
      </div>
    </div>,
    document.body,
  )
}
