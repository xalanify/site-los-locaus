import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { RADIO_ESTACOES, estadoRadio } from '../data/radioLocaus'
import { pararYoutube, carregarYoutubeApi } from '../lib/youtubeAudio'
import { videoComecou, videoParou } from '../lib/musicaPerfil'

const CHAVE_ESTACAO = 'locaus:radio:estacao'
const CHAVE_VOLUME = 'locaus:radio:volume'

function lerEstacao() {
  try {
    const g = localStorage.getItem(CHAVE_ESTACAO)
    if (g && RADIO_ESTACOES.some((e) => e.id === g)) return g
  } catch {
    /* sem armazenamento */
  }
  return RADIO_ESTACOES[0].id
}

function lerVolume() {
  try {
    const n = Number(localStorage.getItem(CHAVE_VOLUME))
    if (Number.isFinite(n) && n >= 0 && n <= 100) return Math.round(n)
  } catch {
    /* sem armazenamento */
  }
  return 70
}

const RadioContext = createContext(null)

export function useRadio() {
  const ctx = useContext(RadioContext)
  if (!ctx) throw new Error('RadioProvider em falta')
  return ctx
}

/* ============================================================
   RÁDIO LOCAUS — motor global
   Fica montado em toda a aplicação para a emissão continuar a
   tocar quando o utilizador muda de página. O island e o card
   da home apenas mostram/controlam este mesmo player.
   ============================================================ */
export function RadioProvider({ children }) {
  const [estacaoId, setEstacaoId] = useState(lerEstacao)
  const [aTocar, setATocar] = useState(false)
  const [iniciada, setIniciada] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [agora, setAgora] = useState(() => Date.now())
  const [volume, setVolume] = useState(lerVolume)
  const [mudo, setMudo] = useState(false)

  const hostCriadoRef = useRef(null)
  const playerRef = useRef(null)
  const playerProntoRef = useRef(false)
  const criandoRef = useRef(false)
  const vivoRef = useRef(true)
  const aTocarRef = useRef(false)
  const estacaoRef = useRef(estacaoId)
  const volumeRef = useRef(volume)
  const mudoRef = useRef(mudo)
  const faixaRef = useRef(null)
  const carregandoRef = useRef(false)
  const contouVideoRef = useRef(false)
  const sincronizarRef = useRef(null)
  const aplicarVolumeRef = useRef(null)

  estacaoRef.current = estacaoId
  volumeRef.current = volume
  mudoRef.current = mudo

  const estado = useMemo(() => estadoRadio(estacaoId, agora), [estacaoId, agora])

  const marcarTocando = () => {
    if (contouVideoRef.current) return
    contouVideoRef.current = true
    try {
      videoComecou()
    } catch {
      /* ignora */
    }
  }

  const marcarParado = () => {
    if (!contouVideoRef.current) return
    contouVideoRef.current = false
    try {
      videoParou()
    } catch {
      /* ignora */
    }
  }

  const aplicarVolume = () => {
    const p = playerRef.current
    if (!p || !playerProntoRef.current) return
    try {
      p.setVolume(Math.max(0, Math.min(100, Math.round(Number(volumeRef.current) || 0))))
      if (mudoRef.current) p.mute()
      else p.unMute()
    } catch {
      /* player ainda não pronto */
    }
  }
  aplicarVolumeRef.current = aplicarVolume

  const sincronizar = (forcar = false) => {
    const p = playerRef.current
    if (!p || !playerProntoRef.current) return
    const est = estadoRadio(estacaoRef.current, Date.now())
    if (!est) return
    const faixa = est.faixa
    const desejado = Math.max(0, est.offset)
    if (forcar || faixaRef.current !== faixa.yt) {
      faixaRef.current = faixa.yt
      carregandoRef.current = true
      setCarregando(true)
      try {
        p.loadVideoById({ videoId: faixa.yt, startSeconds: desejado })
        if (aTocarRef.current) {
          try {
            p.playVideo()
          } catch {
            /* tenta já */
          }
        }
      } catch {
        /* player ainda a iniciar */
      }
      aplicarVolumeRef.current?.()
      return
    }
    if (!aTocarRef.current) return
    try {
      const ps = typeof p.getPlayerState === 'function' ? p.getPlayerState() : 1
      if (ps !== 1) return
      const t = Number(p.getCurrentTime?.() || 0)
      if (Math.abs(t - desejado) > 3.5) p.seekTo(desejado, true)
    } catch {
      /* ignora */
    }
  }
  sincronizarRef.current = sincronizar

  const criarPlayer = async () => {
    if (playerRef.current || criandoRef.current) return
    criandoRef.current = true
    setErro('')
    setCarregando(true)
    try {
      await carregarYoutubeApi()
      if (!vivoRef.current) return
      const YT = window.YT
      if (!YT || !YT.Player) throw new Error('YouTube API indisponível')
      if (playerRef.current) return
      // O player cria/substitui o próprio nó; mantê-lo fora da árvore do React.
      let host = hostCriadoRef.current
      if (!host || !host.isConnected) {
        host = document.createElement('div')
        host.className = 'radio-yt-host'
        host.setAttribute('aria-hidden', 'true')
        document.body.appendChild(host)
        hostCriadoRef.current = host
      }
      playerRef.current = new YT.Player(host, {
        width: '2',
        height: '2',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (!vivoRef.current) return
            playerProntoRef.current = true
            try {
              e.target.setVolume(Math.max(0, Math.min(100, Math.round(volumeRef.current))))
              if (mudoRef.current) e.target.mute()
              else e.target.unMute()
            } catch {
              /* ignora */
            }
            if (!aTocarRef.current) {
              setCarregando(false)
              return
            }
            sincronizarRef.current?.(true)
            try {
              e.target.playVideo()
            } catch {
              /* ignora */
            }
          },
          onStateChange: (e) => {
            if (!vivoRef.current) return
            if (e.data === 1) {
              carregandoRef.current = false
              setCarregando(false)
              setErro('')
            } else if (e.data === 3 || e.data === -1) {
              carregandoRef.current = true
              if (aTocarRef.current) setCarregando(true)
            } else if (e.data === 2) {
              carregandoRef.current = false
              setCarregando(false)
            } else if (e.data === 0) {
              carregandoRef.current = true
              if (aTocarRef.current) {
                setCarregando(true)
                setTimeout(() => {
                  if (aTocarRef.current) sincronizarRef.current?.(true)
                }, 350)
              }
            }
          },
          onError: () => {
            if (!vivoRef.current) return
            carregandoRef.current = false
            setCarregando(false)
            setErro('Não foi possível tocar esta faixa agora. Tenta outra estação ou volta a carregar.')
          },
        },
      })
    } catch {
      if (!vivoRef.current) return
      aTocarRef.current = false
      setATocar(false)
      setCarregando(false)
      setErro('Não foi possível ligar à Rádio Locaus agora.')
      marcarParado()
    } finally {
      criandoRef.current = false
    }
  }

  const alternar = () => {
    if (aTocarRef.current) {
      aTocarRef.current = false
      setATocar(false)
      setCarregando(false)
      carregandoRef.current = false
      try {
        playerRef.current?.pauseVideo?.()
      } catch {
        /* ignora */
      }
      marcarParado()
      return
    }
    aTocarRef.current = true
    setATocar(true)
    setIniciada(true)
    setErro('')
    setAgora(Date.now())
    try {
      pararYoutube()
    } catch {
      /* ignora */
    }
    try {
      window.dispatchEvent(new Event('locaus:cartas-parar'))
    } catch {
      /* ignora */
    }
    marcarTocando()
    if (playerRef.current && playerProntoRef.current) {
      sincronizarRef.current?.(true)
      try {
        playerRef.current.playVideo?.()
      } catch {
        /* ignora */
      }
    } else {
      criarPlayer()
    }
  }

  const desligar = () => {
    aTocarRef.current = false
    setATocar(false)
    setIniciada(false)
    setCarregando(false)
    carregandoRef.current = false
    setErro('')
    try {
      playerRef.current?.pauseVideo?.()
    } catch {
      /* ignora */
    }
    marcarParado()
  }

  const escolherEstacao = (id) => {
    if (!RADIO_ESTACOES.some((e) => e.id === id)) return
    estacaoRef.current = id
    setEstacaoId(id)
    setAgora(Date.now())
    setErro('')
    try {
      localStorage.setItem(CHAVE_ESTACAO, id)
    } catch {
      /* sem armazenamento */
    }
    if (aTocarRef.current && playerProntoRef.current) sincronizarRef.current?.(true)
  }

  const mudarVolume = (v) => {
    const n = Math.max(0, Math.min(100, Math.round(Number(v) || 0)))
    volumeRef.current = n
    setVolume(n)
    if (mudoRef.current && n > 0) {
      mudoRef.current = false
      setMudo(false)
    }
    try {
      localStorage.setItem(CHAVE_VOLUME, String(n))
    } catch {
      /* sem armazenamento */
    }
    aplicarVolumeRef.current?.()
  }

  const alternarMudo = () => {
    const novo = !mudoRef.current
    mudoRef.current = novo
    setMudo(novo)
    if (!novo && volumeRef.current === 0) {
      volumeRef.current = 60
      setVolume(60)
    }
    aplicarVolumeRef.current?.()
  }

  /* relógio local: só atualiza a barra/faixa; não faz pedidos */
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  /* correção ligeira de dessincronização (sem rede, só se estiver a tocar) */
  useEffect(() => {
    if (!aTocar) return undefined
    const t = setInterval(() => {
      if (aTocarRef.current) sincronizarRef.current?.(false)
    }, 3000)
    return () => clearInterval(t)
  }, [aTocar])

  /* quando uma carta com música começa, a rádio pára (só um som de cada vez) */
  useEffect(() => {
    const aoCarta = () => {
      if (!aTocarRef.current) return
      aTocarRef.current = false
      setATocar(false)
      carregandoRef.current = false
      setCarregando(false)
      try {
        playerRef.current?.pauseVideo?.()
      } catch {
        /* ignora */
      }
      marcarParado()
    }
    window.addEventListener('locaus:carta-audio', aoCarta)
    return () => window.removeEventListener('locaus:carta-audio', aoCarta)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    vivoRef.current = true
    return () => {
      vivoRef.current = false
      aTocarRef.current = false
      marcarParado()
      try {
        const p = playerRef.current
        const ifr = p?.getIframe?.()
        p?.destroy?.()
        if (ifr && ifr.parentNode) ifr.parentNode.removeChild(ifr)
      } catch {
        /* ignora */
      }
      try {
        if (hostCriadoRef.current && hostCriadoRef.current.parentNode) {
          hostCriadoRef.current.parentNode.removeChild(hostCriadoRef.current)
        }
      } catch {
        /* ignora */
      }
      hostCriadoRef.current = null
      playerRef.current = null
      playerProntoRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const valor = useMemo(
    () => ({
      estacaoId,
      estacao: estado?.estacao || RADIO_ESTACOES[0],
      estado,
      aTocar,
      iniciada,
      carregando,
      erro,
      volume,
      mudo,
      alternar,
      desligar,
      escolherEstacao,
      mudarVolume,
      alternarMudo,
    }),
    // as funções usam refs estáveis; atualizam com os estados acima
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estacaoId, estado, aTocar, iniciada, carregando, erro, volume, mudo],
  )

  return <RadioContext.Provider value={valor}>{children}</RadioContext.Provider>
}
