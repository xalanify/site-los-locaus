import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Play, Pause, Loader2, Volume2, VolumeX, X } from 'lucide-react'
import { useRadio } from './RadioProvider'

/* ============================================================
   RÁDIO LOCAUS — pequeno "island" no topo quando se está
   noutra página com a rádio iniciada. O som continua no
   RadioProvider; aqui só aparecem a música, cor e controlos.
   ============================================================ */
export default function RadioIsland() {
  const location = useLocation()
  const {
    estado,
    aTocar,
    iniciada,
    carregando,
    volume,
    mudo,
    alternar,
    alternarMudo,
    desligar,
  } = useRadio()

  const visivel = Boolean(iniciada && location.pathname !== '/' && estado)

  /* reserva espaço no topo da página para o island não tapar cabeçalho/textos */
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    document.body.classList.toggle('radio-island-visivel', visivel)
    return () => document.body.classList.remove('radio-island-visivel')
  }, [visivel])

  if (!visivel) return null

  const est = estado.estacao
  const faixa = estado.faixa
  const progresso = Math.min(100, (estado.offset / Math.max(1, estado.duracao)) * 100)

  return (
    <div
      className={`radio-island${aTocar ? ' is-playing' : ''}`}
      style={{
        '--radio-cor': est.cor,
        '--radio-cor2': est.cor2 || est.cor,
        '--radio-tinta': est.tinta || '#111111',
        '--radio-logo': `url(${est.logo})`,
      }}
      role="region"
      aria-label={`Rádio Locaus · ${est.nome}`}
      data-estacao={est.id}
      data-tocando={aTocar ? '1' : '0'}
      data-carregando={carregando ? '1' : '0'}
    >
      <div className="radio-island-fundo" aria-hidden="true" />

      <button
        type="button"
        className="radio-island-play"
        onClick={alternar}
        aria-label={aTocar ? `Pausar ${est.nome}` : `Ouvir ${est.nome}`}
      >
        {aTocar && carregando ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : aTocar ? (
          <Pause className="h-4 w-4" fill="currentColor" />
        ) : (
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        )}
      </button>

      <Link to="/" className="radio-island-info" title="Abrir a Rádio Locaus">
        <span className="radio-island-meta">
          <span className="radio-island-estacao">{est.nome}</span>
          <img
            className="radio-island-gta"
            src={est.logoGta}
            alt=""
            aria-hidden="true"
            draggable="false"
          />
          <span className="radio-island-freq">{est.freq}</span>
        </span>
        <strong className="radio-island-faixa">{faixa.titulo}</strong>
        <small className="radio-island-artista">{faixa.artista}</small>
        <span className="radio-island-barra" aria-hidden="true">
          <span style={{ width: `${progresso}%` }} />
        </span>
      </Link>

      <div className="radio-island-controlos">
        <button
          type="button"
          className="radio-island-btn"
          onClick={alternarMudo}
          aria-label={mudo || volume === 0 ? 'Ativar som da rádio' : 'Silenciar rádio'}
        >
          {mudo || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          className="radio-island-btn is-fechar"
          onClick={desligar}
          aria-label="Desligar rádio"
          title="Desligar rádio"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
