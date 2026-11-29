import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { MODES, linksDoModo, modeDe } from '../data/navegacao'

/* ============================================================
   MENU — lista completa de páginas, agrupada por modo.
   Sem pesquisa, sem segunda navbar. Abre pelo botão Menu.
   ============================================================ */

export default function Mapa({ open, onClose, user, isAdmin = false, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const atual = modeDe(location.pathname)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.classList.add('menu-aberto')
    return () => {
      document.body.style.overflow = anterior
      document.body.classList.remove('menu-aberto')
    }
  }, [open])

  /* entrada em JS (funciona mesmo com animações CSS desligadas) */
  useEffect(() => {
    if (!open) return
    const el = rootRef.current
    if (!el) return
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' })
    const shell = el.querySelector('.mapa-shell')
    shell?.animate(
      [
        { opacity: 0, transform: 'translateY(22px) scale(.985)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' },
    )
    el.querySelectorAll('.mapa-col').forEach((c, i) => {
      c.animate(
        [
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 520,
          delay: 70 + i * 55,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'both',
        },
      )
    })
  }, [open])

  if (!open) return null

  const modos = MODES.map((m) => ({ ...m, links: linksDoModo(m, isAdmin) })).filter(
    (m) => m.links.length > 0,
  )

  const perfilPath = user?.username ? `/perfil/${encodeURIComponent(user.username)}` : '/perfil'

  return (
    <div ref={rootRef} className="mapa" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="mapa-shell">
        <header className="mapa-top">
          <Link to="/" className="lv-brand" onClick={onClose}>
            locaus<span>.</span>
          </Link>
          <span className="mapa-title">Menu</span>
          <button type="button" onClick={onClose} className="mapa-close" aria-label="Fechar menu">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="mapa-grid">
          {modos.map((m) => (
            <section
              key={m.id}
              className={`mapa-col ${m.id === atual.id ? 'is-current' : ''}`}
              style={{ '--mode-accent': m.accent }}
            >
              <div className="mapa-col-head">
                <h2 className="flex items-center gap-2">
                  <m.Icon className="mapa-ico" /> {m.nome}
                </h2>
              </div>
              <ul>
                {m.links.map((l) => (
                  <li key={l.path}>
                    <Link
                      to={l.path}
                      onClick={onClose}
                      data-active={
                        l.path === '/'
                          ? location.pathname === '/'
                          : location.pathname.startsWith(l.path)
                      }
                    >
                      <l.Icon className="mapa-ico" />
                      <span className="mapa-link-txt">
                        <strong>{l.nome}</strong>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="mapa-foot">
          <div className="mapa-conta">
            <button
              type="button"
              onClick={() => {
                onClose()
                navigate(perfilPath)
              }}
            >
              {user?.username || 'Conta'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                onLogout?.()
              }}
            >
              Sair
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
