import { Maximize2 } from 'lucide-react'
import ProfileCard, { estiloCarta } from './ProfileCard'

/* ============================================================
   Galeria das cartas dos membros.
   - Telemóvel: miniaturas em grelha (2/3 colunas), com nome e estilo.
   - PC: cartas completas com moldura e metadados.
   ============================================================ */

const jogosDe = (m) =>
  [
    ...new Set([...(m.game_accounts || []), ...Object.keys(m.game_ranks || {})]),
  ].filter((g) => g !== 'csgo')

function Miniatura({ m, onVer }) {
  const variant = m.card_style || 'padrao'
  const meta = estiloCarta(variant)
  return (
    <li className="carta-thumb-item" style={{ '--carta-cor': meta.cor }}>
      <button
        type="button"
        className="carta-thumb"
        onClick={() => onVer?.(m)}
        aria-label={`Ampliar a carta de ${m.username} — estilo ${meta.nome}`}
      >
        <span className="carta-thumb-arte">
          <span className="carta-thumb-escala" aria-hidden="true">
            <ProfileCard
              perfil={m}
              variant={variant}
              jogos={jogosDe(m)}
              interativo={false}
              className="w-[380px]"
            />
          </span>
          {m.online && <span className="carta-thumb-online">Online</span>}
        </span>
        <span className="carta-thumb-meta">
          <span className="carta-thumb-nome">{m.username}</span>
          <span className="carta-thumb-estilo">{meta.nome}</span>
        </span>
      </button>
    </li>
  )
}

export default function CartasGaleria({ membros = [], onVer }) {
  return (
    <>
      {/* telemóvel / tablet pequeno */}
      <ul className="cartas-grade cartas-grade--mobile" aria-label="Cartas dos membros">
        {membros.map((m) => (
          <Miniatura key={m.id} m={m} onVer={onVer} />
        ))}
      </ul>

      {/* PC */}
      <ul className="cartas-grade cartas-grade--desktop" aria-label="Cartas dos membros">
        {membros.map((m) => {
          const variant = m.card_style || 'padrao'
          const meta = estiloCarta(variant)
          return (
            <li
              key={m.id}
              className="carta-catalogo-item"
              style={{ '--carta-cor': meta.cor }}
            >
              <article className="carta-catalogo">
                <button
                  type="button"
                  className="carta-catalogo-btn"
                  onClick={() => onVer?.(m)}
                  aria-label={`Ampliar a carta de ${m.username} — estilo ${meta.nome}`}
                >
                  <ProfileCard
                    perfil={m}
                    variant={variant}
                    jogos={jogosDe(m)}
                    interativo={false}
                    className="w-full"
                  />
                </button>
                <div className="carta-catalogo-meta">
                  <div className="carta-catalogo-ident">
                    <strong>{m.username}</strong>
                    <span>{meta.nome}</span>
                  </div>
                  <span className="carta-catalogo-ver" aria-hidden="true">
                    <Maximize2 className="h-3.5 w-3.5" />
                    Ampliar
                  </span>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </>
  )
}
