import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Crosshair, Radio, Shield } from 'lucide-react'
import { Skeleton } from './Skeleton'

/* ============================================================
   Torneios na home mobile — só informação + contagem.
   O "Ver" leva para /previsoes.
   ============================================================ */

const JOGOS = {
  r6: { nome: 'R6', Icon: Shield },
  cs2: { nome: 'CS2', Icon: Crosshair },
}

function escolherTorneio(matches) {
  const agora = Date.now()
  const validos = (Array.isArray(matches) ? matches : []).filter((m) => {
    if (!m?.start_time || Number(m.status) === 3) return false
    const t = new Date(m.start_time).getTime()
    return t > agora - 3 * 3600 * 1000
  })
  const vivos = validos
    .filter((m) => Number(m.status) === 2)
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
  const futuros = validos
    .filter((m) => new Date(m.start_time).getTime() > agora)
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
  const match = vivos[0] || futuros[0]
  if (!match) return null
  return {
    match,
    live: Number(match.status) === 2,
  }
}

function dataCurta(iso) {
  try {
    return new Date(iso).toLocaleString('pt-PT', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function contagem(start, live, agora) {
  const diff = new Date(start).getTime() - agora
  if (live || diff <= 0) {
    return (
      <span className="m-tour-live">
        <span className="m-live-dot" /> A decorrer
      </span>
    )
  }
  const dias = Math.floor(diff / 86400000)
  const horas = Math.floor((diff % 86400000) / 3600000)
  const min = Math.floor((diff % 3600000) / 60000)
  const seg = Math.floor((diff % 60000) / 1000)
  const p = (n) => String(n).padStart(2, '0')
  return (
    <>
      {dias > 0 && <span className="m-tour-days">{dias}d </span>}
      {p(horas)}:{p(min)}:{p(seg)}
    </>
  )
}

export default function MobileTournaments() {
  const [r6, setR6] = useState([])
  const [cs2, setCs2] = useState([])
  const [proximo, setProximo] = useState(null)
  const [carregado, setCarregado] = useState(false)
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    let vivo = true

    const buscar = async (url) => {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 7000)
      try {
        const r = await fetch(url, { cache: 'no-store', signal: ctrl.signal })
        return r.ok ? r.json() : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    }

    const carregar = () => {
      const p1 = buscar('/api/previsoes?limit=50').then((d) => {
        if (vivo) setR6(Array.isArray(d?.matches) ? d.matches : [])
      })
      const p2 = buscar('/api/previsoes/cs2').then((d) => {
        if (vivo) setCs2(Array.isArray(d?.matches) ? d.matches : [])
      })
      const p3 = buscar('/api/previsoes/proximo-torneio').then((d) => {
        if (vivo) setProximo(d?.torneio || null)
      })
      Promise.allSettled([p1, p2, p3]).then(() => {
        if (vivo) setCarregado(true)
      })
    }

    carregar()
    const iv = setInterval(carregar, 300000)
    const aoVoltar = () => {
      if (!document.hidden) carregar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      vivo = false
      clearInterval(iv)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])

  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const fallbackR6 = useMemo(() => {
    if (!proximo?.inicio) return null
    return {
      match: {
        competition: proximo.nome || proximo.campeonato || 'Torneio',
        championship: proximo.campeonato || '',
        phase: proximo.fase || '',
        start_time: proximo.inicio,
        status: 1,
      },
      live: false,
    }
  }, [proximo])

  const itens = useMemo(() => {
    const lista = []
    const r6Info = escolherTorneio(r6) || fallbackR6
    const cs2Info = escolherTorneio(cs2)
    if (r6Info) lista.push({ id: 'r6', ...r6Info })
    if (cs2Info) lista.push({ id: 'cs2', ...cs2Info })
    return lista.sort(
      (a, b) => new Date(a.match.start_time) - new Date(b.match.start_time),
    )
  }, [r6, cs2, fallbackR6])

  return (
    <section className="m-tour">
      <header className="m-tour-head">
        <span className="m-tour-title">
          <Radio className="h-3.5 w-3.5" /> Torneios
        </span>
        <Link to="/previsoes" className="m-tour-ver">
          Ver <ArrowRight className="h-3 w-3" />
        </Link>
      </header>

      {itens.length > 0 ? (
        itens.map(({ id, match, live }) => {
          const meta = JOGOS[id]
          const Icon = meta.Icon
          const nome =
            match.competition || match.championship || 'Torneio'
          return (
            <div className="m-tour-row" key={id}>
              <span className="m-tour-ico">
                <Icon className="h-4 w-4" />
              </span>
              <span className="m-tour-main">
                <strong>{nome}</strong>
                <small>
                  {meta.nome} · {dataCurta(match.start_time)}
                </small>
              </span>
              <span className={`m-tour-count ${live ? 'is-live' : ''}`}>
                {contagem(match.start_time, live, agora)}
              </span>
            </div>
          )
        })
      ) : !carregado ? (
        <div className="m-tour-skel" aria-hidden="true">
          {[0, 1].map((i) => (
            <div className="m-tour-skel-row" key={i}>
              <Skeleton className="h-8 w-8 rounded-[10px]" />
              <div className="m-tour-skel-txt">
                <Skeleton className="h-2.5 w-[52%]" />
                <Skeleton className="mt-1.5 h-2 w-[34%]" />
              </div>
              <Skeleton className="h-2.5 w-12" />
            </div>
          ))}
        </div>
      ) : (
        <p className="m-tour-empty">Sem torneios agendados.</p>
      )}
    </section>
  )
}
