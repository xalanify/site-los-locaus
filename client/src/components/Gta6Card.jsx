import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/* ============================================================
   Card GTA6 da home — imagem do jogo + aviso explícito.
   ============================================================ */
export default function Gta6Card() {
  return (
    <Link to="/gta6" className="g6n-card home-card" aria-label="GTA6 — novas informações importantes. Ler.">
      <span className="g6n-card-img" aria-hidden="true" />
      <span className="g6n-card-overlay" aria-hidden="true" />
      <span className="g6n-card-txt">
        <span className="g6n-card-kicker">GTA6</span>
        <span className="g6n-card-title">
          NOVAS INFORMAÇÕES
          <br />
          IMPORTANTES
        </span>
        <span className="g6n-card-cta">
          LEIA! <ArrowRight className="h-4 w-4" />
        </span>
      </span>
    </Link>
  )
}
