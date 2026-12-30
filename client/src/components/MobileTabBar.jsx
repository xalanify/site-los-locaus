import { Link, useLocation } from 'react-router-dom'
import { motion } from '../lib/motion-lite'
import { Home, Gamepad2, MessageCircle, ShoppingBag, Swords } from 'lucide-react'

/* ============================================================
   Tab bar inferior — 5 atalhos, pill ativa com mola.
   ============================================================ */

const TABS = [
  {
    to: '/',
    label: 'Início',
    Icon: Home,
    match: ['/', '/clips', '/membros', '/cartas', '/perfil'],
  },
  {
    to: '/jogos',
    label: 'Jogos',
    Icon: Gamepad2,
    match: ['/jogos', '/enigmas', '/gta6', '/distincoes', '/noticias'],
  },
  {
    to: '/chat',
    label: 'Chat',
    Icon: MessageCircle,
    match: ['/chat'],
  },
  {
    to: '/cosmeticos',
    label: 'Mercado',
    Icon: ShoppingBag,
    match: ['/cosmeticos'],
  },
  {
    to: '/previsoes',
    label: 'Previsões',
    Icon: Swords,
    match: ['/previsoes'],
  },
]

export default function MobileTabBar() {
  const { pathname } = useLocation()

  return (
    <nav className="m-tabbar" aria-label="Navegação principal">
      {TABS.map(({ to, label, Icon, match }) => {
        const ativo = match.some((p) =>
          p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`),
        )
        return (
          <Link
            key={to}
            to={to}
            className={`m-tab ${ativo ? 'is-active' : ''}`}
            aria-current={ativo ? 'page' : undefined}
          >
            {ativo && (
              <motion.span
                layoutId="m-tab-pill"
                className="m-tab-pill"
                transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.6 }}
              />
            )}
            <span className="m-tab-ico">
              <Icon className="h-[21px] w-[21px]" />
            </span>
            <span className="m-tab-txt">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
