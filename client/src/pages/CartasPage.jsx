import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X, LayoutGrid, Sparkles, ShoppingBag, UserRound } from 'lucide-react'
import PageShell from '../components/PageShell'
import PageHeader from '../components/PageHeader'
import CartasGaleria from '../components/CartasGaleria'
import ProfileCard, { estiloCarta } from '../components/ProfileCard'
import Modal from '../components/ui/Modal'
import { SkeletonPagina } from '../components/Skeleton'

/* ============================================================
   Página das cartas — catálogo dos membros (Studio)
   ------------------------------------------------------------
   Pesquisa com label/ajuda visíveis, filtros por tipo de carta,
   ordenação, estado vazio claro e pré-visualização acessível.
   ============================================================ */

const FILTROS = [
  { id: 'todas', nome: 'Todas' },
  { id: 'essencial', nome: 'Essenciais' },
  { id: 'arte', nome: 'Arte' },
  { id: 'fotografia', nome: 'Fotografia' },
  { id: 'especial', nome: 'Especiais' },
]

const ORDENS = [
  { id: 'nome', nome: 'Nome (A–Z)' },
  { id: 'nome-desc', nome: 'Nome (Z–A)' },
  { id: 'estilo', nome: 'Estilo da carta' },
  { id: 'online', nome: 'Online primeiro' },
]

const jogosDe = (m) =>
  [
    ...new Set([...(m.game_accounts || []), ...Object.keys(m.game_ranks || {})]),
  ].filter((g) => g !== 'csgo')

export default function CartasPage() {
  const [membros, setMembros] = useState([])
  const [aCarregar, setACarregar] = useState(true)
  const [erro, setErro] = useState('')
  const [query, setQuery] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [ordem, setOrdem] = useState('nome')
  const [cartaZoom, setCartaZoom] = useState(null)

  useEffect(() => {
    let vivo = true
    fetch('/api/users/list', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Não foi possível carregar o catálogo.')
        return r.json()
      })
      .then((d) => {
        if (vivo) setMembros(Array.isArray(d?.users) ? d.users : [])
      })
      .catch((e) => {
        if (vivo) setErro(e.message || 'Não foi possível carregar o catálogo.')
      })
      .finally(() => {
        if (vivo) setACarregar(false)
      })
    return () => {
      vivo = false
    }
  }, [])

  const contagens = useMemo(() => {
    const base = { todas: membros.length }
    for (const m of membros) {
      const c = estiloCarta(m.card_style || 'padrao').categoria
      base[c] = (base[c] || 0) + 1
    }
    return base
  }, [membros])

  const estilosUnicos = useMemo(
    () => new Set(membros.map((m) => m.card_style || 'padrao')).size,
    [membros],
  )

  const online = useMemo(() => membros.filter((m) => m.online).length, [membros])

  const filtrados = useMemo(() => {
    const termo = query.trim().toLowerCase()
    const lista = membros.filter((m) => {
      const meta = estiloCarta(m.card_style || 'padrao')
      const passaFiltro = filtro === 'todas' || meta.categoria === filtro
      const passaBusca =
        !termo ||
        String(m.username || '').toLowerCase().includes(termo) ||
        meta.nome.toLowerCase().includes(termo)
      return passaFiltro && passaBusca
    })
    const valor = (m) => String(m.username || '').toLowerCase()
    if (ordem === 'nome-desc') return lista.slice().sort((a, b) => valor(b).localeCompare(valor(a)))
    if (ordem === 'estilo') {
      return lista
        .slice()
        .sort(
          (a, b) =>
            estiloCarta(a.card_style).nome.localeCompare(estiloCarta(b.card_style).nome, 'pt') ||
            valor(a).localeCompare(valor(b)),
        )
    }
    if (ordem === 'online') {
      return lista
        .slice()
        .sort((a, b) => Number(Boolean(b.online)) - Number(Boolean(a.online)) || valor(a).localeCompare(valor(b)))
    }
    return lista.slice().sort((a, b) => valor(a).localeCompare(valor(b)))
  }, [membros, query, filtro, ordem])

  const temFiltrosAtivos = Boolean(query.trim()) || filtro !== 'todas' || ordem !== 'nome'
  const limparTudo = () => {
    setQuery('')
    setFiltro('todas')
    setOrdem('nome')
  }

  const metaZoom = cartaZoom ? estiloCarta(cartaZoom.card_style || 'padrao') : null

  return (
    <PageShell className="cartas-page">
      <PageHeader
        title="Cartas"
        eyebrow="Catálogo"
        badge={`${membros.length} cartas`}
        subtitle="Todas as cartas de perfil dos membros. Pesquisa, filtra por estilo e abre uma para ver em grande."
      >
        <Link to="/cosmeticos" className="ui-btn ui-btn-ghost">
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          Mercado de cartas
        </Link>
      </PageHeader>

      <section className="cartas-resumo" aria-label="Resumo do catálogo">
        <div className="cartas-resumo-item">
          <span className="cartas-resumo-ico" aria-hidden="true">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <span>
            <strong>{membros.length}</strong>
            <small>cartas no catálogo</small>
          </span>
        </div>
        <div className="cartas-resumo-item">
          <span className="cartas-resumo-ico" aria-hidden="true">
            <Sparkles className="h-4 w-4" />
          </span>
          <span>
            <strong>{estilosUnicos}</strong>
            <small>estilos em uso</small>
          </span>
        </div>
        <div className="cartas-resumo-item">
          <span className="cartas-resumo-ico" aria-hidden="true">
            <UserRound className="h-4 w-4" />
          </span>
          <span>
            <strong>{online}</strong>
            <small>membros online</small>
          </span>
        </div>
      </section>

      <section className="cartas-ferramentas" aria-label="Pesquisa e filtros do catálogo">
        <div className="cartas-linha">
          <div className="st-field cartas-busca">
            <label className="st-label" htmlFor="cartas-busca">
              <span>Procurar membro</span>
            </label>
            <div className="cartas-busca-caixa">
              <Search className="cartas-busca-ico h-4 w-4" aria-hidden="true" />
              <input
                id="cartas-busca"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex.: xalana ou Arte"
                maxLength={40}
                autoComplete="off"
                aria-describedby="cartas-busca-ajuda"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar pesquisa"
                  className="cartas-busca-limpar"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <p id="cartas-busca-ajuda" className="st-help">
              Procura pelo nome do membro ou pelo estilo da carta.
            </p>
          </div>

          <div className="st-field cartas-ordem">
            <label className="st-label" htmlFor="cartas-ordem">
              <span>Ordenar por</span>
            </label>
            <select
              id="cartas-ordem"
              value={ordem}
              onChange={(e) => setOrdem(e.target.value)}
              aria-describedby="cartas-ordem-ajuda"
            >
              {ORDENS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
            <p id="cartas-ordem-ajuda" className="st-help">
              A ordem aplica-se aos resultados filtrados.
            </p>
          </div>
        </div>

        <div className="cartas-filtros" role="group" aria-label="Filtrar por tipo de carta">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="cartas-filtro"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
            >
              {f.nome}
              <span aria-hidden="true">{contagens[f.id] || 0}</span>
            </button>
          ))}
          {temFiltrosAtivos && (
            <button type="button" className="cartas-limpar" onClick={limparTudo}>
              Limpar filtros
            </button>
          )}
        </div>

        <p className="cartas-resultado" role="status" aria-live="polite">
          {aCarregar
            ? 'A carregar cartas…'
            : `${filtrados.length} ${filtrados.length === 1 ? 'carta encontrada' : 'cartas encontradas'}${
                filtro !== 'todas' ? ` em ${FILTROS.find((f) => f.id === filtro)?.nome}` : ''
              }.`}
        </p>
      </section>

      {erro ? (
        <div className="st-empty" role="alert">
          <h2>Não foi possível abrir o catálogo</h2>
          <p>{erro}</p>
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => window.location.reload()}>
            Tentar novamente
          </button>
        </div>
      ) : aCarregar ? (
        <SkeletonPagina linhas={6} />
      ) : filtrados.length === 0 ? (
        <div className="st-empty">
          <h2>Nenhuma carta encontrada</h2>
          <p>
            {query.trim()
              ? `Não há resultados para “${query.trim()}” com estes filtros.`
              : 'Ainda não há cartas nesta categoria.'}
          </p>
          {temFiltrosAtivos && (
            <button type="button" className="ui-btn ui-btn-primary" onClick={limparTudo}>
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <CartasGaleria membros={filtrados} onVer={setCartaZoom} />
      )}

      <Modal
        open={Boolean(cartaZoom)}
        onClose={() => setCartaZoom(null)}
        labelledBy="carta-modal-titulo"
        className="carta-modal-box"
      >
        {cartaZoom && metaZoom && (
          <div className="carta-modal-conteudo">
            <div className="carta-modal-arte">
              <ProfileCard
                perfil={cartaZoom}
                variant={cartaZoom.card_style || 'padrao'}
                jogos={jogosDe(cartaZoom)}
                className="w-full"
              />
            </div>
            <div className="carta-modal-info">
              <p className="carta-modal-eyebrow">Carta de membro</p>
              <h2 id="carta-modal-titulo">{cartaZoom.username}</h2>
              <p className="carta-modal-sub">
                Membro Locaus #{cartaZoom.display_id ?? cartaZoom.id ?? '—'} ·{' '}
                {cartaZoom.online ? 'Online agora' : 'Offline'}
              </p>

              <dl className="carta-modal-dados">
                <div>
                  <dt>Estilo</dt>
                  <dd>
                    <span
                      className="carta-modal-cor"
                      style={{ background: metaZoom.cor }}
                      aria-hidden="true"
                    />
                    {metaZoom.nome}
                  </dd>
                </div>
                <div>
                  <dt>Categoria</dt>
                  <dd>
                    {FILTROS.find((f) => f.id === metaZoom.categoria)?.nome || 'Especial'}
                  </dd>
                </div>
                <div>
                  <dt>Jogos no perfil</dt>
                  <dd>{jogosDe(cartaZoom).length || '—'}</dd>
                </div>
              </dl>

              <div className="carta-modal-acoes">
                <Link
                  to={`/perfil/${encodeURIComponent(cartaZoom.username)}`}
                  className="ui-btn ui-btn-primary"
                  onClick={() => setCartaZoom(null)}
                >
                  Ver perfil
                </Link>
                <button
                  type="button"
                  className="ui-btn ui-btn-ghost"
                  onClick={() => setCartaZoom(null)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </PageShell>
  )
}
