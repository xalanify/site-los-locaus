import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Sparkles, X, Pencil, ArrowRight, Play, Pause, Music2 } from 'lucide-react'
import { authHeaders } from '../lib/auth'
import BannerMedia from './BannerMedia'
import ProfileCard from './ProfileCard'
import { carregarMusicas } from './CartaMusical'
import { pararYoutube } from '../lib/youtubeAudio'
import { BANNERS, BANNERS_REMOVIDOS, FUNDOS_REMOVIDOS } from '../data/temasPerfil'
import { BADGES, badgeDe, BadgeGem } from './BadgeGem'

const CHAVE = 'locaus:novidades:2026-12-14-gta6-novas-cartas'

const CARTAS_NOVAS_G6 = [
  { valor: 'g6vigia', nome: 'Carta Vigia' },
  { valor: 'g6pixel', nome: 'Carta Pixel' },
  { valor: 'g6verao', nome: 'Carta Verão' },
]

const NOMES_BANNER = {
  g02: 'Banner 02',
  g09: 'Banner 09',
  g10: 'Banner 10',
  g15: 'Banner 15',
}
const NOMES_FUNDO = {
  f03: 'Espaço',
  f10: 'Red Dead 2',
  f11: 'Espaço 01',
  f12: 'Espaço 02',
}

export default function AvisosIniciais({ user }) {
  const navigate = useNavigate()
  const [perfil, setPerfil] = useState(user)
  const [carregado, setCarregado] = useState(false)
  const [novidades, setNovidades] = useState(false)
  const [situacao, setSituacao] = useState(false)
  const [musicas, setMusicas] = useState({})
  const [tocando, setTocando] = useState({})

  useEffect(() => {
    document.body.classList.toggle('aviso-novidades', novidades)
    return () => document.body.classList.remove('aviso-novidades')
  }, [novidades])
  const decidido = useRef(false)

  useEffect(() => {
    let vivo = true
    carregarMusicas().then((itens) => vivo && setMusicas(itens || {}))
    const aoMudar = () =>
      carregarMusicas(true).then((itens) => vivo && setMusicas(itens || {}))
    const aoEstado = (e) => {
      const d = e?.detail
      if (!d?.variant) return
      setTocando((t) => ({ ...t, [d.variant]: Boolean(d.tocando) }))
    }
    window.addEventListener('locaus:cartas-musica', aoMudar)
    window.addEventListener('locaus:carta-estado', aoEstado)
    return () => {
      vivo = false
      window.removeEventListener('locaus:cartas-musica', aoMudar)
      window.removeEventListener('locaus:carta-estado', aoEstado)
    }
  }, [])

  useEffect(() => {
    if (!user?.id) return undefined
    // Bloqueia a moeda diária até este aviso decidir se abre.
    window.__novidadesAberta = true
    return () => {
      window.__novidadesAberta = false
      window.dispatchEvent(new Event('locaus:novidades-fechou'))
    }
  }, [user?.id])

  useEffect(() => {
    if (!user?.id) return undefined
    let vivo = true
    fetch('/api/users/me', { headers: authHeaders(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (vivo && d) setPerfil(d)
      })
      .catch(() => {})
      .finally(() => vivo && setCarregado(true))
    return () => {
      vivo = false
    }
  }, [user?.id])

  const bannerRemovido = BANNERS_REMOVIDOS.has(perfil?.banner_id)
  const fundoRemovido = FUNDOS_REMOVIDOS.has(perfil?.background_id)
  const temRemovido = bannerRemovido || fundoRemovido

  useEffect(() => {
    if (!carregado || !user?.id || decidido.current) return
    decidido.current = true
    const chave = `${CHAVE}:${user.id}`
    let visto = false
    try {
      visto = localStorage.getItem(chave) === '1'
    } catch {
      visto = false
    }
    if (!visto) {
      setNovidades(true)
      window.__novidadesAberta = true
    } else if (temRemovido) {
      setSituacao(true)
      window.__novidadesAberta = true
    } else {
      // Não há novidades nem aviso de perfil: liberta o bloqueio para
      // os outros avisos (ex.: bónus de Natal) poderem aparecer.
      window.__novidadesAberta = false
      window.dispatchEvent(new Event('locaus:novidades-fechou'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregado, user?.id])

  const fecharNovidades = (naoMostrar = false) => {
    pararYoutube()
    setTocando({})
    try {
      window.dispatchEvent(new Event('locaus:cartas-parar'))
    } catch {
      /* ignora */
    }
    if (naoMostrar === true) {
      try {
        localStorage.setItem(`${CHAVE}:${user.id}`, '1')
      } catch {
        /* nada */
      }
    }
    setNovidades(false)
    if (temRemovido) {
      window.setTimeout(() => setSituacao(true), 220)
    } else {
      window.__novidadesAberta = false
      window.dispatchEvent(new Event('locaus:novidades-fechou'))
    }
  }

  const fecharSituacao = () => {
    setSituacao(false)
    window.__novidadesAberta = false
    window.dispatchEvent(new Event('locaus:novidades-fechou'))
  }

  const editarPerfil = () => {
    fecharSituacao()
    navigate('/perfil/editar')
  }

  const lerGta6 = () => {
    fecharNovidades(true)
    navigate('/gta6')
  }

  const verCartas = () => {
    fecharNovidades(true)
    navigate('/cosmeticos')
  }

  const novosBanners = ['g28', 'g29', 'g30']
    .map((id) => BANNERS.find((b) => b.id === id))
    .filter(Boolean)

  const novosIcones = [
    BADGES.find((b) => b.id === 'dev'),
    BADGES.find((b) => b.id === 'top1'),
    BADGES.find((b) => b.id === 'previsao1'),
    BADGES.find((b) => b.id === 'fortnite-rank1'),
    BADGES.find((b) => b.id === 'cs2-inventory'),
    badgeDe('streak-5'),
  ].filter(Boolean)

  if (!user?.id) return null

  const modal = (conteudo, onFechar, largura = 'max-w-3xl') =>
    createPortal(
      <div
        className="aviso-overlay fixed inset-0 z-[125] flex items-center justify-center bg-black/80 p-3 sm:p-5"
        onClick={onFechar}
        role="presentation"
      >
        <div
          className={`aviso-sheet flex max-h-[92dvh] w-full ${largura} flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#14110c] shadow-2xl`}
          onClick={(e) => e.stopPropagation()}
        >
          {conteudo}
        </div>
      </div>,
      document.body,
    )

  return (
    <>
      {novidades &&
        modal(
          <>
            <header className="border-b border-white/10 px-5 py-4">
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#e4cf9f]">
                <Sparkles className="h-3 w-3" /> Novidades
              </p>
              <h2 className="mt-1 font-display text-2xl font-black text-white">
                GTA 6 · Novas informações
              </h2>
            </header>

            <div className="overflow-y-auto px-5 py-5">
              <div className="rounded-2xl border border-[#c9a86a]/35 bg-[#c9a86a]/[0.1] p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e4cf9f]">
                  GTA 6
                </p>
                <p className="mt-1 text-lg font-black leading-tight text-white">
                  Há novas informações sobre o GTA 6. Vê já!
                </p>
                <button
                  type="button"
                  onClick={lerGta6}
                  className="ui-btn ui-btn-primary ui-btn-sm mt-3"
                >
                  Ver <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-5">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e4cf9f]">
                  Cartas novas
                </p>
                <p className="mt-1 text-[11px] text-zinc-400">
                  Já disponíveis no mercado de cartas.
                </p>

                <p className="mt-1.5 text-[11px] font-bold text-[#e4cf9f]">
                  Todas as cartas custam agora 50 moedas ou menos.
                </p>
                <div className="aviso-cartas mt-3">
                  {CARTAS_NOVAS_G6.map((c) => (
                    <div key={c.valor} className="aviso-carta">
                      <ProfileCard
                        perfil={{ ...(perfil || user || {}), card_style: c.valor }}
                        variant={c.valor}
                        jogos={[]}
                        className="w-full"
                      />
                      <p className="aviso-carta-nome">
                        <Music2 className="h-3 w-3 text-[#e4cf9f]" /> {c.nome}
                      </p>
                      {musicas[c.valor]?.url && (
                        <button
                          type="button"
                          className="aviso-carta-play"
                          onClick={() =>
                            window.dispatchEvent(
                              new CustomEvent('locaus:carta-tocar', {
                                detail: { variant: c.valor, toggle: true },
                              }),
                            )
                          }
                          aria-label={tocando[c.valor] ? `Parar ${c.nome}` : `Ouvir ${c.nome}`}
                        >
                          {tocando[c.valor] ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          {tocando[c.valor] ? 'Parar' : 'Ouvir'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <footer className="flex shrink-0 flex-col gap-2 border-t border-white/10 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={verCartas}
                className="ui-btn ui-btn-ghost ui-btn-sm w-full justify-center sm:flex-1"
              >
                Ver cartas
              </button>
              <button
                type="button"
                onClick={() => fecharNovidades(true)}
                className="ui-btn ui-btn-ghost ui-btn-sm w-full justify-center sm:flex-1"
              >
                Não mostrar novamente
              </button>
            </footer>
          </>,
          () => fecharNovidades(false),
          'max-w-xl',
        )}

      {situacao &&
        modal(
          <>
            <header className="flex items-start justify-between gap-3 border-b border-amber-400/20 bg-amber-500/[0.07] px-5 py-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                  Atualização do perfil
                </p>
                <h2 className="mt-1 font-display text-2xl font-black text-white">
                  {bannerRemovido && fundoRemovido
                    ? 'O teu banner e fundo foram removidos'
                    : bannerRemovido
                      ? 'O teu banner foi removido'
                      : 'O teu fundo foi removido'}
                </h2>
              </div>
              <button
                type="button"
                onClick={fecharSituacao}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-zinc-300 hover:bg-white/10"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-3 px-5 py-5 text-sm leading-relaxed text-zinc-400">
              {bannerRemovido && (
                <p>
                  O banner <b className="text-white">{NOMES_BANNER[perfil.banner_id] || perfil.banner_id}</b>{' '}
                  já não existe. O teu perfil está a usar o banner padrão.
                </p>
              )}
              {fundoRemovido && (
                <p>
                  O fundo <b className="text-white">{NOMES_FUNDO[perfil.background_id] || perfil.background_id}</b>{' '}
                  já não existe. O teu perfil está a usar o fundo padrão.
                </p>
              )}
              <p>
                Escolhe um novo visual no editor do perfil para ficares com o teu estilo outra vez.
              </p>
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
              <button type="button" onClick={fecharSituacao} className="ui-btn ui-btn-ghost ui-btn-sm">
                Agora não
              </button>
              <button type="button" onClick={editarPerfil} className="ui-btn ui-btn-primary ui-btn-sm">
                <Pencil className="h-3.5 w-3.5" /> Editar perfil
              </button>
            </footer>
          </>,
          fecharSituacao,
          'max-w-lg',
        )}
    </>
  )
}
