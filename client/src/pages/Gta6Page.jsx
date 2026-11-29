import { Link } from 'react-router-dom'
import { ArrowLeft, AlertTriangle } from 'lucide-react'

/* ============================================================
   GTA6 — página limpa, sobre o espaço estelado do site.
   Sem terminal, sem scroll forçado, sem layout fixo.
   ============================================================ */

export default function Gta6Page() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 pb-16 pt-4">
      <Link to="/" className="ui-btn ui-btn-ghost ui-btn-sm">
        <ArrowLeft className="h-3.5 w-3.5" /> voltar
      </Link>

      <header className="mt-8 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center overflow-hidden rounded-3xl border border-[#e6e0d5]/12 bg-[#0a0b10]">
          <img src="/gta6.png" alt="GTA VI" className="h-full w-full object-cover" />
        </span>
        <p className="mt-5 text-[10px] font-medium uppercase tracking-[0.42em] text-[#e4cf9f]/85">
          build para PC
        </p>
        <h1 className="mt-2 font-display text-[clamp(2.6rem,8vw,4.6rem)] italic leading-none text-[#e6e0d5]">
          GTA6
        </h1>
        <p className="mt-3 text-sm text-[#948e84]">
          Ainda em desenvolvimento. Muito em breve.
        </p>
      </header>

      <div className="glass mt-8 rounded-2xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#e4cf9f]">
          <AlertTriangle className="h-3.5 w-3.5" /> avisos importantes
        </h2>
        <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-[#b9b2a6]">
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

      <p className="mt-6 text-center text-[9px] uppercase tracking-[0.32em] text-[#5f5a52]">
        locaus.fun · gta6 · 2026
      </p>
    </section>
  )
}
