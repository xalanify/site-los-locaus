import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  ShoppingBag,
  MessageCircle,
  Gamepad2,
  LayoutGrid,
  Trophy,
  Flame,
  Swords,
  Clapperboard,
} from 'lucide-react'
import AvatarImg from './AvatarImg'
import MoedaLocaus from './MoedaLocaus'
import MobileTournaments from './MobileTournaments'
import InstalarApp from './InstalarApp'
import { authHeaders } from '../lib/auth'

/* ============================================================
   Home mobile — estilo app: saldo, cartão, ações rápidas,
   destaque e lista de secções.
   ============================================================ */

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
}
const item = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
}

const ROWS = [
  {
    to: '/gta6',
    Icon: Flame,
    titulo: 'GTA6',
    sub: 'Build para PC em breve',
    tag: 'ao vivo',
    verde: true,
  },
  {
    to: '/enigmas',
    Icon: Trophy,
    titulo: 'Enigma 2',
    sub: 'Uma carta dourada exclusiva',
    tag: 'em breve',
  },
  {
    to: '/previsoes',
    Icon: Swords,
    titulo: 'Torneios',
    sub: 'Próximos eventos e previsões',
    seta: true,
  },
  {
    to: '/cosmeticos',
    Icon: ShoppingBag,
    titulo: 'Mercado',
    sub: 'Cartas, cores e itens',
    tag: '30 itens',
  },
  {
    to: '/clips',
    Icon: Clapperboard,
    titulo: 'Clips',
    sub: 'Vídeos e publicações da comunidade',
    seta: true,
  },
]

const CARTAS = [
  { img: '/cartas/brilho.jpg', nome: 'Brilho', tag: 'Carta nova · com música' },
  { img: '/cartas/ferrari.jpg', nome: 'Ferrari', tag: 'Carta nova · com música' },
  { img: '/cartas/gta5g.jpg', nome: 'GTA V', tag: 'Carta nova · com música' },
  { img: '/cartas/supra.jpg', nome: 'Supra', tag: 'Carta com música' },
  { img: '/cartas/nfs.jpg', nome: 'Underground', tag: 'Carta com música' },
  { img: '/cartas/Niko.jpg', nome: 'Niko', tag: 'Carta com música' },
  { img: '/cartas/waw.png', nome: 'World at War', tag: 'Carta com música' },
  { img: '/cartas/olhos.png', nome: 'Olhar', tag: 'Carta exclusiva' },
]

export default function MobileHome({ user, onMenu }) {
  const [saldo, setSaldo] = useState(null)
  const [oculto, setOculto] = useState(false)
  const [cartaIndex, setCartaIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(
      () => setCartaIndex((i) => (i + 1) % CARTAS.length),
      3600,
    )
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let vivo = true
    const carregar = () => {
      fetch('/api/cosmeticos/saldo', { headers: authHeaders(), cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (vivo && d) setSaldo(d)
        })
        .catch(() => {})
    }
    carregar()
    const t = setInterval(carregar, 60000)
    const aoMudar = () => carregar()
    window.addEventListener('locaus:moedas', aoMudar)
    return () => {
      vivo = false
      clearInterval(t)
      window.removeEventListener('locaus:moedas', aoMudar)
    }
  }, [user])

  const disponiveis = Number(saldo?.disponiveis || 0)
  const numero = oculto ? '••••' : disponiveis.toLocaleString('pt-PT')
  const cartao = String(user?.display_id || 0).padStart(4, '0')
  const perfil = user?.username ? `/perfil/${encodeURIComponent(user.username)}` : '/perfil'

  return (
    <motion.section
      className="m-home"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <InstalarApp />

      {/* saldo */}
      <motion.div variants={item} className="m-hero">
        <div className="m-hero-label">
          <span>Disponível</span>
          <button
            type="button"
            className="m-eye"
            onClick={() => setOculto((v) => !v)}
            aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}
          >
            {oculto ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <div className="m-balance">
          <span className="m-amount">{numero}</span>
          <button type="button" className="m-cur" onClick={() => setOculto((v) => !v)}>
            <MoedaLocaus size={18} />
            <span>LC</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>

      {/* cartão */}
      <motion.div variants={item}>
        <Link to={perfil} className="m-card">
          <div className="m-card-top">
            <span className="m-card-label">O meu cartão</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="m-card-num">•••• {cartao}</span>
            <span className="m-card-dot" aria-hidden="true" />
          </div>
          <div className="m-card-user">
            <AvatarImg
              src={user?.avatar_url}
              name={user?.username || 'L'}
              className="h-10 w-10"
            />
            <span className="m-card-ident">
              <strong>{user?.username || 'Membro'}</strong>
              <small>Membro Locaus</small>
            </span>
            <span className="m-card-chip">
              <MoedaLocaus size={14} />
            </span>
          </div>
        </Link>
      </motion.div>

      {/* ações rápidas */}
      <motion.div variants={item} className="m-actions">
        <Link to="/cosmeticos" className="m-action">
          <span className="m-action-circle">
            <ShoppingBag className="h-[21px] w-[21px]" />
          </span>
          <span className="m-action-label">Mercado</span>
        </Link>
        <Link to="/chat" className="m-action">
          <span className="m-action-circle">
            <MessageCircle className="h-[21px] w-[21px]" />
          </span>
          <span className="m-action-label">Chat</span>
        </Link>
        <Link to="/jogos" className="m-action">
          <span className="m-action-circle">
            <Gamepad2 className="h-[21px] w-[21px]" />
          </span>
          <span className="m-action-label">Jogos</span>
        </Link>
        <button type="button" className="m-action" onClick={onMenu}>
          <span className="m-action-circle">
            <LayoutGrid className="h-[21px] w-[21px]" />
          </span>
          <span className="m-action-label">Mais</span>
        </button>
      </motion.div>

      {/* destaque */}
      <motion.div variants={item}>
        <Link to="/enigmas" className="m-promo">
          <span className="m-promo-ico">
            <Trophy className="h-[22px] w-[22px]" />
          </span>
          <span className="m-promo-txt">
            <strong>Enigma 2 em breve</strong>
            <small>Uma carta dourada exclusiva para o vencedor.</small>
          </span>
          <ChevronRight className="m-promo-arrow h-4 w-4" />
        </Link>
      </motion.div>

      {/* carrossel de cartas */}
      <motion.div variants={item}>
        <Link to="/cosmeticos" className="m-cards" aria-label="Ver o mercado de cartas">
          <div className="m-cards-head">
            <span className="m-cards-title">Cartas</span>
            <span className="m-cards-link">
              Ver mercado <ChevronRight className="h-3 w-3" />
            </span>
          </div>
          <div className="m-cards-body">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={cartaIndex}
                className="m-cards-imgwrap"
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -22 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              >
                <img
                  src={CARTAS[cartaIndex].img}
                  alt={CARTAS[cartaIndex].nome}
                  className="m-cards-img"
                />
              </motion.div>
            </AnimatePresence>
            <div className="m-cards-info">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={cartaIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                >
                  <strong>{CARTAS[cartaIndex].nome}</strong>
                  <small>{CARTAS[cartaIndex].tag}</small>
                </motion.div>
              </AnimatePresence>
              <div className="m-cards-dots">
                {CARTAS.map((_, i) => (
                  <span key={i} className={i === cartaIndex ? 'is-on' : ''} />
                ))}
              </div>
            </div>
          </div>
        </Link>
      </motion.div>

      {/* torneios */}
      <motion.div variants={item}>
        <MobileTournaments />
      </motion.div>

      {/* lista */}
      <motion.div variants={item} className="m-section">
        <header className="m-section-head">
          <h2>Destaques</h2>
          <Link to="/membros">Ver tudo</Link>
        </header>
        <div className="m-list">
          {ROWS.map(({ to, Icon, titulo, sub, tag, verde, seta }) => (
            <Link key={to} to={to} className="m-row">
              <span className={`m-row-ico ${verde ? 'is-live' : ''}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="m-row-main">
                <strong>{titulo}</strong>
                <small>{sub}</small>
              </span>
              {tag && (
                <span className={`m-row-tag ${verde ? 'is-live' : ''}`}>
                  {verde && <span className="m-live-dot" />}
                  {tag}
                </span>
              )}
              {seta && <ChevronRight className="m-row-arrow h-4 w-4" />}
            </Link>
          ))}
        </div>
      </motion.div>

      <div className="m-home-space" />
    </motion.section>
  )
}
