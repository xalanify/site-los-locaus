import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, CreditCard, Lock, Sparkles } from 'lucide-react'
import ProfileCard, { estiloCarta } from './ProfileCard'
import MoedaLocaus from './MoedaLocaus'
import Modal from './ui/Modal'

/* ============================================================
   ÁLBUM DE CARTAS — visível no perfil de qualquer membro.
   ------------------------------------------------------------
   Progresso do colecionador, cartas desbloqueadas com nome e
   estilo, slots por descobrir e pré-visualização acessível.
   ============================================================ */

export default function AlbumCartas({ username, inventario = 0 }) {
  const [dados, setDados] = useState(null)
  const [zoom, setZoom] = useState(null)

  useEffect(() => {
    if (!username) return undefined
    let vivo = true
    fetch(`/api/users/${encodeURIComponent(username)}/album`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => vivo && d && setDados(d))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [username])

  const ordenadas = useMemo(() => {
    const cartas = Array.isArray(dados?.cartas) ? dados.cartas : []
    return cartas.slice().sort((a, b) => {
      const eq = Number(b.valor === dados?.equipada) - Number(a.valor === dados?.equipada)
      return eq || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt')
    })
  }, [dados])

  if (!dados) {
    return (
      <section
        className="pf-section pf-album pf-album--vazio"
        aria-busy="true"
        aria-label="A carregar álbum de cartas"
      >
        <div className="pf-album-esqueleto" />
        <div className="pf-album-esqueleto pf-album-esqueleto--curto" />
      </section>
    )
  }

  const total = Number(dados.total) || 0
  const n = ordenadas.length
  const pct = total ? Math.round((n / total) * 100) : 0
  const restantes = Math.max(0, total - n)
  const slots = Math.min(restantes, 6)
  const equipadaMeta = dados.equipada ? estiloCarta(dados.equipada) : null
  const zoomMeta = zoom ? estiloCarta(zoom.valor) : null

  return (
    <section className="pf-section pf-album overflow-hidden" aria-labelledby="pf-album-titulo">
      <div className="pf-album-head">
        <div className="pf-album-titulo-bloco">
          <p className="pf-album-eyebrow">Coleção</p>
          <h2 id="pf-album-titulo">Álbum de cartas</h2>
          <p className="pf-album-sub">
            {n === 0
              ? 'Ainda sem cartas desbloqueadas.'
              : `${n} de ${total} cartas desbloqueadas${equipadaMeta ? ` · em exibição: ${equipadaMeta.nome}` : ''}`}
          </p>
        </div>
        <div
          className="pf-album-progresso"
          aria-label={`${pct}% do álbum completo`}
        >
          <div className="pf-album-pct">
            <strong>{pct}%</strong>
            <span>completo</span>
          </div>
          <div
            className="pf-album-barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Progresso do álbum de cartas"
          >
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="pf-album-resumo">
        <span className="pf-album-chip">
          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
          {n} {n === 1 ? 'carta' : 'cartas'}
        </span>
        <span className="pf-album-chip">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {restantes} por descobrir
        </span>
        <span
          className="pf-album-chip pf-album-chip--valor"
          title="Valor atual das cartas e cores de nome que tens"
        >
          <MoedaLocaus size={12} />
          Valor de inventário: {Number(inventario || 0).toLocaleString('pt-PT')}
        </span>
      </div>

      {n === 0 && restantes === 0 ? (
        <p className="pf-album-nota">Ainda não existem cartas no catálogo.</p>
      ) : (
        <ul className="pf-album-grade" aria-label="Cartas do álbum">
          {ordenadas.map((c) => {
            const meta = estiloCarta(c.valor)
            const equipada = c.valor === dados.equipada
            return (
              <li key={c.valor} style={{ '--carta-cor': meta.cor }}>
                <button
                  type="button"
                  onClick={() => setZoom(c)}
                  className="pf-album-carta"
                  aria-label={`Ampliar a carta ${c.nome}${equipada ? ' (equipada)' : ''}`}
                >
                  <span className="pf-album-carta-arte" aria-hidden="true">
                    <span className="pf-album-carta-escala">
                      <ProfileCard
                        perfil={{ username, card_style: c.valor }}
                        variant={c.valor}
                        jogos={[]}
                        interativo={false}
                        className="w-[380px]"
                      />
                    </span>
                    {equipada && <span className="pf-album-equipada">Equipada</span>}
                  </span>
                  <span className="pf-album-carta-meta">
                    <strong>{c.nome}</strong>
                    <small>{meta.nome}</small>
                  </span>
                </button>
              </li>
            )
          })}

          {Array.from({ length: slots }).map((_, i) => (
            <li key={`lock-${i}`} className="pf-album-slot" aria-hidden="true">
              <span className="pf-album-slot-arte">
                <Lock className="h-4 w-4" />
              </span>
              <span className="pf-album-slot-txt">Por descobrir</span>
            </li>
          ))}

          {restantes > slots && (
            <li className="pf-album-slot pf-album-slot--mais">
              <span className="pf-album-slot-arte">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="pf-album-slot-txt">
                +{restantes - slots} por descobrir
              </span>
            </li>
          )}
        </ul>
      )}

      {restantes === 0 && total > 0 && (
        <p className="pf-album-completo">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Álbum completo — todas as cartas desbloqueadas.
        </p>
      )}

      <Modal
        open={Boolean(zoom)}
        onClose={() => setZoom(null)}
        labelledBy="pf-album-modal-titulo"
        className="carta-modal-box carta-modal-box--album"
      >
        {zoom && zoomMeta && (
          <div className="carta-modal-conteudo carta-modal-conteudo--album">
            <div className="carta-modal-arte">
              <ProfileCard
                perfil={{ username, card_style: zoom.valor }}
                variant={zoom.valor}
                jogos={[]}
                interativo={false}
                className="w-full"
              />
            </div>
            <div className="carta-modal-info">
              <p className="carta-modal-eyebrow">Álbum de {username}</p>
              <h2 id="pf-album-modal-titulo">{zoom.nome}</h2>
              <p className="carta-modal-sub">
                {zoom.valor === dados.equipada
                  ? 'Esta é a carta equipada no perfil.'
                  : 'Carta desbloqueada neste álbum.'}
              </p>
              <dl className="carta-modal-dados">
                <div>
                  <dt>Estilo</dt>
                  <dd>
                    <span
                      className="carta-modal-cor"
                      style={{ background: zoomMeta.cor }}
                      aria-hidden="true"
                    />
                    {zoomMeta.nome}
                  </dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>{zoom.valor === dados.equipada ? 'Equipada' : 'Desbloqueada'}</dd>
                </div>
              </dl>
              <div className="carta-modal-acoes">
                <button
                  type="button"
                  className="ui-btn ui-btn-primary"
                  onClick={() => setZoom(null)}
                >
                  Voltar ao álbum
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}
