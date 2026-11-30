import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Zap,
  Eraser,
  MemoryStick,
  Package,
  ShieldCheck,
  LogIn,
  AlertTriangle,
  Monitor,
  Check,
  Sparkles,
} from 'lucide-react'
import PageShell from '../components/PageShell'

/* ============================================================
   CLEAN SETUP BY XALANA — página experimental local.
   ============================================================ */

const RECURSOS = [
  {
    Icon: Zap,
    titulo: 'Otimizações',
    texto:
      'As 69 tweaks do WinUtil, com presets Mínimo, Normal e Extremo. Vê mais tweaks de uma vez e aplica ou reverte.',
    cor: '#e4cf9f',
  },
  {
    Icon: Eraser,
    titulo: 'Limpeza do Windows',
    texto:
      'Temporários, browsers, ícones, fontes, Windows Update, Reciclagem, dumps e DISM — organizados por grupos.',
    cor: '#8fbf9f',
  },
  {
    Icon: MemoryStick,
    titulo: 'RAM + standby',
    texto:
      'Liberta working sets, cache e standby memory. Mostra RAM livre, cache e standby antes e depois.',
    cor: '#c9a86a',
  },
  {
    Icon: Package,
    titulo: 'Programas',
    texto:
      'Instala e atualiza com winget, analisa tudo o que está instalado e remove por completo — incluindo ficheiros, pastas e registos (leftovers).',
    cor: '#e6e0d5',
  },
]

function Cartao({ Icon, titulo, texto, cor = '#c9a86a' }) {
  return (
    <div className="glass rounded-2xl p-5">
      <span
        className="grid h-11 w-11 place-items-center rounded-xl border"
        style={{ borderColor: `${cor}44`, background: `${cor}12`, color: cor }}
      >
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-3 font-display text-[22px] italic text-[#e6e0d5]">{titulo}</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-[#a8a196]">{texto}</p>
    </div>
  )
}

export default function Ferramentas2Page() {
  return (
    <PageShell className="ferramentas2">
      <div className="mx-auto w-full max-w-5xl">
        <Link to="/ferramentas" className="ui-btn ui-btn-ghost ui-btn-sm">
          <ArrowLeft className="h-4 w-4" /> voltar às ferramentas
        </Link>

        {/* hero */}
        <header className="relative mt-6 overflow-hidden rounded-3xl border border-[#e6e0d5]/10 bg-[#08090d]/60 p-6 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(201,168,106,.18), transparent 70%)' }}
          />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e4cf9f]">
                <Sparkles className="h-3.5 w-3.5" /> beta local
              </span>

              <h1 className="mt-4 font-display text-[clamp(2.8rem,8vw,4.6rem)] italic leading-[0.95] text-[#e6e0d5]">
                Clean Setup
              </h1>
              <p className="mt-1 font-display text-2xl italic text-[#e4cf9f]">by Xalana</p>

              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#a8a196]">
                Um app nativo em Rust para otimizar, limpar e preparar o Windows. Login com a tua
                conta Locaus e sessão memorizada.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="/downloads/CleanSetupByXalana.exe"
                  download
                  className="ui-btn ui-btn-primary text-[14px]"
                >
                  <Download className="h-4 w-4" /> Instalar app
                </a>
                <a href="#recursos" className="ui-btn ui-btn-ghost text-[14px]">
                  Ver o que faz <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[#8d877c]">
                <span className="inline-flex items-center gap-1.5">
                  <Monitor className="h-4 w-4" /> Windows 10 / 11
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> requer administrador
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Package className="h-4 w-4" /> portátil · ≈ 4,7 MB
                </span>
              </p>
            </div>

            <div className="relative mx-auto shrink-0">
              <div className="absolute inset-0 -z-10 rounded-3xl bg-[#c9a86a]/10 blur-2xl" />
              <div className="rounded-[28px] border border-[#e6e0d5]/12 bg-[#0a0b10]/80 p-4 shadow-[0_24px_60px_rgba(0,0,0,.5)]">
                <img
                  src="/cleansetup-icon.png"
                  alt="Clean Setup By Xalana"
                  width="152"
                  height="152"
                  className="h-36 w-36 rounded-2xl"
                />
                <p className="mt-2 text-center text-[11px] uppercase tracking-[0.16em] text-[#6b665d]">
                  v0.2 · rust
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* recursos */}
        <section id="recursos" className="mt-10 scroll-mt-24">
          <h2 className="font-display text-3xl italic text-[#e6e0d5]">O que faz</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {RECURSOS.map((r) => (
              <Cartao key={r.titulo} {...r} />
            ))}
          </div>
        </section>

        {/* instalar */}
        <section className="glass mt-10 overflow-hidden rounded-3xl">
          <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="flex items-center gap-2 font-display text-3xl italic text-[#e6e0d5]">
                <Download className="h-5 w-5 text-[#c9a86a]" /> Instalar
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#a8a196]">
                Descarrega o executável portátil. Não precisa de instalador. Na primeira abertura,
                entra com a tua conta Locaus.
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-[#8d877c]">
                O Windows pode mostrar um aviso do SmartScreen por o executável ainda não estar
                assinado. Escolhe “Mais informações → Executar mesmo assim”.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-[#a8a196]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#8fbf9f]" /> sem instalador
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#8fbf9f]" /> sessão memorizada
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#8fbf9f]" /> winget incluído
                </span>
              </div>
            </div>
            <a
              href="/downloads/CleanSetupByXalana.exe"
              download
              className="ui-btn ui-btn-primary shrink-0 justify-center text-[14px]"
            >
              <Download className="h-4 w-4" /> Instalar app
            </a>
          </div>
        </section>

        {/* login + segurança */}
        <section className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="glass rounded-2xl p-5">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#e6e0d5]">
              <LogIn className="h-4 w-4 text-[#c9a86a]" /> Entra com a conta Locaus
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a8a196]">
              Só entra quem tem conta no site. A sessão fica guardada para não teres de entrar
              sempre.
            </p>
          </div>

          <div className="glass rounded-2xl p-5">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#e6e0d5]">
              <AlertTriangle className="h-4 w-4 text-[#d99a86]" /> Antes de otimizar
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#a8a196]">
              Cria um ponto de restauro. As tweaks avançadas estão marcadas e pedem confirmação.
            </p>
          </div>
        </section>

        <p className="mt-6 text-[12px] leading-relaxed text-[#7d776d]">
          Tweaks baseadas no WinUtil, de Chris Titus Tech (MIT). O Clean Setup é um cliente
          autónomo e não é afiliado ao WinUtil.
        </p>

        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.22em] text-[#5f5a52]">
          locaus.fun · clean setup · beta local
        </p>
      </div>
    </PageShell>
  )
}
