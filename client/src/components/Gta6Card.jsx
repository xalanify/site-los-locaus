import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/* ============================================================
   Card GTA6 da home — imagem do jogo + luzes de Natal e neve.
   O efeito festivo vive apenas neste card da página inicial.
   ============================================================ */

const CORES_LUZES = ['#ff7b72', '#ffe0a3', '#8fbf9f', '#8ec5ff', '#ff9bd2', '#fff1d0']

const LUZES = Array.from({ length: 12 }, (_, i) => {
  const t = (i + 0.5) / 12
  // pontos ao longo da curva da fita: M 12 5 Q 300 30 588 5
  const x = 12 + 576 * t
  const y = (1 - t) * (1 - t) * 5 + 2 * (1 - t) * t * 30 + t * t * 5
  return {
    x,
    y,
    cor: CORES_LUZES[i % CORES_LUZES.length],
    atraso: `${(i * 0.22).toFixed(2)}s`,
  }
})

const FLOCOS = [
  { x: 4, s: 3, dur: 9.5, delay: -1.2, drift: 16, op: 0.75 },
  { x: 11, s: 2, dur: 12, delay: -5.4, drift: -10, op: 0.55 },
  { x: 18, s: 4, dur: 11, delay: -2.8, drift: 20, op: 0.65 },
  { x: 25, s: 2.5, dur: 8.6, delay: -6.1, drift: -14, op: 0.7 },
  { x: 33, s: 3, dur: 13, delay: -0.6, drift: 12, op: 0.6 },
  { x: 39, s: 2, dur: 10, delay: -4.3, drift: -8, op: 0.5 },
  { x: 46, s: 4.5, dur: 12.5, delay: -7.2, drift: 18, op: 0.55 },
  { x: 53, s: 2.5, dur: 9, delay: -3.1, drift: -16, op: 0.7 },
  { x: 60, s: 3.5, dur: 11.5, delay: -8.2, drift: 14, op: 0.62 },
  { x: 67, s: 2, dur: 8.8, delay: -1.9, drift: -12, op: 0.66 },
  { x: 73, s: 4, dur: 12.8, delay: -5.8, drift: 22, op: 0.58 },
  { x: 80, s: 2.5, dur: 10.6, delay: -0.9, drift: -9, op: 0.7 },
  { x: 86, s: 3, dur: 9.8, delay: -4.7, drift: 15, op: 0.62 },
  { x: 92, s: 2, dur: 11.8, delay: -6.6, drift: -13, op: 0.55 },
  { x: 97, s: 3.5, dur: 13.4, delay: -2.2, drift: 10, op: 0.6 },
]

export default function Gta6Card() {
  return (
    <Link
      to="/gta6"
      className="g6n-card home-card"
      aria-label="GTA6 — instala agora. Abrir a página de instalação."
    >
      <span className="g6n-card-img" aria-hidden="true" />
      <span className="g6n-card-overlay" aria-hidden="true" />

      <span className="g6n-natal" aria-hidden="true">
        <svg
          className="g6n-luzes-svg"
          viewBox="0 0 600 36"
          preserveAspectRatio="none"
          focusable="false"
        >
          <path
            d="M12 5 Q300 30 588 5"
            fill="none"
            stroke="rgba(255, 241, 208, 0.28)"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          {LUZES.map((l, i) => (
            <circle
              key={i}
              cx={l.x}
              cy={l.y + 5}
              r="3.2"
              style={{ '--d': l.atraso, color: l.cor }}
            />
          ))}
        </svg>

        <span className="g6n-neve">
          {FLOCOS.map((f, i) => (
            <span
              key={i}
              style={{
                '--x': `${f.x}%`,
                '--s': `${f.s}px`,
                '--dur': `${f.dur}s`,
                '--delay': `${f.delay}s`,
                '--drift': `${f.drift}px`,
                '--op': f.op,
              }}
            />
          ))}
        </span>
      </span>

      <span className="g6n-card-txt">
        <span className="g6n-card-kicker">GTA6</span>
        <span className="g6n-card-title">
          INSTALA AGORA
          <br />
          GTA 6
        </span>
        <span className="g6n-card-cta">
          INSTALAR <ArrowRight className="h-4 w-4" />
        </span>
      </span>
    </Link>
  )
}
