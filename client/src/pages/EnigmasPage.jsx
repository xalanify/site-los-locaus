import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2, Trophy } from 'lucide-react'
import CartaEnigma from '../components/CartaEnigma'
import { authHeaders } from '../lib/auth'

/* ============================================================
   ENIGMAS — página limpa sobre o espaço estelado.
   O Enigma 2 está fechado (em breve). Vencedores anteriores.
   ============================================================ */

export default function EnigmasPage() {
  const [arquivo, setArquivo] = useState(null)
  const [erro, setErro] = useState('')
  const [zoom, setZoom] = useState(null)

  useEffect(() => {
    fetch('/api/enigma/arquivo', { headers: authHeaders(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) throw new Error('Sem resposta.')
        setArquivo(d)
      })
      .catch((e) => setErro(e.message || 'Não consegui abrir o arquivo.'))
  }, [])

  const vencedores = arquivo?.vencedores || []

  return (
    <section className="mx-auto w-full max-w-3xl px-5 pb-16 pt-4">
      <Link to="/" className="ui-btn ui-btn-ghost ui-btn-sm">
        <ArrowLeft className="h-3.5 w-3.5" /> voltar
      </Link>

      <header className="mt-10 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#e6e0d5]/12 bg-[#0a0b10]">
          <Trophy className="h-6 w-6 text-[#c9a86a]" />
        </span>
        <p className="mt-5 text-[10px] font-medium uppercase tracking-[0.42em] text-[#e4cf9f]/85">
          enigma 2 · em breve
        </p>
        <h1 className="mt-2 font-display text-[clamp(2.6rem,8vw,4.6rem)] italic leading-none text-[#e6e0d5]">
          Enigmas
        </h1>
        <p className="mt-3 text-sm text-[#948e84]">
          Um novo enigma está a ser preparado. Volta em breve.
        </p>
        {erro && <p className="mt-3 text-xs text-[#d99a86]">{erro}</p>}
      </header>

      <div className="glass mt-8 overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#e6e0d5]/8 px-5 py-3.5">
          <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c9a86a]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#c9a86a]" /> últimos vencedores
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-[#6b665d]">
            {vencedores.length} semana{vencedores.length === 1 ? '' : 's'}
          </span>
        </div>

        {!arquivo ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-4 w-4 animate-spin text-[#6b665d]" />
          </div>
        ) : vencedores.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[#948e84]">Ainda não há vencedores.</p>
        ) : (
          <ul>
            {vencedores.map((v) => (
              <li key={v.semana} className="border-b border-[#e6e0d5]/6 last:border-0">
                <button
                  type="button"
                  onClick={() => setZoom(v)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#c9a86a]/35 text-[#c9a86a]">
                    <Trophy className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[9px] uppercase tracking-[0.22em] text-[#c9a86a]/80">
                      enigma {String(v.semana).replace('semana-', '')}
                    </span>
                    <span className="mt-0.5 block truncate font-display text-xl italic text-[#e6e0d5]">
                      {v.nome}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#6b665d]">
                      1.º lugar · +{v.moedas} moedas · carta 1/1
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-[9px] uppercase tracking-[0.16em] text-[#c9a86a] sm:inline">
                    ver carta →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-6 text-center text-[9px] uppercase tracking-[0.32em] text-[#5f5a52]">
        locaus.fun · enigmas · 2026
      </p>

      {zoom && (
        <div
          className="fixed inset-0 z-[140] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setZoom(null)}
          role="presentation"
        >
          <div className="w-full max-w-[360px]" onClick={(e) => e.stopPropagation()}>
            <CartaEnigma nome={zoom.nome} ampliada />
            <div className="mt-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#c9a86a]">
                enigma {String(zoom.semana).replace('semana-', '')} · 1.º lugar
              </p>
              <button
                type="button"
                onClick={() => setZoom(null)}
                className="ui-btn ui-btn-ghost ui-btn-sm mt-2 w-full justify-center"
              >
                fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
