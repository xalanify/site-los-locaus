import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

/* ============================================================
   GTA6 — aviso compacto na home (o detalhe está em /gta6)
   ============================================================ */

export default function Gta6Banner() {
  return (
    <section className="gta6-banner relative mb-4 overflow-hidden rounded-2xl border border-[#e6e0d5]/9 bg-[#08090d]/60">
      <div className="flex items-center gap-4 p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-[#e6e0d5]/12 bg-[#0a0b10]">
          <img src="/gta6.png" alt="GTA VI" className="h-full w-full object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[9px] font-medium uppercase tracking-[0.32em] text-[#e4cf9f]/80">
            GTA 6
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8fbf9f]/30 bg-[#8fbf9f]/10 px-1.5 py-0.5 text-[8px] tracking-[0.18em] text-[#8fbf9f]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#8fbf9f] opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#8fbf9f]" />
              </span>
              ao vivo
            </span>
          </p>
          <h2 className="font-display text-[clamp(17px,2.2vw,23px)] italic leading-tight text-[#e6e0d5]">
            Build para PC em breve
          </h2>
        </div>
        <Link to="/gta6" className="ui-btn ui-btn-ghost ui-btn-sm shrink-0">
          avisos <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  )
}
