import { Link } from 'react-router-dom'
import { ArrowRight, Snowflake } from 'lucide-react'

/* ============================================================
   GTA6 — card no topo da home mobile.
   O card inteiro é um link para /gta6.
   ============================================================ */

const LUZES = [
  { c: '#ff6b6b', d: '0s' },
  { c: '#8fbf9f', d: '0.4s' },
  { c: '#ffe9a8', d: '0.8s' },
  { c: '#9ad7ff', d: '1.2s' },
  { c: '#ffb3d9', d: '1.6s' },
  { c: '#ff6b6b', d: '2s' },
  { c: '#8fbf9f', d: '2.4s' },
  { c: '#ffe9a8', d: '2.8s' },
]

export default function Gta6MobileCard() {
  return (
    <Link
      to="/gta6"
      className="m-gta6 gta6-aviso"
      aria-label="Abrir informações do GTA 6 para PC"
    >
      <span className="gta6-luzes" aria-hidden="true">
        {LUZES.map((l, i) => (
          <i key={i} style={{ '--c': l.c, '--d': l.d }} />
        ))}
      </span>

      <span className="m-gta6-ico">
        <img src="/gta6.png" alt="GTA VI" />
      </span>

      <span className="m-gta6-main">
        <span className="m-gta6-kicker">GTA 6 · PC</span>
        <strong>Leia para mais informações</strong>
        <span className="m-gta6-sub">
          <Snowflake className="h-3 w-3" /> FALTA APENAS OTIMIZAÇÕES · 93%
        </span>
        <span className="m-gta6-barra">
          <span style={{ width: '93%' }} />
        </span>
      </span>

      <span className="m-gta6-ler">
        ler <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  )
}
