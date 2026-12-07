import { useEffect, useState } from 'react'
import { RefreshCw, Sparkles, X } from 'lucide-react'
import { aplicarAtualizacao } from '../lib/pwa'

/* ============================================================
   AVISO DE NOVA VERSÃO — o service worker prepara a atualização
   em segundo plano e aqui aparece um botão para aplicar.
   ============================================================ */

export default function AtualizarApp() {
  const [reg, setReg] = useState(null)
  const [aAplicar, setAAplicar] = useState(false)

  useEffect(() => {
    const receber = (e) => setReg(e.detail?.reg || null)
    window.addEventListener('locaus:sw-update', receber)
    return () => window.removeEventListener('locaus:sw-update', receber)
  }, [])

  if (!reg) return null

  const atualizar = async () => {
    setAAplicar(true)
    // Vai buscar o registo mais recente (o objeto do evento pode estar
    // desatualizado quando o utilizador clica mais tarde).
    await aplicarAtualizacao()
  }

  return (
    <div className="pwa-update" role="status" aria-live="polite">
      <span className="pwa-update-ico" aria-hidden="true">
        <Sparkles className="h-4 w-4" />
      </span>
      <span className="pwa-update-txt">
        <strong>Nova atualização disponível</strong>
        <small>Atualiza para receberes as últimas novidades.</small>
      </span>
      <button
        type="button"
        className="pwa-update-btn"
        onClick={atualizar}
        disabled={aAplicar}
      >
        <RefreshCw className={`h-3.5 w-3.5 ${aAplicar ? 'animate-spin' : ''}`} />
        {aAplicar ? 'A atualizar…' : 'Atualizar'}
      </button>
      <button
        type="button"
        className="pwa-update-x"
        onClick={() => setReg(null)}
        aria-label="Agora não"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
