import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Radio,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Loader2,
  Signal,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ListMusic,
  X,
} from 'lucide-react'
import { RADIO_ESTACOES } from '../data/radioLocaus'
import { useRadio } from './RadioProvider'

const mmss = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0))
  const m = Math.floor(n / 60)
  const seg = n % 60
  return `${m}:${String(seg).padStart(2, '0')}`
}

/* ============================================================
   RÁDIO LOCAUS — card completo na página inicial
   O som/player vive no RadioProvider (global), para continuar
   a tocar quando se muda de página.
   ============================================================ */
export default function RadioLocaus({ variante = 'desktop' }) {
  const {
    estacaoId,
    estacao: est,
    estado,
    aTocar,
    carregando,
    erro,
    volume,
    mudo,
    alternar,
    escolherEstacao,
    mudarVolume,
    alternarMudo,
  } = useRadio()

  const [setas, setSetas] = useState({ overflow: false, esq: false, dir: false })
  const [listaAberta, setListaAberta] = useState(false)
  const [aberta, setAberta] = useState(false)
  const estacoesRef = useRef(null)
  const painelRef = useRef(null)

  const atualizarSetas = () => {
    const el = estacoesRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const overflow = max > 4
    const esq = el.scrollLeft > 4
    const dir = el.scrollLeft < max - 4
    setSetas((s) => (s.overflow === overflow && s.esq === esq && s.dir === dir ? s : { overflow, esq, dir }))
  }

  const rolarEstacoes = (dir) => {
    const el = estacoesRef.current
    if (!el) return
    const item = el.querySelector('.radio-locaus-estacao')
    const passo = Math.max(
      132,
      Math.round((item?.getBoundingClientRect().width || 140) + 6),
      Math.round(el.clientWidth * 0.72),
    )
    try {
      el.scrollBy({ left: dir * passo, behavior: 'smooth' })
    } catch {
      el.scrollLeft += dir * passo
    }
  }

  /* setas nas estações quando nem todas cabem no card */
  useEffect(() => {
    const el = estacoesRef.current
    if (!el) return undefined
    atualizarSetas()
    const t = setTimeout(atualizarSetas, 80)
    const aoRolar = () => atualizarSetas()
    el.addEventListener('scroll', aoRolar, { passive: true })
    window.addEventListener('resize', atualizarSetas)
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(atualizarSetas)
      ro.observe(el)
    }
    // se a estação ativa estiver escondida, trá-la para a vista
    const ativo = el.querySelector('.radio-locaus-estacao[aria-selected="true"]')
    if (ativo) {
      const a = ativo.getBoundingClientRect()
      const c = el.getBoundingClientRect()
      if (a.left < c.left - 1 || a.right > c.right + 1) {
        const alvo = el.scrollLeft + (a.left - c.left) - (el.clientWidth - a.width) / 2
        try {
          el.scrollTo({ left: Math.max(0, alvo), behavior: 'smooth' })
        } catch {
          el.scrollLeft = Math.max(0, alvo)
        }
      }
    }
    return () => {
      clearTimeout(t)
      el.removeEventListener('scroll', aoRolar)
      window.removeEventListener('resize', atualizarSetas)
      ro?.disconnect?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estacaoId])

  useEffect(() => {
    if (!listaAberta) return undefined
    const aoTeclado = (e) => {
      if (e.key === 'Escape') setListaAberta(false)
    }
    window.addEventListener('keydown', aoTeclado)
    return () => window.removeEventListener('keydown', aoTeclado)
  }, [listaAberta])

  /* Fechada: o painel continua montado para animar, mas fica inerte
     (sem foco por teclado nem cliques). */
  useEffect(() => {
    const el = painelRef.current
    if (!el) return
    try {
      el.inert = !aberta
    } catch {
      /* browsers antigos */
    }
  }, [aberta])

  if (!estado) return null
  const faixa = estado.faixa
  const seguinte = estado.seguinte
  const progresso = Math.min(100, (estado.offset / Math.max(1, estado.duracao)) * 100)
  const faixas = est.faixas || []
  const indiceAtual = estado.indice || 0
  const fila = faixas.map((_, off) => faixas[(indiceAtual + off) % faixas.length])
  const modalVars = {
    '--radio-cor': est.cor,
    '--radio-cor2': est.cor2 || est.cor,
    '--radio-tinta': est.tinta || '#111111',
    '--radio-logo': `url(${est.logo})`,
  }

  return (
    <>
      <div className={`radio-locaus-shell${aberta ? ' is-open' : ''}`} style={modalVars}>
        <button
          type="button"
          className={`radio-locaus-toggle${aberta ? ' is-open' : ''}`}
          onClick={() => setAberta((v) => !v)}
          aria-expanded={aberta}
          aria-controls="radio-locaus-painel"
        >
          <span className="radio-locaus-toggle-info">
            <span className="radio-locaus-icone" aria-hidden="true">
              <Radio className="h-4 w-4" />
            </span>
            <span className="radio-locaus-toggle-txt">
              <strong>RÁDIO LOCAUS</strong>
              <small>Web rádio da comunidade</small>
            </span>
          </span>
          <span className="radio-locaus-toggle-acao">
            <span>{aberta ? 'Fechar rádio' : 'Abrir rádio'}</span>
            <ChevronDown className="radio-locaus-toggle-seta h-4 w-4" aria-hidden="true" />
          </span>
        </button>

        <div
          ref={painelRef}
          id="radio-locaus-painel"
          className={`radio-locaus-painel${aberta ? ' is-open' : ''}`}
          aria-hidden={!aberta}
        >
          <div className="radio-locaus-painel-inner">
            <div
              className={`radio-locaus home-card radio-locaus--${variante}${aTocar ? ' is-playing' : ''}`}
              style={modalVars}
              data-estacao={est.id}
              data-tocando={aTocar ? '1' : '0'}
              data-carregando={carregando ? '1' : '0'}
            >
        <div key={est.id} className="radio-locaus-fundo" aria-hidden="true" />

        <div key={`logo-${est.id}`} className="radio-locaus-art">
          <img src={est.logo} alt={`Logótipo ${est.nome}`} draggable="false" />
        </div>

        <div className="radio-locaus-top">
          <div className="radio-locaus-brand">
            <span className="radio-locaus-icone">
              <Radio className="h-4 w-4" />
            </span>
            <div className="radio-locaus-titulo">
              <strong>RÁDIO LOCAUS</strong>
              <small>A mesma música, ao mesmo tempo, para todos</small>
            </div>
          </div>
          <span className="radio-locaus-live" title="Sincronizada para todos os membros">
            <Signal className="h-3 w-3" />
            NO AR · SINCRONIZADA
          </span>
        </div>

        <div className={`radio-locaus-estacoes-wrap${setas.overflow ? ' tem-setas' : ''}`}>
          {setas.overflow && (
            <button
              type="button"
              className="radio-locaus-seta is-esq"
              onClick={() => rolarEstacoes(-1)}
              disabled={!setas.esq}
              aria-label="Ver rádios anteriores"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <div
            ref={estacoesRef}
            className="radio-locaus-estacoes"
            style={{ '--radio-total-estacoes': RADIO_ESTACOES.length }}
            role="tablist"
            aria-label="Estações da Rádio Locaus"
          >
            {RADIO_ESTACOES.map((e) => (
              <button
                key={e.id}
                type="button"
                role="tab"
                aria-selected={e.id === est.id}
                className={`radio-locaus-estacao${e.id === est.id ? ' is-activa' : ''}`}
                style={{
                  '--estacao-cor': e.cor,
                  '--estacao-cor2': e.cor2 || e.cor,
                  '--estacao-tinta': e.tinta || '#111111',
                }}
                onClick={() => escolherEstacao(e.id)}
                title={`${e.nome} · ${e.genero}`}
              >
                <span className="radio-locaus-estacao-top">
                  <span className="radio-locaus-estacao-nome">{e.nome}</span>
                  <span className={`radio-locaus-estacao-logo${e.id === 'locaus' ? ' is-foto' : ''}`}>
                    <img
                      className="radio-locaus-estacao-gta"
                      src={e.logoGta}
                      alt={`Logótipo ${e.origem}`}
                      title={e.origem}
                      draggable="false"
                    />
                  </span>
                </span>
                <small>
                  {e.freq} · {e.origem}
                </small>
              </button>
            ))}
          </div>
          {setas.overflow && (
            <button
              type="button"
              className="radio-locaus-seta is-dir"
              onClick={() => rolarEstacoes(1)}
              disabled={!setas.dir}
              aria-label="Ver próximas rádios"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="radio-locaus-player">
          <button
            type="button"
            className="radio-locaus-play"
            onClick={alternar}
            aria-label={aTocar ? `Pausar ${est.nome}` : `Ouvir ${est.nome}`}
          >
            {aTocar && carregando ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : aTocar ? (
              <Pause className="h-5 w-5" fill="currentColor" />
            ) : (
              <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
            )}
          </button>

          <div className="radio-locaus-agora">
            <div className="radio-locaus-meta">
              <span className="radio-locaus-nome-estacao">{est.nome}</span>
              <img
                className="radio-locaus-gta-actual"
                src={est.logoGta}
                alt={`Logótipo ${est.origem}`}
                title={est.origem}
                draggable="false"
              />
              <span className="radio-locaus-genero">
                {est.freq} · {est.genero}
              </span>
            </div>
            <strong className="radio-locaus-faixa" title={faixa.titulo}>
              {faixa.titulo}
            </strong>
            <span className="radio-locaus-artista" title={faixa.artista}>
              {faixa.artista}
            </span>
            <div
              className="radio-locaus-barra"
              role="progressbar"
              aria-label="Progresso da faixa"
              aria-valuemin={0}
              aria-valuemax={Math.round(estado.duracao)}
              aria-valuenow={Math.round(estado.offset)}
            >
              <span style={{ width: `${progresso}%` }} />
            </div>
            <div className="radio-locaus-tempos">
              <span>{mmss(estado.offset)}</span>
              <span
                className="radio-locaus-seguinte"
                title={seguinte ? `${seguinte.artista} — ${seguinte.titulo}` : ''}
              >
                {seguinte ? `A seguir: ${seguinte.titulo}` : ''}
              </span>
              <span>{mmss(estado.duracao)}</span>
            </div>
          </div>

          <div className="radio-locaus-controlos">
            <button
              type="button"
              className="radio-locaus-lista-btn"
              onClick={() => setListaAberta(true)}
              aria-label={`Ver lista de músicas de ${est.nome}`}
              title="Ver lista de músicas"
            >
              <ListMusic className="h-4 w-4" />
              <span>Lista</span>
            </button>
            <button
              type="button"
              className="radio-locaus-som"
              onClick={alternarMudo}
              aria-label={mudo ? 'Ativar som da rádio' : 'Silenciar rádio'}
            >
              {mudo || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={mudo ? 0 : volume}
              onChange={(e) => mudarVolume(e.target.value)}
              className="radio-locaus-volume"
              aria-label="Volume da Rádio Locaus"
            />
          </div>
        </div>

        {erro && <p className="radio-locaus-erro">{erro}</p>}
            </div>
          </div>
        </div>
      </div>

      {listaAberta &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="radio-lista-overlay"
            style={modalVars}
            role="dialog"
            aria-modal="true"
            aria-label={`Lista de músicas de ${est.nome}`}
            onClick={() => setListaAberta(false)}
          >
            <div className="radio-lista-modal" onClick={(e) => e.stopPropagation()}>
              <header className="radio-lista-head">
                <div className="radio-lista-head-info">
                  <img className="radio-lista-logo" src={est.logo} alt={`Logótipo ${est.nome}`} />
                  <div className="radio-lista-titulos">
                    <small>
                      RÁDIO LOCAUS · {est.freq} · {est.origem}
                    </small>
                    <h3>{est.nome}</h3>
                    <p>{est.genero}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="radio-lista-fechar"
                  onClick={() => setListaAberta(false)}
                  aria-label="Fechar lista"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="radio-lista-aviso">
                Lista em direto · ordem de emissão · apenas para visualizar
              </div>

              <ol className="radio-lista-faixas">
                {fila.map((f, pos) => (
                  <li
                    key={`${f.yt}-${pos}`}
                    className={`radio-lista-item${pos === 0 ? ' is-atual' : ''}`}
                  >
                    <span className="radio-lista-num">{pos + 1}</span>
                    <span className="radio-lista-info">
                      <strong>{f.titulo}</strong>
                      <small>{f.artista}</small>
                    </span>
                    <span className="radio-lista-dur">
                      {pos === 0 && <em>A tocar agora</em>}
                      <span>{mmss(f.duracao)}</span>
                    </span>
                  </li>
                ))}
              </ol>

              <footer className="radio-lista-foot">
                A emissão é sincronizada para todos. A lista começa na faixa que está a dar agora.
              </footer>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
