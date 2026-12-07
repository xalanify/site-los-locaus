import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Gift,
  Snowflake,
} from 'lucide-react'

/* ============================================================
   GTA6 — página de estado da build para PC.
   Inclui loading sempre a rodar, progresso e efeitos de Natal
   discretos (neve e luzes) para manter o aspeto limpo.
   ============================================================ */

const NEVE = [
  { x: 4, s: 3, dur: 11, delay: 0, drift: 16 },
  { x: 10, s: 5, dur: 9, delay: 2.4, drift: -12 },
  { x: 17, s: 2, dur: 13, delay: 4.1, drift: 22 },
  { x: 24, s: 4, dur: 10, delay: 1.2, drift: -18 },
  { x: 31, s: 3, dur: 12, delay: 5.3, drift: 14 },
  { x: 38, s: 2, dur: 8.5, delay: 3.2, drift: -8 },
  { x: 45, s: 5, dur: 14, delay: 0.8, drift: 20 },
  { x: 52, s: 3, dur: 9.5, delay: 6.1, drift: -16 },
  { x: 59, s: 4, dur: 11.5, delay: 2.1, drift: 10 },
  { x: 66, s: 2, dur: 13.5, delay: 4.8, drift: -22 },
  { x: 73, s: 3, dur: 10.5, delay: 1.7, drift: 18 },
  { x: 80, s: 5, dur: 8, delay: 5.7, drift: -10 },
  { x: 87, s: 2, dur: 12.5, delay: 3.6, drift: 12 },
  { x: 93, s: 4, dur: 9, delay: 0.4, drift: -14 },
  { x: 14, s: 2, dur: 12, delay: 6.8, drift: 8 },
  { x: 35, s: 4, dur: 10, delay: 7.2, drift: -20 },
  { x: 57, s: 2, dur: 11, delay: 6.4, drift: 16 },
  { x: 78, s: 3, dur: 13, delay: 7.8, drift: -12 },
]

const LUZES = [
  { c: '#ff6b6b', d: '0s' },
  { c: '#8fbf9f', d: '0.35s' },
  { c: '#ffe9a8', d: '0.7s' },
  { c: '#9ad7ff', d: '1.05s' },
  { c: '#ffb3d9', d: '1.4s' },
  { c: '#ff6b6b', d: '1.75s' },
  { c: '#8fbf9f', d: '2.1s' },
  { c: '#ffe9a8', d: '2.45s' },
  { c: '#9ad7ff', d: '2.8s' },
  { c: '#ffb3d9', d: '3.15s' },
]

export default function Gta6Page() {
  return (
    <section className="gta6-natal mx-auto w-full max-w-3xl px-5 pb-16 pt-4">
      <div className="gta6-neve" aria-hidden="true">
        {NEVE.map((n, i) => (
          <span
            key={i}
            style={{
              left: `${n.x}%`,
              '--s': `${n.s}px`,
              '--dur': `${n.dur}s`,
              '--delay': `${n.delay}s`,
              '--drift': `${n.drift}px`,
            }}
          />
        ))}
      </div>

      <div className="gta6-luzes" aria-hidden="true">
        {LUZES.map((l, i) => (
          <i key={i} style={{ '--c': l.c, '--d': l.d }} />
        ))}
      </div>

      <Link to="/" className="ui-btn ui-btn-ghost ui-btn-sm">
        <ArrowLeft className="h-3.5 w-3.5" /> voltar
      </Link>

      <header className="mt-8 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center overflow-hidden rounded-3xl border border-[#e6e0d5]/12 bg-[#0a0b10]">
          <img src="/gta6.png" alt="GTA VI" className="h-full w-full object-cover" />
        </span>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.42em] text-[#e4cf9f]/85">
          <Snowflake className="h-3 w-3" /> build para PC
        </p>
        <h1 className="mt-2 font-display text-[clamp(2.6rem,8vw,4.6rem)] italic leading-none text-[#e6e0d5]">
          GTA6
        </h1>
        <p className="mt-3 text-base text-[#a49d92]">
          Em desenvolvimento · <b className="text-[#e4cf9f]">93%</b> · falta apenas otimizações
        </p>

        <div className="gta6-loading glass mt-6">
          <span className="gta6-spinner" aria-label="A carregar">
            <strong>93%</strong>
          </span>
          <span className="gta6-loading-txt">
            <strong>A preparar a build para PC…</strong>
            <small>Loading sempre ativo · testes diários de estabilidade</small>
          </span>
        </div>
      </header>

      <div className="glass gta6-card mt-6 rounded-2xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#e4cf9f]">
          <AlertTriangle className="h-3.5 w-3.5" /> avisos importantes
        </h2>
        <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-[#c4bdb1] sm:text-[14.5px]">
          <li>
            Não descarregues nem instales ficheiros de links desconhecidos — podem conter
            <b className="text-[#e6e0d5]"> vírus ou malware</b>.
          </li>
          <li>
            Cuidado com ficheiros <i>supostamente funcionais</i> de sites que não conheces.
          </li>
          <li>
            A build para PC ainda está a ser trabalhada. Quando estiver estável, os ficheiros
            ficam disponíveis aqui.
          </li>
        </ul>
      </div>

      <div className="glass gta6-card mt-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#e4cf9f]">
            <Gamepad2 className="h-3.5 w-3.5" /> estado do projeto
          </h2>
          <span className="gta6-pill">
            <span className="gta6-pill-dot" /> em testes
          </span>
        </div>

        <div className="gta6-progresso-head mt-4">
          <span>Progresso da build</span>
          <strong className="gta6-progresso-num">93%</strong>
        </div>
        <div className="gta6-progresso mt-2">
          <span style={{ width: '93%' }} />
        </div>
        <p className="gta6-progresso-nota">Falta apenas otimizações</p>

        <ol className="gta6-pontos mt-4">
          <li>
            <span className="gta6-ponto-num">1</span>
            <p>
              <b className="gta6-hl">Testes todos os dias</b> com várias configurações, vários
              projetos e vários gráficos, na cidade e fora da cidade, para
              <b className="gta6-hl-verde"> melhorar a estabilidade</b> e tornar o jogo
              <b className="gta6-hl-verde"> jogável</b>.
            </p>
          </li>
          <li>
            <span className="gta6-ponto-num">2</span>
            <p>
              Continua com <b className="gta6-hl-vermelho">pequenos artefactos visuais</b> e
              <b className="gta6-hl-vermelho"> bugs mínimos</b>. Está na
              <b className="gta6-hl"> parte final</b> e apenas precisa de
              <b className="gta6-hl"> otimizações</b>.
            </p>
          </li>
          <li>
            <span className="gta6-ponto-num">3</span>
            <p>
              <b className="gta6-hl">Antes do Natal</b>, muito provavelmente já dará para jogar
              com <b className="gta6-hl-verde">muita estabilidade</b> em PCs
              <b className="gta6-hl"> fracos, médios, bons e muito bons</b>.
            </p>
          </li>
        </ol>

        <div className="gta6-hardware mt-5">
          <div className="gta6-hardware-item">
            <Cpu className="h-4 w-4" />
            <span>
              <b>16 GB → 128 GB</b>
              <small>RAM</small>
            </span>
          </div>
          <div className="gta6-hardware-item">
            <Gamepad2 className="h-4 w-4" />
            <span>
              <b>RTX 2060/3060 e equivalentes AMD → última geração</b>
              <small>Placas gráficas</small>
            </span>
          </div>
          <div className="gta6-hardware-item">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              <b>Fracos, médios, bons e muito bons</b>
              <small>PCs</small>
            </span>
          </div>
        </div>

        <p className="gta6-final flex items-center justify-center gap-2">
          <Gift className="h-4 w-4" /> 93% · preparação para o Natal
        </p>
      </div>

      <p className="mt-6 text-center text-[9px] uppercase tracking-[0.32em] text-[#5f5a52]">
        locaus.fun · gta6 · 2026
      </p>
    </section>
  )
}
