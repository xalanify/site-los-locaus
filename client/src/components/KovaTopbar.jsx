import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from '../lib/motion-lite'
import Sino from './Sino'
import SaldoMoedas from './SaldoMoedas'
import AvatarImg from './AvatarImg'
import { MODES, linksDoModo, linkAtivo, modeDe } from '../data/navegacao'

/* ============================================================
   Barra (PC) — 4 modos. Cada modo abre uma lista em hover.
   Sem segunda navbar, sem Mapa, sem pesquisa.
   ============================================================ */

export default function KovaTopbar({ user, isAdmin = false, onMenu }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const mode = modeDe(pathname)
  const [aberto, setAberto] = useState(null)
  const [rolado, setRolado] = useState(false)
  const fecharRef = useRef(0)

  useEffect(() => {
    setAberto(null)
  }, [pathname])

  useEffect(() => () => window.clearTimeout(fecharRef.current), [])

  /* Escape fecha o menu suspenso e devolve o foco ao botão do modo. */
  useEffect(() => {
    if (!aberto) return undefined
    const aoTeclar = (e) => {
      if (e.key === 'Escape') {
        setAberto(null)
        document.querySelector(`.mode-link[data-mode="${aberto}"]`)?.focus()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberto])

  /* Ao rolar, ganha um véu suave para o texto continuar legível.
     No topo fica 100% transparente, como na referência. */
  useEffect(() => {
    const aoRolar = () => setRolado(window.scrollY > 24)
    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [])

  const abrir = (id) => {
    window.clearTimeout(fecharRef.current)
    setAberto(id)
  }
  const fechar = () => {
    window.clearTimeout(fecharRef.current)
    fecharRef.current = window.setTimeout(() => setAberto(null), 120)
  }

  return (
    <header className={`lv-bar hidden lg:block ${rolado ? 'is-scrolled' : ''}`}>
      <div className="lv-bar-top">
        <Link to="/" className="lv-brand" aria-label="Locaus — início">
          <img className="brand-mark" src="/logo-mark.png?v=1" alt="" width="36" height="36" />
          locaus<span>.</span>
        </Link>

        <nav className="mode-nav" aria-label="Navegação principal">
          {MODES.map((m) => (
            <div
              key={m.id}
              className="mode-item"
              style={{ '--mode-accent': m.accent }}
              onMouseEnter={() => abrir(m.id)}
              onMouseLeave={fechar}
              onFocus={() => abrir(m.id)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) fechar()
              }}
            >
              <button
                type="button"
                data-active={m.id === mode.id ? 'true' : 'false'}
                data-mode={m.id}
                className="mode-link"
                aria-haspopup="true"
                aria-expanded={aberto === m.id}
                onClick={() => setAberto((v) => (v === m.id ? null : m.id))}
              >
                <m.Icon className="mode-ico" />
                <span>{m.nome}</span>
              </button>

              <AnimatePresence>
                {aberto === m.id && (
                  <motion.div
                    key={m.id}
                    className="mode-menu mode-menu--balloon"
                    role="menu"
                    aria-label={m.nome}
                    initial={{ opacity: 0, scale: 0.84, y: -12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -10 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 30, mass: 0.62 }}
                    style={{ transformOrigin: 'top center' }}
                  >
                    {linksDoModo(m, isAdmin).map((l, idx) => (
                      <motion.div
                        key={l.path}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 + idx * 0.035, duration: 0.22 }}
                      >
                        <Link
                          to={l.path}
                          role="menuitem"
                          className="mode-menu-item"
                          aria-current={linkAtivo(pathname, l.path) ? 'page' : undefined}
                          data-active={linkAtivo(pathname, l.path) ? 'true' : 'false'}
                          onClick={() => setAberto(null)}
                        >
                          <l.Icon className="mode-menu-ico" />
                          <span>{l.nome}</span>
                        </Link>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>

        <div className="lv-actions">
          <SaldoMoedas user={user} compacto />
          <Sino user={user} />
          <button
            type="button"
            className="lv-user"
            title={user ? `Conta: ${user.username}` : 'Conta'}
            onClick={() =>
              navigate(user?.username ? `/perfil/${encodeURIComponent(user.username)}` : '/perfil')
            }
          >
            <AvatarImg src={user?.avatar_url} name={user?.username || 'AJ'} className="h-7 w-7" />
          </button>
        </div>
      </div>
    </header>
  )
}
