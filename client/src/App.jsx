import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import MobileAppBar from './components/MobileAppBar'
import MobileTabBar from './components/MobileTabBar'
import MobileHome from './components/MobileHome'
import RightColumn from './components/RightColumn'
import Mapa from './components/Mapa'
import BetaBadge from './components/BetaBadge'
import MercadoHome from './components/MercadoHome'
import TorneiosHome from './components/TorneiosHome'
import VideosModal from './components/VideosModal'
import AvisosIniciais from './components/AvisosIniciais'
import BonusNatalModal from './components/BonusNatalModal'
import Bonus100Modal from './components/Bonus100Modal'
import NatalSnow from './components/NatalSnow'
import NatalBoasFestas from './components/NatalBoasFestas'
import { SkeletonPagina } from './components/Skeleton'
import Gta6Banner from './components/Gta6Banner'
import RadioLocaus from './components/RadioLocaus'
import DesafioSabino from './components/DesafioSabino'
import AvisoVitoriaEnigma from './components/AvisoVitoriaEnigma'
import DiarioModal from './components/DiarioModal'
import BonusBugModal from './components/BonusBugModal'
import AdminPanel from './components/AdminPanel'
import AuthModal from './components/AuthModal'
import AuthScreen from './components/AuthScreen'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import BootScreen from './components/BootScreen'
import ErrorBoundary from './components/ErrorBoundary'
import KovaTopbar from './components/KovaTopbar'
import FundoVivo from './components/FundoVivo'
import { modeDe } from './data/navegacao'
import { Toasts, Dialogos } from './components/Feedback'
import {
  authHeaders,
  clearUserSession,
  guardarUltimoUser,
  limparLogoutExplicito,
  logoutExplicito,
  marcarLogoutExplicito,
  setUserSession,
} from './lib/auth'
import { restaurarSessaoPorPush } from './lib/pwa'
import { fechar as fecharSSE } from './lib/sse'
import { enviarSpecs } from './lib/specs'

// Páginas pesadas entram em separado (lazy) — a home abre mais rápido
const GamesPage = lazy(() => import('./pages/GamesPage'))
const EnigmasPage = lazy(() => import('./pages/EnigmasPage'))
const Enigma2Page = lazy(() => import('./pages/Enigma2Page'))
const Gta6Page = lazy(() => import('./pages/Gta6Page'))
const FerramentasPage = lazy(() => import('./pages/FerramentasPage'))
const UpdatesPage = lazy(() => import('./pages/UpdatesPage'))
const ClipsPage = lazy(() => import('./pages/ClipsPage'))
const PublicProfilePage = lazy(() => import('./pages/PublicProfilePage'))
const MembrosPage = lazy(() => import('./pages/MembrosPage'))
const CartasPage = lazy(() => import('./pages/CartasPage'))
const InfoAoVivoPage = lazy(() => import('./pages/InfoAoVivoPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const PrevisoesPage = lazy(() => import('./pages/PrevisoesPage'))
const RecuperarPage = lazy(() => import('./pages/RecuperarPage'))
const AprovarPage = lazy(() => import('./pages/AprovarPage'))
const CosmeticosPage = lazy(() => import('./pages/CosmeticosPage'))
const BuildLabPage = lazy(() => import('./pages/BuildLabPage'))
const NoticiasBugPage = lazy(() => import('./pages/NoticiasBugPage'))

/* Recupera uma identidade mínima a partir do token guardado, para o
   site continuar a funcionar mesmo se o servidor estiver a reiniciar. */
function utilizadorDoToken() {
  try {
    const token = localStorage.getItem('userToken')
    if (!token) return null
    const parte = String(token.split('.')[1] || '')
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    const pad = '='.repeat((4 - (parte.length % 4)) % 4)
    const dados = JSON.parse(atob(parte + pad))
    if (!dados || !dados.uid) return null
    if (dados.exp && dados.exp * 1000 < Date.now()) return null
    return {
      id: Number(dados.uid),
      uid: Number(dados.uid),
      username: dados.username || 'Membro',
      is_admin: Boolean(dados.admin),
      display_id: null,
    }
  } catch {
    return null
  }
}

/* /perfil/:username — perfil público. O próprio user também vê o
   perfil público; para editar vai a /perfil/editar. */
function RotaPerfil({
  user,
  onRequestAuth,
  onProfile,
  onUserUpdate,
  isAdmin,
  onPanelClick,
  onLogout,
}) {
  return (
    <PublicProfilePage
      user={user}
      onRequestAuth={onRequestAuth}
      onProfile={onProfile}
      onUserUpdate={onUserUpdate}
      isAdmin={isAdmin}
      onPanelClick={onPanelClick}
      onLogout={onLogout}
    />
  )
}

function App() {
  const [entered, setEntered] = useState(() => {
    try {
      if (sessionStorage.getItem('locaus:skip-boot') === '1') {
        sessionStorage.removeItem('locaus:skip-boot')
        return true
      }
    } catch {
      /* sem sessionStorage */
    }
    return false
  })
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [showVideos, setShowVideos] = useState(false) // janela flutuante dos vídeos
  const [user, setUser] = useState(() => {
    // Recupera logo o utilizador guardado. A validação com o servidor
    // acontece em segundo plano, para uma atualização/restart não pedir
    // login outra vez.
    try {
      const raw = localStorage.getItem('user')
      return raw ? JSON.parse(raw) : utilizadorDoToken()
    } catch {
      return utilizadorDoToken()
    }
  })

  const [showAuth, setShowAuth] = useState(false)
  // Layout mobile novo (até 1023px) — evita montar as duas versões.
  const [isMobile, setIsMobile] = useState(() => {
    try {
      return window.matchMedia('(max-width: 1023px)').matches
    } catch {
      return false
    }
  })
  useEffect(() => {
    let mq
    try {
      mq = window.matchMedia('(max-width: 1023px)')
    } catch {
      return undefined
    }
    const aoMudar = () => setIsMobile(mq.matches)
    aoMudar()
    if (mq.addEventListener) mq.addEventListener('change', aoMudar)
    else mq.addListener(aoMudar)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', aoMudar)
      else mq.removeListener(aoMudar)
    }
  }, [])
  // Se já há token + utilizador guardados, entra logo com a sessão local
  // e valida no servidor em segundo plano.
  const [sessionChecked, setSessionChecked] = useState(() => {
    // Sem token: tenta primeiro o cookie de dispositivo (login
    // automático) e depois a subscrição push. Só depois mostra login.
    // Se o utilizador clicou em Sair, não tenta automaticamente.
    if (!localStorage.getItem('userToken')) {
      return logoutExplicito()
    }
    try {
      if (JSON.parse(localStorage.getItem('user') || 'null')) return true
    } catch {
      /* segue */
    }
    return Boolean(utilizadorDoToken())
  })
  // Site normal e aberto a todos — sem página "em breve" nem código.
  const unlocked = true
  const location = useLocation()
  const navigate = useNavigate()

  // O corpo sabe em que modo está (cor de acento por secção).
  useEffect(() => {
    document.body.dataset.mode = modeDe(location.pathname).id
  }, [location.pathname])

  // O menu fecha com Esc.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuAberto(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    setMenuAberto(false)
  }, [location.pathname])

  // Analytics simples: uma visita por página (sem cookies e sem nomes)
  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/users/track', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: location.pathname, referrer: document.referrer || '' }),
      }).catch(() => {})
    }, 700)
    return () => clearTimeout(t)
  }, [location.pathname])

  // Sessão de utilizador guardada — obrigatória para entrar no site.
  // Importante: um erro do servidor/reinício NUNCA apaga a sessão.
  // Só apagamos quando o próprio servidor diz que o token é inválido
  // (401/403). Assim, uma atualização/deploy não obriga a novo login.
  useEffect(() => {
    if (!unlocked) return undefined
    const token = localStorage.getItem('userToken')
    if (!token) {
      if (logoutExplicito()) {
        setSessionChecked(true)
        return undefined
      }
      let vivo = true
      const tentarSessao = async () => {
        // 1) Cookie de dispositivo (login automático no mesmo browser/PC).
        try {
          const ctrl = new AbortController()
          const timer = setTimeout(() => ctrl.abort(), 3000)
          try {
            const r = await fetch('/api/users/device-login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: ctrl.signal,
            })
            if (r.ok) {
              const d = await r.json().catch(() => null)
              if (d?.token && d?.user) return d
            }
          } finally {
            clearTimeout(timer)
          }
        } catch {
          /* sem cookie/offline */
        }

        // 2) Subscrição push do dispositivo (telemóvel/PWA).
        try {
          const d = await restaurarSessaoPorPush()
          if (d?.token && d?.user) return d
        } catch {
          /* sem push */
        }
        return null
      }

      tentarSessao()
        .then((d) => {
          if (!vivo || !d?.token || !d?.user) return
          setUserSession(d.token, d.user)
          setUser(d.user)
        })
        .catch(() => {})
        .finally(() => {
          if (vivo) setSessionChecked(true)
        })
      return () => {
        vivo = false
      }
    }

    let vivo = true
    const doToken = utilizadorDoToken()
    if (doToken) guardarUltimoUser(doToken)
    const lerGuardado = () => {
      try {
        const raw = localStorage.getItem('user')
        return raw ? JSON.parse(raw) : utilizadorDoToken()
      } catch {
        return utilizadorDoToken()
      }
    }

    const ctrl = new AbortController()
    const timeout = setTimeout(() => ctrl.abort(), 9000)

    fetch('/api/users/me', { headers: authHeaders(), signal: ctrl.signal })
      .then(async (res) => {
        if (res.ok) return res.json()
        if (res.status === 401 || res.status === 403) {
          const anterior = utilizadorDoToken()
          if (anterior) guardarUltimoUser(anterior)
          clearUserSession()
          return { __logout: true }
        }
        // Servidor em baixo/reinício/deploy: mantém a sessão local.
        return { __guardado: lerGuardado() }
      })
      .then((data) => {
        if (!vivo) return
        if (data && data.__logout) {
          setUser(null)
          return
        }
        if (data && data.__guardado) {
          if (data.__guardado) setUser(data.__guardado)
          return
        }
        if (data) {
          setUser(data)
          guardarUltimoUser(data)
          try {
            localStorage.setItem('user', JSON.stringify(data))
          } catch {
            /* sem armazenamento */
          }
        } else {
          const guardado = lerGuardado()
          if (guardado) setUser(guardado)
        }
      })
      .catch(() => {
        // Rede em baixo (ex.: deploy): usa o utilizador guardado.
        if (!vivo) return
        const guardado = lerGuardado()
        if (guardado) setUser(guardado)
      })
      .finally(() => {
        clearTimeout(timeout)
        if (vivo) setSessionChecked(true)
      })

    return () => {
      vivo = false
      clearTimeout(timeout)
      try {
        ctrl.abort()
      } catch {
        /* nada */
      }
    }
  }, [unlocked])

  // Presença — sinal online/ausente na lista de membros
  useEffect(() => {
    if (!unlocked || !sessionChecked || !user) return
    // plataforma: telemóvel vs PC (o site mostra "No PC" / "No Telemóvel")
    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && /Mac|Linux/i.test(navigator.userAgent) && window.innerWidth < 1024)
    const AUSENTE_MS = 5 * 60 * 1000
    let ultimoClique = Date.now()
    const ping = () => {
      const away = Date.now() - ultimoClique >= AUSENTE_MS
      fetch('/api/users/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ plataforma: isMobile ? 'mobile' : 'pc', away }),
      }).catch(() => {})
    }
    const ativo = () => {
      const estavaAusente = Date.now() - ultimoClique >= AUSENTE_MS
      ultimoClique = Date.now()
      if (estavaAusente) ping()
    }
    window.addEventListener('pointerdown', ativo)
    window.addEventListener('keydown', ativo)
    ping()
    const t = setInterval(ping, 180000)
    return () => {
      clearInterval(t)
      window.removeEventListener('pointerdown', ativo)
      window.removeEventListener('keydown', ativo)
    }
  }, [unlocked, sessionChecked, user])

  // Volta ao topo ao mudar de página + revela o conteúdo novo
  useEffect(() => {
    window.scrollTo(0, 0)
    window.dispatchEvent(new Event('locaus:route'))
  }, [location.pathname])

  // Specs do PC — recolhidas no browser, enviadas de 3 em 3 dias
  // (ou logo na primeira entrada); o servidor guarda a baseline.
  useEffect(() => {
    if (!unlocked || !sessionChecked || !user) return
    try {
      const ultimo = Number(localStorage.getItem('specsAt') || 0)
      if (Date.now() - ultimo < 3 * 24 * 3600 * 1000) return
      enviarSpecs()
        .then((d) => {
          if (d && d.ok) localStorage.setItem('specsAt', String(Date.now()))
        })
        .catch(() => {})
    } catch {
      /* nada a fazer */
    }
  }, [unlocked, sessionChecked, user])

  // Conta de utilizador (a sessão é obrigatória para entrar)
  const handleAuthed = (data) => {
    limparLogoutExplicito()
    setUserSession(data.token, data.user)
    setUser(data.user)
    setShowAuth(false)
  }
  const handleUserLogout = () => {
    // O cookie de dispositivo fica guardado, mas o login automático
    // fica bloqueado até o utilizador clicar em "Entrar como" ou
    // escrever a palavra-passe.
    marcarLogoutExplicito()
    clearUserSession()
    try {
      fecharSSE()
    } catch {
      /* nada */
    }
    setUser(null)
    setShowAdminPanel(false)
  }

  const authed = sessionChecked && Boolean(user)
  // Admin = conta de utilizador com is_admin (marcada no servidor)
  const isAdmin = Boolean(user?.is_admin)
  // Modo recuperação ligado pelo admin -> obriga ao ecrã de nova pass
  const needsRecovery = authed && Boolean(user?.recovery)

  // Ver o perfil público de um membro — cada um tem página própria
  const openMember = (name) => navigate(`/perfil/${encodeURIComponent(name)}`)

  // Link da notificação de autorização (abre no telemóvel).
  // Esta página aprova o PC antes de qualquer pedido de login.
  const aprovacao = location.pathname.match(/^\/aprovar\/([^/]+)\/?$/)
  if (aprovacao) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-black">
            <Loader2 className="h-7 w-7 animate-spin text-zinc-500" />
          </div>
        }
      >
        <AprovarPage token={decodeURIComponent(aprovacao[1])} />
      </Suspense>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Fundo animado (rosa salmão) */}
      {authed && <FundoVivo />}
      {/* Neve de Natal — camada leve por cima do site */}
      <NatalSnow />
      {/* Ecrã de carregamento — entra sozinho depois da barra encher */}
      <BootScreen visible={!entered} onEnter={() => setEntered(true)} />

      {/* Site */}
      <AnimatePresence>
        {entered && (
          <motion.div
            key="site"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="origin-center site-wrap"
          >
            <BetaBadge />
            {/* Etiqueta BETA — em todos os ecrãs */}
            {/* A verificar sessão guardada */}
            {!sessionChecked && (
              <div className="flex min-h-screen flex-col items-center justify-center gap-3" role="status" aria-live="polite">
                <Loader2 className="h-6 w-6 animate-spin text-zinc-500" aria-hidden="true" />
                <p className="text-[11px] uppercase tracking-[0.3em] text-gray-500">
                  A verificar sessão
                </p>
              </div>
            )}

            {/* Link de recuperação -> ecrã de nova palavra-passe */}
            {sessionChecked && !user && location.pathname === '/recuperar' && (
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-zinc-500" />
                  </div>
                }
              >
                <RecuperarPage onAuthed={handleAuthed} />
              </Suspense>
            )}
            {sessionChecked && !user && location.pathname !== '/recuperar' && (
              <AuthScreen onAuthed={handleAuthed} />
            )}

            {/* Conta em modo recuperação -> sempre no ecrã de nova pass */}
            {needsRecovery && (
              <AuthScreen forceReset forceUsername={user.username} onAuthed={handleAuthed} />
            )}

            {/* Com conta -> site completo */}
            {authed && !needsRecovery && (
              <>
                <a
                  href="#conteudo"
                  className="skip-link"
                  onClick={(e) => {
                    e.preventDefault()
                    const main = document.getElementById('conteudo')
                    if (main) {
                      main.focus({ preventScroll: true })
                      main.scrollIntoView({ block: 'start' })
                    }
                  }}
                >
                  Saltar para o conteúdo
                </a>
                {/* Barra de topo (desktop) — tema experimental */}
                {!isMobile && (
                  <KovaTopbar user={user} isAdmin={isAdmin} onMenu={() => setMenuAberto(true)} />
                )}
                {isMobile && (
                  <MobileAppBar
                    user={user}
                    menuAberto={menuAberto}
                    onMenu={() => setMenuAberto(true)}
                  />
                )}
                <Mapa
                  open={menuAberto}
                  onClose={() => setMenuAberto(false)}
                  user={user}
                  isAdmin={isAdmin}
                  onLogout={handleUserLogout}
                />
                {/* Sidebar lateral (só no PC) */}
                {/* Removida: a navegação vive na barra de topo. */}
                {/* Coluna direita (só em ecrãs largos) */}
                {!isMobile && <RightColumn />}
                <main
                  id="conteudo"
                  tabIndex={-1}
                  className="lv-main pb-[calc(2rem+env(safe-area-inset-bottom))]"
                >
                  {/* Muro de erros: se uma página rebentar no render, só
                      ela cai — e a key pelo caminho limpa o erro quando
                      se navega para outro sítio */}
                  <ErrorBoundary key={location.pathname}>
                  <Suspense
                    fallback={<SkeletonPagina linhas={6} />}
                  >
                  {/* Transição entre páginas ao estilo iOS:
                      a nova entra pela direita, a antiga sai para a esquerda */}
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={location.pathname}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    >
                    <Routes location={location}>
                    <Route
                      path="/"
                      element={
                        isMobile ? (
                          <MobileHome
                            user={user}
                            onMenu={() => setMenuAberto(true)}
                          />
                        ) : (
                          <div className="home-dash">
                            <RadioLocaus />
                            <div className="home-topo">
                              <Gta6Banner />
                            </div>
                            <MercadoHome isAdmin={isAdmin} />
                            <TorneiosHome />
                          </div>
                        )
                      }
                    />
{/* Contas de jogo — aberto a todos os membros */}
                    <Route path="/jogos" element={<GamesPage />} />
                    <Route path="/enigmas" element={<EnigmasPage />} />
                    <Route path="/enigma2" element={<Enigma2Page />} />
                    <Route path="/gta6" element={<Gta6Page />} />
                    <Route path="/chat" element={<ChatPage user={user} />} />
                    <Route path="/previsoes" element={<PrevisoesPage user={user} />} />
                    <Route
                      path="/builds"
                      element={isAdmin ? <BuildLabPage /> : <Navigate to="/" replace />}
                    />
                    {/* PCs dos membros: agora dentro de Ferramentas Windows */}
                    <Route path="/pcs" element={<Navigate to="/ferramentas?aba=pcs" replace />} />
                    {/* Loja de cosméticos — aberta a todos */}
                    <Route path="/cosmeticos" element={<CosmeticosPage isAdmin={isAdmin} />} />
                    {/* Ferramentas Windows: aberta a todos; Otimizações só admin */}
                    <Route path="/ferramentas" element={<FerramentasPage isAdmin={isAdmin} />} />
                    {/* /ligar: a app abria este endereço — manda para as ferramentas */}
                    <Route path="/ligar" element={<Navigate to="/ferramentas" replace />} />
                    {/* InfoAoVivo (beta) — app nativo de overlays do PC */}
                    <Route path="/infoaovivo" element={<InfoAoVivoPage />} />
                    <Route path="/distincoes" element={<UpdatesPage />} />
                    <Route path="/noticias" element={<NoticiasBugPage />} />
                    <Route path="/atualizacoes" element={<Navigate to="/distincoes" replace />} />
                    <Route
                      path="/membros"
                      element={<MembrosPage onProfile={openMember} />}
                    />
                    <Route path="/cartas" element={<CartasPage />} />
                    <Route
                      path="/clips"
                      element={
                        <ClipsPage
                          user={user}
                          onRequestAuth={() => setShowAuth(true)}
                          onProfile={openMember}
                        />
                      }
                    />
                    <Route
                      path="/perfil"
                      element={
                        <Navigate
                          to={`/perfil/${encodeURIComponent(user?.username || '')}`}
                          replace
                        />
                      }
                    />
                    <Route
                      path="/perfil/editar"
                      element={
                        <Navigate
                          to={`/perfil/${encodeURIComponent(user?.username || '')}`}
                          replace
                        />
                      }
                    />
                    {/* Perfil público — todos os membros (incluindo o próprio).
                        O editar abre a janela diretamente nesta página. */}
                    <Route
                      path="/perfil/:username"
                      element={
                        <RotaPerfil
                          user={user}
                          onRequestAuth={() => setShowAuth(true)}
                          onProfile={openMember}
                          onUserUpdate={setUser}
                          isAdmin={isAdmin}
                          onLogout={handleUserLogout}
                          onPanelClick={() => setShowAdminPanel(true)}
                          onAuthClick={() => setShowAuth(true)}
                        />
                      }
                    />
                    <Route path="/recuperar" element={<RecuperarPage onAuthed={handleAuthed} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    </motion.div>
                  </AnimatePresence>
                  </Suspense>
                  </ErrorBoundary>
                </main>
                {!isMobile && location.pathname !== '/chat' && <Footer />}
                {isMobile && <MobileTabBar />}
                <BackToTop />
                <VideosModal open={showVideos} onClose={() => setShowVideos(false)} />
                <AvisosIniciais user={user} />
                <BonusNatalModal user={user} />
                <Bonus100Modal user={user} />
                <NatalBoasFestas />
                <DesafioSabino />
                <AvisoVitoriaEnigma user={user} />
                <DiarioModal user={user} />
                <BonusBugModal user={user} />

                {/* Conta de utilizador: entrar / criar conta (reserva) */}
                <AuthModal
                  isOpen={showAuth}
                  onClose={() => setShowAuth(false)}
                  onAuthed={handleAuthed}
                />

                {/* Painel admin — só para contas com is_admin */}
                {isAdmin && showAdminPanel && (
                  <AdminPanel
                    user={user}
                    onClose={() => setShowAdminPanel(false)}
                    onLogout={handleUserLogout}
                  />
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Avisos do site (toasts) e diálogo de confirmação do site */}
      <Toasts />
      <Dialogos />
    </div>
  )
}

export default App
