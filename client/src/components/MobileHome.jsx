import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
  Swords,
  Clapperboard,
  X,
  CreditCard,
  Wallet,
  Package,
} from 'lucide-react'
import AvatarImg from './AvatarImg'
import MoedaLocaus from './MoedaLocaus'
import MobileTournaments from './MobileTournaments'
import InstalarApp from './InstalarApp'
import Gta6MobileCard from './Gta6MobileCard'
import RadioLocaus from './RadioLocaus'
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

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-PT')

export default function MobileHome({ user, onMenu }) {
  const [saldo, setSaldo] = useState(null)
  const [oculto, setOculto] = useState(false)
  const [cartaIndex, setCartaIndex] = useState(0)
  const [cartaoAberto, setCartaoAberto] = useState(false)
  const [extra, setExtra] = useState(null)
  const cartaoBtnRef = useRef(null)

  /* Modal do cartão: bloqueia o scroll de fundo, fecha com Escape
     e devolve o foco ao botão que o abriu. */
  useEffect(() => {
    if (!cartaoAberto) return undefined
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTeclar = (e) => {
      if (e.key === 'Escape') setCartaoAberto(false)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.body.style.overflow = anterior
      document.removeEventListener('keydown', aoTeclar)
      if (cartaoBtnRef.current && typeof cartaoBtnRef.current.focus === 'function') {
        cartaoBtnRef.current.focus({ preventScroll: true })
      }
    }
  }, [cartaoAberto])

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
    const t = setInterval(carregar, 300000)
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
  const gastos = Number(saldo?.gastos || 0)
  const inventario = Number(extra?.inventario_valor ?? user?.inventario_valor ?? 0)

  const abrirCartao = () => {
    setCartaoAberto(true)
    fetch('/api/users/me', { headers: authHeaders(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setExtra(d))
      .catch(() => {})
    fetch('/api/cosmeticos/saldo', { headers: authHeaders(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setSaldo(d))
      .catch(() => {})
  }

  return (
    <motion.section
      className="m-home"
      variants={container}
      initial="hidden"
      animate="show"
    >
      {/* Rádio Locaus — logo no início da página inicial */}
      <motion.div variants={item} className="mobile-radio-holder">
        <RadioLocaus variante="mobile" />
      </motion.div>

      {/* GTA 6 — primeiro card da home */}
      <motion.div variants={item}>
        <Gta6MobileCard />
      </motion.div>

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
        <button
          ref={cartaoBtnRef}
          type="button"
          className="m-card"
          onClick={abrirCartao}
          aria-haspopup="dialog"
          aria-expanded={cartaoAberto}
        >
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
        </button>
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

      {/* carrossel de cartas */}
      <motion.div variants={item}>
        <Link to="/cosmeticos" className="m-cards">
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
          {ROWS.map(({ to, Icon, titulo, sub, tag, verde, aviso, seta }) => (
            <Link key={to} to={to} className={`m-row ${aviso ? 'is-aviso' : ''}`}>
              <span
                className={`m-row-ico ${verde ? 'is-live' : ''} ${aviso ? 'is-aviso' : ''}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="m-row-main">
                <strong>{titulo}</strong>
                <small>{sub}</small>
              </span>
              {tag && (
                <span
                  className={`m-row-tag ${verde ? 'is-live' : ''} ${aviso ? 'is-aviso' : ''}`}
                >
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

      {cartaoAberto &&
        createPortal(
          <div
            className="m-credit-overlay"
            onClick={() => setCartaoAberto(false)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                e.currentTarget.querySelector('.m-credit-x')?.focus()
              }
            }}
            role="presentation"
          >
            <div
              className="m-credit-modal"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="O meu cartão Locaus"
            >
              <button
                type="button"
                className="m-credit-x"
                onClick={() => setCartaoAberto(false)}
                aria-label="Fechar cartão"
                autoFocus
              >
                <X className="h-4 w-4" />
              </button>

              <div className="m-credit">
                <span className="m-credit-shine" aria-hidden="true" />
                <div className="m-credit-top">
                  <span>LOCAUS</span>
                  <CreditCard className="h-4 w-4" />
                </div>
                <div className="m-credit-chip" aria-hidden="true">
                  <span />
                </div>
                <div className="m-credit-num">•••• •••• •••• {cartao}</div>
                <div className="m-credit-user">
                  <AvatarImg
                    src={extra?.avatar_url || user?.avatar_url}
                    name={extra?.username || user?.username || 'L'}
                    className="h-11 w-11"
                  />
                  <span>
                    <strong>{extra?.username || user?.username || 'Membro'}</strong>
                    <small>Membro Locaus · @{extra?.username || user?.username || 'membro'}</small>
                  </span>
                </div>
                <div className="m-credit-stats">
                  <div>
                    <span>
                      <Wallet className="h-3.5 w-3.5" /> Disponível
                    </span>
                    <strong>
                      {fmt(disponiveis)} <MoedaLocaus size={12} />
                    </strong>
                  </div>
                  <div>
                    <span>
                      <Wallet className="h-3.5 w-3.5" /> Gasto
                    </span>
                    <strong>
                      {fmt(gastos)} <MoedaLocaus size={12} />
                    </strong>
                  </div>
                  <div>
                    <span>
                      <Package className="h-3.5 w-3.5" /> Inventário
                    </span>
                    <strong>
                      {fmt(inventario)} <MoedaLocaus size={12} />
                    </strong>
                  </div>
                </div>
              </div>
              <p className="m-credit-hint">Toca fora para fechar</p>
            </div>
          </div>,
          document.body,
        )}
    </motion.section>
  )
}
