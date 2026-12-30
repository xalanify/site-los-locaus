import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, LayoutGrid } from 'lucide-react'
import AvatarImg from './AvatarImg'
import Sino from './Sino'
import { eDispositivoMovel, pwaInstalado } from '../lib/pwa'

/* ============================================================
   Barra superior mobile — avatar, marca centrada e ações.
   Inspirada na referência: perfil à esquerda, marca ao centro,
   pill de ações à direita.
   ============================================================ */
export default function MobileAppBar({ user, onMenu, menuAberto = false }) {
  const navigate = useNavigate()
  const [instalado, setInstalado] = useState(() => pwaInstalado())
  const [podeInstalar, setPodeInstalar] = useState(
    () =>
      eDispositivoMovel() &&
      !pwaInstalado() &&
      typeof window !== 'undefined' &&
      Boolean(window.__ajInstallPrompt),
  )

  useEffect(() => {
    const ler = () =>
      setPodeInstalar(
        eDispositivoMovel() && Boolean(window.__ajInstallPrompt) && !pwaInstalado(),
      )
    const instalou = () => {
      setPodeInstalar(false)
      setInstalado(true)
    }
    const atualizarModo = () => {
      const agora = pwaInstalado()
      setInstalado(agora)
      if (agora) setPodeInstalar(false)
    }
    const mq = window.matchMedia ? window.matchMedia('(display-mode: standalone)') : null

    window.addEventListener('locaus:install-disponivel', ler)
    window.addEventListener('appinstalled', instalou)
    if (mq && mq.addEventListener) mq.addEventListener('change', atualizarModo)

    return () => {
      window.removeEventListener('locaus:install-disponivel', ler)
      window.removeEventListener('appinstalled', instalou)
      if (mq && mq.removeEventListener) mq.removeEventListener('change', atualizarModo)
    }
  }, [])

  const instalar = async () => {
    const prompt = window.__ajInstallPrompt
    if (!prompt) return
    try {
      await prompt.prompt()
      await prompt.userChoice
    } catch {
      /* o browser decide */
    }
    window.__ajInstallPrompt = null
    setPodeInstalar(false)
  }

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
        <img className="brand-mark brand-mark--sm" src="/logo-mark.png?v=1" alt="" width="30" height="30" />
        locaus<span>.</span>
      </Link>

      <div className="m-appbar-pill">
        {podeInstalar && !instalado && (
          <button
            type="button"
            className="m-icbtn"
            onClick={instalar}
            aria-label="Instalar a app Locaus"
            title="Instalar app"
          >
            <Download className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          className="m-icbtn"
          onClick={onMenu}
          aria-label="Abrir menu"
          aria-haspopup="dialog"
          aria-expanded={menuAberto}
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
