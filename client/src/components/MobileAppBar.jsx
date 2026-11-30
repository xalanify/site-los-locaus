import { Link, useNavigate } from 'react-router-dom'
import { LayoutGrid } from 'lucide-react'
import AvatarImg from './AvatarImg'
import Sino from './Sino'

/* ============================================================
   Barra superior mobile — avatar, marca centrada e ações.
   Inspirada na referência: perfil à esquerda, marca ao centro,
   pill de ações à direita.
   ============================================================ */
export default function MobileAppBar({ user, onMenu }) {
  const navigate = useNavigate()
  const irPerfil = () =>
    navigate(user?.username ? `/perfil/${encodeURIComponent(user.username)}` : '/perfil')

  return (
    <header className="m-appbar">
      <button type="button" className="m-avatar" onClick={irPerfil} aria-label="Abrir perfil">
        <AvatarImg
          src={user?.avatar_url}
          name={user?.username || 'L'}
          className="h-10 w-10"
        />
      </button>

      <Link to="/" className="m-brand" aria-label="Locaus — início">
        locaus<span>.</span>
      </Link>

      <div className="m-appbar-pill">
        <button
          type="button"
          className="m-icbtn"
          onClick={onMenu}
          aria-label="Abrir menu"
          title="Menu"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
        <span className="m-appbar-sep" aria-hidden="true" />
        <span className="m-sino">
          <Sino user={user} />
        </span>
      </div>
    </header>
  )
}
