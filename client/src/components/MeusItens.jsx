import { useEffect, useMemo, useState } from 'react'
import { Loader2, TrendingUp, TrendingDown, Coins, RefreshCw } from 'lucide-react'
import { authHeaders } from '../lib/auth'
import { confirmar, toast } from './Feedback'
import MoedaLocaus from './MoedaLocaus'
import ItemMini from './ItemMini'
import { SkeletonLinhas } from './Skeleton'
import { classesNome } from '../data/nomeEfeitos'

/* ============================================================
   OS MEUS ITENS — o que tenho e quanto vale no mercado.
   A venda é feita diretamente ao mercado (sem anúncios entre
   membros nem propostas de troca).
   ============================================================ */

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-PT')

const NOME_TIPO = { cor: 'Cor de nome', carta: 'Carta', estilo: 'Estilo de perfil' }

export default function MeusItens() {
  const [dados, setDados] = useState(null)
  const [me, setMe] = useState(null)
  const [erro, setErro] = useState('')
  const [busy, setBusy] = useState('')

  const carregar = async () => {
    try {
      const r = await fetch('/api/mercado/meus', { headers: authHeaders(), cache: 'no-store' })
      const d = await r.json().catch(() => null)
      if (!r.ok) throw new Error((d && d.error) || 'Não foi possível abrir os teus itens.')
      setDados(d)
      setErro('')
    } catch (e) {
      setErro(e.message)
      setDados({ itens: [], saldo: {} })
    }
  }

  useEffect(() => {
    carregar()
    fetch('/api/users/me', { headers: authHeaders(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setMe(d))
      .catch(() => {})
  }, [])

  const venderAgora = async (item) => {
    const ok = await confirmar(
      `Vender “${item.nome}” ao mercado por ${fmt(item.preco_venda)} moedas? Perdes o cosmético.`,
      { titulo: 'Vender ao mercado?', okTexto: 'Vender', perigoso: true },
    )
    if (!ok) return
    setBusy(item.id)
    try {
      const r = await fetch('/api/mercado/vender', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: item.id }),
      })
      const d = await r.json().catch(() => null)
      if (!r.ok) throw new Error((d && d.error) || 'Não foi possível vender.')
      toast.ok(`${item.nome} vendido. Recebeste ${fmt(d.recebido)} moedas.`)
      window.dispatchEvent(new Event('locaus:moedas'))
      await carregar()
    } catch (e) {
      toast.erro(e.message)
    } finally {
      setBusy('')
    }
  }

  const itens = useMemo(() => (dados && dados.itens) || [], [dados])

  if (!dados) {
    return (
      <div aria-busy="true" aria-label="A abrir os teus itens">
        {erro ? (
          <p className="rounded-2xl border border-white/10 bg-[#121214]/80 py-20 text-center text-sm text-gray-400">
            {erro}
          </p>
        ) : (
          <SkeletonLinhas n={5} />
        )}
      </div>
    )
  }

  if (!itens.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
        <Coins className="mx-auto h-8 w-8 text-zinc-600" />
        <p className="mt-3 text-sm font-bold text-white">Ainda não tens cosméticos</p>
        <p className="mt-1 text-xs text-zinc-500">
          Compra no mercado ou abre um Locaus Pack para começares a tua coleção.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/[0.06] px-3 py-1.5 text-xs font-bold text-amber-100">
          <MoedaLocaus size={14} /> {Number(dados.saldo?.disponiveis || 0).toLocaleString('pt-PT')}{' '}
          disponíveis
        </span>
        <button type="button" onClick={carregar} className="ui-btn ui-btn-ghost ui-btn-sm">
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {itens.map((item) => {
          const sobe = item.variacao >= 0
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-white/[0.07] bg-[#101012]/85 p-3"
            >
              <div className="flex items-start gap-3">
                <span className="shrink-0">
                  <ItemMini item={item} me={me} />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-bold ${
                      item.tipo === 'cor' ? classesNome(item.valor) || 'text-white' : 'text-white'
                    }`}
                  >
                    {item.nome}
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                    {NOME_TIPO[item.tipo] || item.tipo}
                  </p>
                  <p className="mt-1 flex items-baseline gap-1">
                    <span className="font-display text-base font-black text-white">
                      {fmt(item.preco)}
                    </span>
                    <MoedaLocaus size={12} />
                    <span className="text-[10px] font-semibold text-zinc-500">mercado</span>
                    <span
                      className={`ml-1 flex items-center gap-0.5 text-[10px] font-bold ${
                        sobe ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {sobe ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {item.variacao.toFixed(1)}%
                    </span>
                  </p>
                </div>
              </div>

              {item.minhasVendas?.length > 0 && (
                <ul className="mt-2 space-y-0.5 border-t border-white/[0.05] pt-2">
                  {item.minhasVendas.slice(0, 2).map((v, i) => (
                    <li key={i} className="flex justify-between text-[10px] text-zinc-500">
                      <span className="truncate">
                        {v.tipo === 'venda' ? 'Venda' : 'Compra'} · {v.username || 'Mercado'}
                        {v.contraparte ? ` → ${v.contraparte}` : ''}
                      </span>
                      <span className="font-bold text-zinc-300">{fmt(v.preco)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3">
                {item.emBreve ? (
                  <span className="block rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-center text-[11px] font-bold text-zinc-500">
                    Em breve — ainda não é possível vender
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => venderAgora(item)}
                    disabled={busy === item.id}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-bold text-zinc-200 hover:border-[#d8b98a]/40 hover:text-white disabled:opacity-60"
                  >
                    {busy === item.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Coins className="h-3.5 w-3.5" />
                    )}
                    Vender ao mercado por {fmt(item.preco_venda)}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
