import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { RADIO_ESTACOES, estadoRadio } from '../data/radioLocaus'
import { pararYoutube, carregarYoutubeApi } from '../lib/youtubeAudio'
import { videoComecou, videoParou } from '../lib/musicaPerfil'

const CHAVE_ESTACAO = 'locaus:radio:estacao'
const CHAVE_VOLUME = 'locaus:radio:volume'
const STREAM = (id) => `/api/musica/stream/${encodeURIComponent(id)}`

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

   Usa um <audio> nativo com o proxy /api/musica/stream/<id>
   (o mesmo das músicas de perfil) e a Media Session API, para a
   emissão continuar em segundo plano e aparecer nas notificações
   do telemóvel (PWA ou site). Se o proxy falhar, cai para o
   leitor do YouTube para a rádio não ficar sem som.
   O player fica fora das páginas para continuar entre rotas.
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

  const audioRef = useRef(null)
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
  const faixaYtRef = useRef(null)
  const pendenteRef = useRef(0)
  const carregandoRef = useRef(false)
  const pausandoRef = useRef(false)
  const modoYoutubeRef = useRef(false)
  const contouVideoRef = useRef(false)
  const metaKeyRef = useRef('')
  const iniciadaRef = useRef(false)
  const tentativaErroRef = useRef(0)
  const antecipadaRef = useRef(null)
  const prefetchRef = useRef('')
  const sincronizarRef = useRef(null)
  const aplicarVolumeRef = useRef(null)
  const atualizarMediaRef = useRef(null)
  const alternarRef = useRef(null)
  const desligarRef = useRef(null)
  const reconciliarRef = useRef(null)

  estacaoRef.current = estacaoId
  volumeRef.current = volume
  mudoRef.current = mudo

  const estado = useMemo(() => estadoRadio(estacaoId, agora), [estacaoId, agora])

  const marcarTocando = () => {
    if (contouVideoRef.current) return
    contouVideoRef.current = true
    try {
      if (typeof window !== 'undefined') window.__locausRadioTocando = true
    } catch {
      /* ignora */
    }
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
      if (typeof window !== 'undefined') window.__locausRadioTocando = false
    } catch {
      /* ignora */
    }
    try {
      videoParou()
    } catch {
      /* ignora */
    }
  }

  const aplicarVolume = () => {
    const n = Math.max(0, Math.min(1, (Number(volumeRef.current) || 0) / 100))
    const audio = audioRef.current
    if (audio) {
      try {
        audio.volume = n
        audio.muted = Boolean(mudoRef.current)
      } catch {
        /* ignora */
      }
    }
    const p = playerRef.current
    if (p && playerProntoRef.current) {
      try {
        p.setVolume(Math.round(n * 100))
        if (mudoRef.current) p.mute()
        else p.unMute()
      } catch {
        /* player ainda não pronto */
      }
    }
  }
  aplicarVolumeRef.current = aplicarVolume

  /* O browser recusou retomar (ex.: política de autoplay): o UI passa a
     mostrar o estado real, em vez de fingir que está a tocar. */
  const marcarPausaReal = () => {
    if (!aTocarRef.current) return
    aTocarRef.current = false
    setATocar(false)
    carregandoRef.current = false
    setCarregando(false)
    marcarParado()
    atualizarMediaRef.current?.()
  }

  /* Tenta tocar o <audio> e trata a promessa para não deixar o botão
     "a tocar" quando o sistema recusou (ex.: iOS depois de segundo plano). */
  const tentarTocarAudio = (audio) => {
    if (!audio) return null
    try {
      const p = audio.play()
      if (p && typeof p.catch === 'function') {
        p.catch((e) => {
          if (!aTocarRef.current || modoYoutubeRef.current) return
          const nome = e && e.name
          if (nome === 'AbortError') return
          if (nome === 'NotAllowedError' || nome === 'SecurityError') {
            marcarPausaReal()
          }
        })
      }
      return p
    } catch (e) {
      const nome = e && e.name
      if (nome === 'NotAllowedError' || nome === 'SecurityError') marcarPausaReal()
      return null
    }
  }

  /* ---------- Media Session: notificação / ecrã bloqueado ---------- */
  const atualizarMediaSession = () => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    try {
      if (!iniciadaRef.current) {
        if (metaKeyRef.current) {
          metaKeyRef.current = ''
          navigator.mediaSession.metadata = null
          navigator.mediaSession.playbackState = 'none'
        }
        return
      }
      const est = estadoRadio(estacaoRef.current, Date.now())
      if (!est) return
      const estacao = est.estacao
      let faixa = est.faixa
      let duracao = Math.max(1, Number(est.duracao) || 1)
      let posicao = Math.max(0, Number(est.offset) || 0)

      /* Mostra o que está mesmo carregado no motor (importante quando a
         faixa seguinte já arrancou uns ms antes do relógio mudar de faixa). */
      const ytAtual = (modoYoutubeRef.current ? faixaYtRef.current : faixaRef.current) || ''
      if (ytAtual) {
        const idx = (estacao.faixas || []).findIndex((f) => f.yt === ytAtual)
        if (idx >= 0) {
          faixa = estacao.faixas[idx]
          duracao = Math.max(1, Number(faixa.duracao) || 1)
          if (idx !== est.indice) posicao = 0
        }
      }
      const audio = audioRef.current
      if (
        audio &&
        !modoYoutubeRef.current &&
        faixaRef.current === faixa.yt &&
        Number.isFinite(audio.currentTime)
      ) {
        posicao = Math.max(0, audio.currentTime)
        if (Number.isFinite(audio.duration) && audio.duration > 1) duracao = audio.duration
      }
      const chave = `${estacao.id}|${faixa.yt}`
      if (metaKeyRef.current !== chave && typeof MediaMetadata !== 'undefined') {
        metaKeyRef.current = chave
        const logo = new URL(estacao.logo, window.location.origin).href
        const tipo = /\.svg(?:\?|$)/i.test(estacao.logo)
          ? 'image/svg+xml'
          : /\.webp(?:\?|$)/i.test(estacao.logo)
            ? 'image/webp'
            : 'image/png'
        const artwork = [{ src: logo, sizes: '512x512', type: tipo }]
        // Fallback PNG para sistemas que não mostram SVG/WebP na notificação
        if (tipo !== 'image/png') {
          artwork.push({
            src: new URL('/icon-512.png?v=4', window.location.origin).href,
            sizes: '512x512',
            type: 'image/png',
          })
        }
        navigator.mediaSession.metadata = new MediaMetadata({
          title: faixa.titulo,
          artist: faixa.artista,
          album: `Rádio Locaus · ${estacao.nome}`,
          artwork,
        })
      }
      navigator.mediaSession.playbackState = aTocarRef.current ? 'playing' : 'paused'
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        const dur = Math.max(1, duracao)
        const pos = Math.max(0, Math.min(dur, posicao))
        try {
          navigator.mediaSession.setPositionState({
            duration: dur,
            playbackRate: 1,
            position: pos,
          })
        } catch {
          /* posição não suportada */
        }
      }
    } catch {
      /* Media Session indisponível */
    }
  }
  atualizarMediaRef.current = atualizarMediaSession

  /* ---------- YouTube (fallback quando o proxy não responde) ---------- */
  const sincronizarYoutube = (forcar = false) => {
    const p = playerRef.current
    if (!p || !playerProntoRef.current) return
    const est = estadoRadio(estacaoRef.current, Date.now())
    if (!est) return
    const faixa = est.faixa
    const desejado = Math.max(0, est.offset)
    if (forcar || faixaYtRef.current !== faixa.yt) {
      faixaYtRef.current = faixa.yt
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

  const criarYoutubePlayer = async () => {
    if (playerRef.current || criandoRef.current) return
    criandoRef.current = true
    carregandoRef.current = true
    setCarregando(true)
    setErro('')
    try {
      await carregarYoutubeApi()
      if (!vivoRef.current) return
      const YT = window.YT
      if (!YT || !YT.Player) throw new Error('YouTube API indisponível')
      if (playerRef.current) return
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
              const n = Math.max(0, Math.min(1, (Number(volumeRef.current) || 0) / 100))
              e.target.setVolume(Math.round(n * 100))
              if (mudoRef.current) e.target.mute()
              else e.target.unMute()
            } catch {
              /* ignora */
            }
            if (!aTocarRef.current) {
              setCarregando(false)
              return
            }
            sincronizarYoutube(true)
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
            aTocarRef.current = false
            setATocar(false)
            marcarParado()
            atualizarMediaRef.current?.()
            setErro('Não foi possível tocar esta faixa agora. Tenta outra estação ou volta a carregar.')
          },
        },
      })
    } catch {
      if (!vivoRef.current) return
      aTocarRef.current = false
      setATocar(false)
      carregandoRef.current = false
      setCarregando(false)
      setErro('Não foi possível ligar à Rádio Locaus agora.')
      marcarParado()
    } finally {
      criandoRef.current = false
    }
  }

  /* ---------- áudio nativo (modo normal) ---------- */
  const passarParaYoutube = () => {
    if (modoYoutubeRef.current) return
    modoYoutubeRef.current = true
    const audio = audioRef.current
    if (audio) {
      try {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      } catch {
        /* ignora */
      }
    }
    carregandoRef.current = true
    setCarregando(true)
    setErro('')
    if (playerRef.current && playerProntoRef.current) {
      sincronizarYoutube(true)
      try {
        playerRef.current.playVideo?.()
      } catch {
        /* ignora */
      }
    } else {
      criarYoutubePlayer()
    }
  }

  const sincronizar = (forcar = false) => {
    if (modoYoutubeRef.current) {
      sincronizarYoutube(forcar)
      return
    }
    const audio = audioRef.current
    if (!audio) return
    const est = estadoRadio(estacaoRef.current, Date.now())
    if (!est) return
    const faixa = est.faixa
    const desejado = Math.max(0, est.offset)

    /* Transição antecipada: o ficheiro anterior acabou uns ms antes do
       relógio e já arrancámos com a faixa seguinte para não haver pausa. */
    if (forcar) antecipadaRef.current = null
    const antecipada = antecipadaRef.current
    if (antecipada) {
      if (faixa.yt === antecipada.para) {
        antecipadaRef.current = null
      } else if (faixa.yt === antecipada.de && faixaRef.current === antecipada.para) {
        if (aTocarRef.current && audio.paused && !audio.ended) tentarTocarAudio(audio)
        return
      } else {
        antecipadaRef.current = null
      }
    }

    if (forcar || faixaRef.current !== faixa.yt) {
      antecipadaRef.current = null
      tentativaErroRef.current = 0
      faixaRef.current = faixa.yt
      pendenteRef.current = desejado
      carregandoRef.current = true
      setCarregando(true)
      try {
        audio.src = STREAM(faixa.yt)
        audio.load()
      } catch {
        /* ignora */
      }
      aplicarVolumeRef.current?.()
      atualizarMediaRef.current?.()
      if (aTocarRef.current) tentarTocarAudio(audio)
      return
    }
    if (!aTocarRef.current) return
    try {
      if (audio.readyState >= 1 && Math.abs(audio.currentTime - desejado) > 3.5) {
        audio.currentTime = desejado
      }
      if (audio.paused && !audio.ended) tentarTocarAudio(audio)
    } catch {
      /* ignora */
    }
    if (aTocarRef.current) prefetcharSeguinte()
  }
  sincronizarRef.current = sincronizar

  /* eventos do <audio> */
  const aoAudioMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    const desejado = Number(pendenteRef.current) || 0
    if (desejado > 0 && Number.isFinite(audio.duration)) {
      pendenteRef.current = 0
      try {
        audio.currentTime = Math.min(Math.max(0, desejado), Math.max(0, audio.duration - 0.15))
      } catch {
        /* ignora */
      }
    }
  }

  /* Pede já ao servidor a resolução da faixa seguinte (só 2 bytes) para
     a transição ser rápida, mesmo quando o telemóvel está em segundo plano. */
  const prefetcharSeguinte = () => {
    const est = estadoRadio(estacaoRef.current, Date.now())
    if (!est) return
    const faixas = est.estacao?.faixas || []
    if (!faixas.length) return
    const proxima = faixas[(est.indice + 1) % faixas.length]
    if (!proxima || !proxima.yt || proxima.yt === faixaRef.current) return
    if (prefetchRef.current === proxima.yt) return
    prefetchRef.current = proxima.yt
    try {
      fetch(STREAM(proxima.yt), {
        headers: { Range: 'bytes=0-1' },
        cache: 'no-store',
      })
        .then((r) => r.arrayBuffer())
        .catch(() => {})
    } catch {
      /* ignora */
    }
  }

  const aoAudioPlaying = () => {
    tentativaErroRef.current = 0
    carregandoRef.current = false
    setCarregando(false)
    setErro('')
    prefetcharSeguinte()
    atualizarMediaRef.current?.()
  }

  const aoAudioWaiting = () => {
    if (!aTocarRef.current) return
    carregandoRef.current = true
    setCarregando(true)
  }

  const aoAudioPause = () => {
    if (pausandoRef.current) return
    if (modoYoutubeRef.current) return
    if (!aTocarRef.current) return
    if (carregandoRef.current) return
    const audio = audioRef.current
    /* No fim da faixa o browser dispara "pause" imediatamente antes de
       "ended" (com ended=true); quem trata é o aoAudioEnded. */
    if (!audio || audio.ended) return
    /* Em segundo plano o sistema pode pausar/interromper o áudio; não
       lutamos contra o botão de pausa do sistema e reconciliamos ao voltar. */
    if (typeof document !== 'undefined' && document.hidden) return
    marcarPausaReal()
  }

  const aoAudioEnded = () => {
    if (!aTocarRef.current || modoYoutubeRef.current) return
    const audio = audioRef.current
    if (!audio) return
    carregandoRef.current = true
    setCarregando(true)

    /* Normalmente o fim do ficheiro coincide com o fim da faixa no relógio.
       Se o ficheiro real for uns ms mais curto, arranca já a faixa seguinte
       (sem setTimeout, que o iOS pode suspender em segundo plano); quando o
       relógio chegar à faixa, o offset já está sincronizado. */
    const est = estadoRadio(estacaoRef.current, Date.now())
    const restanteRelogio = est ? est.duracao - est.offset : 999
    if (est && faixaRef.current === est.faixa.yt && restanteRelogio >= 0 && restanteRelogio <= 3) {
      const faixas = est.estacao?.faixas || []
      const proxima = faixas.length ? faixas[(est.indice + 1) % faixas.length] : null
      if (proxima && proxima.yt && proxima.yt !== est.faixa.yt) {
        antecipadaRef.current = { de: est.faixa.yt, para: proxima.yt }
        tentativaErroRef.current = 0
        faixaRef.current = proxima.yt
        pendenteRef.current = 0
        try {
          audio.src = STREAM(proxima.yt)
          audio.load()
          aplicarVolumeRef.current?.()
        } catch {
          /* ignora */
        }
        if (aTocarRef.current) tentarTocarAudio(audio)
        atualizarMediaRef.current?.()
        setTimeout(
          () => {
            if (aTocarRef.current) prefetcharSeguinte()
          },
          Math.max(150, Math.round(restanteRelogio * 1000) + 150),
        )
        return
      }
    }
    if (est) sincronizarRef.current?.(true)
  }

  const aoAudioError = () => {
    const audio = audioRef.current
    if (!audio || !audio.getAttribute('src')) return
    if (modoYoutubeRef.current) return
    if (!aTocarRef.current) {
      carregandoRef.current = false
      setCarregando(false)
      return
    }
    const codigo = Number(audio.error && audio.error.code) || 0
    /* Falha transitória de rede/decodificação: tenta mais uma vez no áudio
       nativo antes de cair para o YouTube (que não toca em segundo plano no iOS). */
    if ((codigo === 2 || codigo === 3) && tentativaErroRef.current < 1) {
      tentativaErroRef.current += 1
      carregandoRef.current = true
      setCarregando(true)
      setTimeout(() => {
        if (!aTocarRef.current || modoYoutubeRef.current) return
        antecipadaRef.current = null
        sincronizarRef.current?.(true)
      }, 350)
      return
    }
    passarParaYoutube()
  }

  const alternar = () => {
    if (aTocarRef.current) {
      aTocarRef.current = false
      antecipadaRef.current = null
      setATocar(false)
      setCarregando(false)
      carregandoRef.current = false
      pausandoRef.current = true
      try {
        audioRef.current?.pause?.()
      } catch {
        /* ignora */
      }
      try {
        playerRef.current?.pauseVideo?.()
      } catch {
        /* ignora */
      }
      setTimeout(() => {
        pausandoRef.current = false
      }, 80)
      marcarParado()
      atualizarMediaRef.current?.()
      return
    }
    aTocarRef.current = true
    iniciadaRef.current = true
    antecipadaRef.current = null
    tentativaErroRef.current = 0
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
    if (modoYoutubeRef.current) {
      if (playerRef.current && playerProntoRef.current) {
        sincronizarYoutube(true)
        try {
          playerRef.current.playVideo?.()
        } catch {
          /* ignora */
        }
      } else {
        criarYoutubePlayer()
      }
    } else {
      const audio = audioRef.current
      const estAtual = estadoRadio(estacaoRef.current, Date.now())
      const podeRetomar = Boolean(
        audio &&
          estAtual &&
          faixaRef.current === estAtual.faixa.yt &&
          audio.getAttribute('src') &&
          !audio.error &&
          !audio.ended &&
          audio.readyState >= 1,
      )
      if (podeRetomar && audio) {
        /* Pausa curta: retoma o mesmo <audio> (sem novo load), já no ponto
           em direto da emissão. No iOS mantém a autorização de reprodução. */
        pendenteRef.current = 0
        try {
          let alvo = Math.max(0, estAtual.offset)
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            alvo = Math.min(alvo, Math.max(0, audio.duration - 0.15))
          }
          if (Math.abs(audio.currentTime - alvo) > 0.35) audio.currentTime = alvo
        } catch {
          /* ignora */
        }
        if (audio.readyState < 3) {
          carregandoRef.current = true
          setCarregando(true)
        } else {
          carregandoRef.current = false
          setCarregando(false)
        }
        tentarTocarAudio(audio)
      } else {
        sincronizar(true)
      }
    }
    atualizarMediaRef.current?.()
  }
  alternarRef.current = alternar

  const desligar = () => {
    aTocarRef.current = false
    iniciadaRef.current = false
    antecipadaRef.current = null
    tentativaErroRef.current = 0
    prefetchRef.current = ''
    faixaRef.current = null
    pendenteRef.current = 0
    setATocar(false)
    setIniciada(false)
    setCarregando(false)
    carregandoRef.current = false
    setErro('')
    pausandoRef.current = true
    const audio = audioRef.current
    if (audio) {
      try {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      } catch {
        /* ignora */
      }
    }
    try {
      playerRef.current?.pauseVideo?.()
    } catch {
      /* ignora */
    }
    setTimeout(() => {
      pausandoRef.current = false
    }, 80)
    marcarParado()
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = null
        navigator.mediaSession.playbackState = 'none'
      } catch {
        /* ignora */
      }
    }
    metaKeyRef.current = ''
  }
  desligarRef.current = desligar

  const escolherEstacao = (id) => {
    if (!RADIO_ESTACOES.some((e) => e.id === id)) return
    estacaoRef.current = id
    antecipadaRef.current = null
    tentativaErroRef.current = 0
    setEstacaoId(id)
    setAgora(Date.now())
    setErro('')
    try {
      localStorage.setItem(CHAVE_ESTACAO, id)
    } catch {
      /* sem armazenamento */
    }
    if (aTocarRef.current) sincronizarRef.current?.(true)
    atualizarMediaRef.current?.()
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

  /* Ao voltar ao PWA/site (ou depois de uma interrupção em segundo plano),
     acerta o relógio da UI, a faixa/offset e retoma só se o utilizador
     ainda queria estar a ouvir. */
  const reconciliarAoVoltar = () => {
    if (typeof document !== 'undefined' && document.hidden) return
    setAgora(Date.now())
    const audio = audioRef.current
    if (!audio) return
    if (!aTocarRef.current) {
      atualizarMediaRef.current?.()
      return
    }
    if (modoYoutubeRef.current) {
      if (playerRef.current && playerProntoRef.current) {
        sincronizarYoutube(true)
        try {
          playerRef.current.playVideo?.()
        } catch {
          /* ignora */
        }
      } else if (!criandoRef.current) {
        criarYoutubePlayer()
      }
      atualizarMediaRef.current?.()
      return
    }
    const est = estadoRadio(estacaoRef.current, Date.now())
    if (!est) return
    if (audio.error || !audio.getAttribute('src')) {
      antecipadaRef.current = null
      tentativaErroRef.current = 0
      sincronizarRef.current?.(true)
      return
    }
    const antecipada = antecipadaRef.current
    const antecipadaATocar =
      antecipada && antecipada.de === est.faixa.yt && faixaRef.current === antecipada.para
    if (!antecipadaATocar && faixaRef.current !== est.faixa.yt) {
      antecipadaRef.current = null
      tentativaErroRef.current = 0
      sincronizarRef.current?.(true)
      return
    }
    if (antecipadaATocar) {
      if (audio.paused && !audio.ended) tentarTocarAudio(audio)
      atualizarMediaRef.current?.()
      return
    }
    if (audio.paused || audio.ended) {
      if (audio.readyState < 1) {
        sincronizarRef.current?.(true)
        return
      }
      const desejado = Math.max(0, est.offset)
      try {
        if (Number.isFinite(audio.duration)) {
          const alvo = Math.min(desejado, Math.max(0, audio.duration - 0.15))
          if (Math.abs(audio.currentTime - alvo) > 2.5) audio.currentTime = alvo
        }
      } catch {
        /* ignora */
      }
      tentarTocarAudio(audio)
      atualizarMediaRef.current?.()
      return
    }
    if (audio.readyState >= 3) {
      carregandoRef.current = false
      setCarregando(false)
    }
    if (!audio.error) setErro('')
    sincronizarRef.current?.(false)
    atualizarMediaRef.current?.()
  }
  reconciliarRef.current = reconciliarAoVoltar

  /* Outro leitor (ex.: música do perfil) pode pedir para a rádio parar
     antes de começar, para nunca haver dois sons ao mesmo tempo. */
  useEffect(() => {
    const aoPausarPedido = () => {
      if (aTocarRef.current) alternarRef.current?.()
    }
    window.addEventListener('locaus:radio-pausar', aoPausarPedido)
    return () => window.removeEventListener('locaus:radio-pausar', aoPausarPedido)
  }, [])

  /* Media Session: botões play/pause/parar no sistema/notificação */
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return undefined
    const acoes = [
      ['play', () => { if (!aTocarRef.current) alternarRef.current?.() }],
      ['pause', () => { if (aTocarRef.current) alternarRef.current?.() }],
      ['stop', () => desligarRef.current?.()],
    ]
    for (const [nome, fn] of acoes) {
      try {
        navigator.mediaSession.setActionHandler(nome, fn)
      } catch {
        /* ação não suportada */
      }
    }
    return () => {
      for (const [nome] of acoes) {
        try {
          navigator.mediaSession.setActionHandler(nome, null)
        } catch {
          /* ignora */
        }
      }
    }
  }, [])

  /* Ao voltar do ecrã principal/app switcher (iOS/Android): reconciliar
     estado do áudio e da notificação sem recarregar a página nem parar o som. */
  useEffect(() => {
    const aoVoltar = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      reconciliarRef.current?.()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    document.addEventListener('resume', aoVoltar)
    window.addEventListener('focus', aoVoltar)
    window.addEventListener('pageshow', aoVoltar)
    window.addEventListener('online', aoVoltar)
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      document.removeEventListener('resume', aoVoltar)
      window.removeEventListener('focus', aoVoltar)
      window.removeEventListener('pageshow', aoVoltar)
      window.removeEventListener('online', aoVoltar)
    }
  }, [])

  /* relógio local: só atualiza a barra/faixa; não faz pedidos */
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  /* mantém a barra e a notificação sincronizadas sem pedidos */
  useEffect(() => {
    if (iniciada) atualizarMediaRef.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agora, estacaoId, aTocar, iniciada])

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
      antecipadaRef.current = null
      setATocar(false)
      carregandoRef.current = false
      setCarregando(false)
      pausandoRef.current = true
      try {
        audioRef.current?.pause?.()
      } catch {
        /* ignora */
      }
      try {
        playerRef.current?.pauseVideo?.()
      } catch {
        /* ignora */
      }
      setTimeout(() => {
        pausandoRef.current = false
      }, 80)
      marcarParado()
      atualizarMediaRef.current?.()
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
      iniciadaRef.current = false
      antecipadaRef.current = null
      marcarParado()
      try {
        const a = audioRef.current
        if (a) {
          a.pause()
          a.removeAttribute('src')
          a.load()
        }
      } catch {
        /* ignora */
      }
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

  return (
    <RadioContext.Provider value={valor}>
      <audio
        ref={audioRef}
        preload="auto"
        playsInline
        className="radio-audio-engine"
        aria-hidden="true"
        onLoadedMetadata={aoAudioMetadata}
        onCanPlay={aoAudioMetadata}
        onPlaying={aoAudioPlaying}
        onWaiting={aoAudioWaiting}
        onPause={aoAudioPause}
        onEnded={aoAudioEnded}
        onError={aoAudioError}
      />
      {children}
    </RadioContext.Provider>
  )
}
