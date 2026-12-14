import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Music2, Pause, Play } from 'lucide-react'
import { tocarYoutube, pararYoutube } from '../lib/youtubeAudio'

/* ============================================================
   CARTAS COM MÚSICA — Supra / Underground / Niko
   · Desktop: trecho toca no hover, legenda por baixo
   · Telemóvel: botão play/pause por baixo da carta
   · Marca de água do membro só num halo à volta do rato
   ============================================================ */

/* Só estas cartas mostram a etiqueta "novo". */
export const CARTAS_NOVAS = new Set(['ferrari', 'gta5g', 'brilho'])

/* Estrelinhas da carta Brilho — posições, cores, tamanhos e tempos
   diferentes para piscarem de forma irregular. */
const ESTRELAS_BRILHO = [
  { x: 9, y: 13, s: 3, d: 3.1, t: 0.2, c: '#ffffff' },
  { x: 22, y: 8, s: 2, d: 4.4, t: 1.7, c: '#ffe9a8' },
  { x: 38, y: 16, s: 4, d: 3.8, t: 0.9, c: '#ffffff' },
  { x: 55, y: 9, s: 2, d: 4.9, t: 2.4, c: '#bfe3ff' },
  { x: 71, y: 14, s: 3, d: 3.4, t: 1.1, c: '#ffffff' },
  { x: 86, y: 10, s: 2, d: 4.1, t: 3.2, c: '#ffd6ef' },
  { x: 14, y: 29, s: 2, d: 4.7, t: 2.8, c: '#ffe9a8' },
  { x: 31, y: 34, s: 3, d: 3.6, t: 0.4, c: '#ffffff' },
  { x: 48, y: 27, s: 2, d: 5.1, t: 1.9, c: '#ffd6ef' },
  { x: 64, y: 33, s: 4, d: 3.2, t: 3.6, c: '#ffffff' },
  { x: 81, y: 28, s: 2, d: 4.3, t: 0.7, c: '#ffe9a8' },
  { x: 92, y: 39, s: 3, d: 3.9, t: 2.2, c: '#bfe3ff' },
  { x: 7, y: 50, s: 2, d: 4.6, t: 3.9, c: '#ffffff' },
  { x: 24, y: 47, s: 4, d: 3.5, t: 1.4, c: '#ffe9a8' },
  { x: 42, y: 53, s: 2, d: 5.2, t: 0.3, c: '#ffffff' },
  { x: 58, y: 45, s: 3, d: 4.2, t: 2.9, c: '#ffd6ef' },
  { x: 76, y: 52, s: 2, d: 3.7, t: 1.2, c: '#ffffff' },
  { x: 89, y: 47, s: 4, d: 4.8, t: 3.4, c: '#bfe3ff' },
  { x: 17, y: 66, s: 3, d: 3.3, t: 0.8, c: '#ffe9a8' },
  { x: 35, y: 71, s: 2, d: 4.5, t: 2.6, c: '#ffffff' },
  { x: 52, y: 63, s: 4, d: 3.9, t: 1.6, c: '#ffd6ef' },
  { x: 67, y: 69, s: 2, d: 5.0, t: 0.5, c: '#ffffff' },
  { x: 83, y: 64, s: 3, d: 4.0, t: 3.1, c: '#ffe9a8' },
  { x: 12, y: 84, s: 2, d: 4.4, t: 2.0, c: '#bfe3ff' },
  { x: 29, y: 89, s: 3, d: 3.8, t: 1.3, c: '#ffffff' },
  { x: 46, y: 82, s: 2, d: 4.9, t: 3.7, c: '#ffe9a8' },
  { x: 62, y: 88, s: 4, d: 3.4, t: 0.6, c: '#ffffff' },
  { x: 79, y: 83, s: 2, d: 5.2, t: 2.7, c: '#ffd6ef' },
  { x: 91, y: 90, s: 3, d: 4.1, t: 1.8, c: '#ffffff' },
]

/* Estrelinhas da Ferrari — pretas e vermelhas, a piscar. */
const ESTRELAS_FERRARI = [
  { x: 11, y: 12, s: 3, d: 3.4, t: 0.3, c: '#050202' },
  { x: 26, y: 8, s: 2, d: 4.6, t: 1.9, c: '#ef4444' },
  { x: 41, y: 17, s: 4, d: 3.8, t: 0.8, c: '#7f1d1d' },
  { x: 58, y: 10, s: 2, d: 5.0, t: 2.7, c: '#ff4d4d' },
  { x: 74, y: 15, s: 3, d: 3.5, t: 1.2, c: '#050202' },
  { x: 89, y: 11, s: 2, d: 4.2, t: 3.3, c: '#ef4444' },
  { x: 16, y: 30, s: 2, d: 4.8, t: 2.5, c: '#7f1d1d' },
  { x: 33, y: 35, s: 3, d: 3.6, t: 0.5, c: '#050202' },
  { x: 49, y: 27, s: 2, d: 5.2, t: 1.7, c: '#ff4d4d' },
  { x: 66, y: 33, s: 4, d: 3.3, t: 3.7, c: '#ef4444' },
  { x: 82, y: 29, s: 2, d: 4.4, t: 0.9, c: '#050202' },
  { x: 93, y: 40, s: 3, d: 3.9, t: 2.2, c: '#7f1d1d' },
  { x: 8, y: 51, s: 2, d: 4.7, t: 3.8, c: '#ef4444' },
  { x: 25, y: 48, s: 4, d: 3.5, t: 1.4, c: '#050202' },
  { x: 43, y: 54, s: 2, d: 5.1, t: 0.4, c: '#ff4d4d' },
  { x: 59, y: 46, s: 3, d: 4.1, t: 2.8, c: '#7f1d1d' },
  { x: 77, y: 53, s: 2, d: 3.7, t: 1.1, c: '#050202' },
  { x: 90, y: 48, s: 4, d: 4.9, t: 3.5, c: '#ef4444' },
  { x: 18, y: 67, s: 3, d: 3.2, t: 0.7, c: '#ff4d4d' },
  { x: 36, y: 72, s: 2, d: 4.5, t: 2.4, c: '#050202' },
  { x: 53, y: 64, s: 4, d: 3.8, t: 1.6, c: '#7f1d1d' },
  { x: 68, y: 70, s: 2, d: 5.0, t: 0.6, c: '#ef4444' },
  { x: 84, y: 65, s: 3, d: 4.0, t: 3.1, c: '#050202' },
  { x: 13, y: 85, s: 2, d: 4.3, t: 2.0, c: '#ff4d4d' },
  { x: 30, y: 90, s: 3, d: 3.9, t: 1.3, c: '#7f1d1d' },
  { x: 47, y: 83, s: 2, d: 4.8, t: 3.6, c: '#050202' },
  { x: 63, y: 89, s: 4, d: 3.4, t: 0.8, c: '#ef4444' },
  { x: 80, y: 84, s: 2, d: 5.1, t: 2.6, c: '#ff4d4d' },
  { x: 92, y: 91, s: 3, d: 4.0, t: 1.9, c: '#050202' },
]

export const MUSICAS_CARTAS = {
  supra: {
    imagem: '/cartas/supra.jpg',
    musica: '/cartas/musica-supra.mp3',
    cancao: 'GTA V — Main Theme',
    titulo: 'SUPRA',
    kicker: '2 FAST · 2 FURIOUS',
    rodape: 'TOKYO DRIFT',
  },
  nfs: {
    imagem: '/cartas/nfs.jpg',
    musica: '/cartas/musica-nfs.mp3',
    cancao: 'GTA IV — Theme',
    titulo: 'UNDERGROUND',
    kicker: 'NEED FOR SPEED',
    rodape: 'STREET RACING',
  },
  niko: {
    imagem: '/cartas/Niko.jpg',
    musica: '/cartas/musica-niko.mp3',
    cancao: 'Soviet Connection',
    titulo: 'NIKO',
    kicker: 'AFTER HOURS',
    rodape: 'AFTER HOURS',
  },
  gta5g: {
    imagem: '/cartas/gta5g.jpg',
    musica: '/cartas/musica-supra.mp3',
    cancao: 'GTA V — Main Theme',
    titulo: 'GTA V',
    kicker: 'LOS SANTOS',
    rodape: 'GTA V',
  },
  brilho: {
    imagem: '/cartas/brilho.jpg',
    musica: '/cartas/musica-subaru.mp3',
    cancao: 'Brilho — Noite Eterna',
    titulo: 'BRILHO',
    kicker: 'LIGHT EDITION',
    rodape: 'BRILLIANCE',
  },
  ferrari: {
    imagem: '/cartas/ferrari.jpg',
    musica: '/cartas/musica-nfs.mp3',
    cancao: 'Eurobeat — Night Drive',
    titulo: 'FERRARI',
    kicker: 'SCUDERIA',
    rodape: 'MARANELLO',
  },
  g6vigia: {
    imagem: '/gta6/vigia.webp',
    musica: '',
    cancao: '',
    titulo: 'VIGIA',
    kicker: 'O VIGIA',
    rodape: 'PARTE FINAL',
  },
  g6pixel: {
    imagem: '/gta6/pixel.webp',
    musica: '',
    cancao: '',
    titulo: 'PIXEL',
    kicker: 'PIXEL',
    rodape: 'PARTE FINAL',
  },
  g6verao: {
    imagem: '/gta6/verao.webp',
    musica: '',
    cancao: '',
    titulo: 'VERÃO',
    kicker: 'VERÃO',
    rodape: 'FINAL',
  },
}

let audioAtual = null
let cacheMusicas = null
let pedidoMusicas = null

export async function carregarMusicas(forcar = false) {
  if (forcar) {
    cacheMusicas = null
    pedidoMusicas = null
  }
  if (cacheMusicas) return cacheMusicas
  if (!pedidoMusicas) {
    pedidoMusicas = fetch('/api/cartas', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && d.itens) || {})
      .catch(() => ({}))
  }
  cacheMusicas = await pedidoMusicas
  return cacheMusicas
}

const urlDe = (u, fallback) => {
  const m = /^yt:([A-Za-z0-9_-]{11})$/.exec(String(u || ''))
  if (m) return `/api/musica/stream/${m[1]}`
  return u || fallback || ''
}

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))

export default function CartaMusical({ variant = 'supra', perfil = {}, username = 'Membro', id = '—', semPlayFixo = false }) {
  const cfg = MUSICAS_CARTAS[variant] || MUSICAS_CARTAS.supra
  const accent =
    {
      supra: '#ff6a00',
      nfs: '#a855f7',
      niko: '#e5e7eb',
      gta5g: '#e0b25a',
      brilho: '#ffe9a8',
      ferrari: '#ef4444',
      g6vigia: '#d9b36a',
      g6pixel: '#ff2448',
      g6verao: '#ff9a5c',
    }[variant] || '#ffffff'
  const [semImg, setSemImg] = useState(false)
  const [localForcado, setLocalForcado] = useState(false)

  useEffect(() => {
    setLocalForcado(false)
  }, [variant])
  const [movel, setMovel] = useState(false)
  const audioRef = useRef(null)
  const raizRef = useRef(null)
  const [aTocar, setATocar] = useState(false)
  const aTocarRef = useRef(false)

  useEffect(() => {
    aTocarRef.current = aTocar
  }, [aTocar])

  /* sair da pré-visualização/página: corta o som */
  useEffect(
    () => () => {
      if (!aTocarRef.current) return
      pararYoutube()
      const a = audioRef.current
      if (a) a.pause()
      if (a && audioAtual === a) audioAtual = null
      window.dispatchEvent(
        new CustomEvent('locaus:carta-estado', { detail: { variant, tocando: false } }),
      )
    },
    [],
  )
  /* Só pode haver uma música de cada vez: quando outra carta começa,
     esta pára automaticamente. */
  useEffect(() => {
    const aoOutro = (e) => {
      if (e.type === 'locaus:carta-audio' && e.detail === raizRef.current) return
      setATocar(false)
      setLegenda(null)
      const a = audioRef.current
      if (a) {
        try {
          a.pause()
        } catch {
          /* ignora */
        }
        if (audioAtual === a) audioAtual = null
      }
      window.dispatchEvent(
        new CustomEvent('locaus:carta-estado', { detail: { variant, tocando: false } }),
      )
    }
    window.addEventListener('locaus:carta-audio', aoOutro)
    window.addEventListener('locaus:yt-stop', aoOutro)
    window.addEventListener('locaus:cartas-parar', aoOutro)
    return () => {
      window.removeEventListener('locaus:carta-audio', aoOutro)
      window.removeEventListener('locaus:yt-stop', aoOutro)
      window.removeEventListener('locaus:cartas-parar', aoOutro)
    }
  }, [])

  const [legenda, setLegenda] = useState(null)
  const [botao, setBotao] = useState(null)
  const [meta, setMeta] = useState(() => ({
    url: cfg.musica,
    titulo: cfg.cancao,
    inicio: 0,
    fim: 14,
  }))

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const aplicar = () => setMovel(mq.matches)
    aplicar()
    mq.addEventListener('change', aplicar)
    return () => mq.removeEventListener('change', aplicar)
  }, [])

  const aplicaMeta = (itens) => {
    const m = itens[variant]
    if (!m) {
      setMeta({ url: cfg.musica, titulo: cfg.cancao, inicio: 0, fim: 14 })
      return
    }
    setMeta({
      url: m.url || cfg.musica || '',
      titulo: m.titulo || cfg.cancao,
      inicio: Number.isFinite(Number(m.inicio)) ? Number(m.inicio) : 0,
      fim: Number(m.fim) > 0 ? Number(m.fim) : 14,
    })
  }

  useEffect(() => {
    let vivo = true
    carregarMusicas().then((itens) => vivo && aplicaMeta(itens))
    const aoMudar = () => carregarMusicas(true).then((itens) => vivo && aplicaMeta(itens))
    window.addEventListener('locaus:cartas-musica', aoMudar)
    return () => {
      vivo = false
      window.removeEventListener('locaus:cartas-musica', aoMudar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant])

  const ytId = (/^yt:([A-Za-z0-9_-]{11})$/.exec(String(meta.url || '')) || [])[1] || null
  const usaYt = Boolean(ytId) && !localForcado
  const srcFinal = usaYt ? '' : localForcado ? cfg.musica : urlDe(meta.url, cfg.musica)
  const inicioEf = localForcado ? 0 : meta.inicio
  const fimEf = localForcado ? 9999 : meta.fim
  const temMusica = (usaYt || Boolean(srcFinal)) && meta.titulo !== 'Sem música'

  useEffect(() => {
    if (usaYt || !srcFinal) {
      audioRef.current = null
      return undefined
    }
    const a = new Audio(srcFinal)
    a.preload = 'none'
    a.volume = 0.12
    audioRef.current = a

    const manterTrecho = () => {
      if (a.currentTime >= fimEf) a.currentTime = inicioEf
      if (a.currentTime < inicioEf - 0.4) a.currentTime = inicioEf
    }
    /* se o stream do YouTube falhar (ex.: Railway sem yt-dlp), usa o MP3 local */
    const aoFalhar = () => {
      if (!localForcado && cfg.musica) setLocalForcado(true)
    }
    a.addEventListener('timeupdate', manterTrecho)
    a.addEventListener('error', aoFalhar)
    return () => {
      a.removeEventListener('timeupdate', manterTrecho)
      a.removeEventListener('error', aoFalhar)
      a.pause()
      if (audioAtual === a) audioAtual = null
    }
  }, [usaYt, srcFinal, inicioEf, fimEf, localForcado, cfg.musica])

  /* posição da legenda/botão por baixo da carta */
  const atualizarPosicoes = () => {
    const el = raizRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = clamp(r.left + r.width / 2, 120, window.innerWidth - 120)
    const y = Math.min(window.innerHeight - 46, r.bottom + 8)
    if (movel) {
      if (raizRef.current?.closest('.aviso-sheet')) {
        setBotao((prev) => (prev === null ? prev : null))
      } else if (r.width >= 160 && temMusica) {
        setBotao((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }))
      } else {
        setBotao((prev) => (prev === null ? prev : null))
      }
    } else if (legenda) {
      setLegenda((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }))
    }
  }

  useEffect(() => {
    atualizarPosicoes()
    const aoMudar = () => atualizarPosicoes()
    window.addEventListener('scroll', aoMudar, true)
    window.addEventListener('resize', aoMudar)
    return () => {
      window.removeEventListener('scroll', aoMudar, true)
      window.removeEventListener('resize', aoMudar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movel, temMusica, legenda])

  const aoMover = (e) => {
    const el = raizRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    el.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }

  const tocar = () => {
    if (usaYt) {
      if (audioAtual) {
        try {
          audioAtual.pause()
          audioAtual.currentTime = 0
        } catch {
          /* ignora */
        }
        audioAtual = null
      }
      tocarYoutube(ytId, { inicio: meta.inicio, fim: meta.fim, volume: 0.12 }).then((ok) => {
        if (!ok) return
        setATocar(true)
        atualizarPosicoes()
        window.dispatchEvent(new CustomEvent('locaus:carta-audio', { detail: raizRef.current }))
        window.dispatchEvent(
          new CustomEvent('locaus:carta-estado', { detail: { variant, tocando: true } }),
        )
      })
      return
    }
    pararYoutube()
    const a = audioRef.current
    if (!a) return
    if (audioAtual && audioAtual !== a) {
      audioAtual.pause()
      audioAtual.currentTime = 0
    }
    audioAtual = a
    try {
      a.currentTime = inicioEf
    } catch {
      /* sem metadata */
    }
    a.play()
      .then(() => {
        setATocar(true)
        atualizarPosicoes()
        window.dispatchEvent(new CustomEvent('locaus:carta-audio', { detail: raizRef.current }))
        window.dispatchEvent(
          new CustomEvent('locaus:carta-estado', { detail: { variant, tocando: true } }),
        )
      })
      .catch(() => {})
  }

  const parar = () => {
    window.dispatchEvent(
      new CustomEvent('locaus:carta-estado', { detail: { variant, tocando: false } }),
    )
    if (usaYt) {
      pararYoutube()
      setATocar(false)
      setLegenda(null)
      return
    }
    const a = audioRef.current
    if (a) {
      a.pause()
      a.currentTime = inicioEf
    }
    setATocar(false)
    setLegenda(null)
  }

  const controloRef = useRef({})
  controloRef.current = { tocar, parar }
  useEffect(() => {
    const aoComando = (e) => {
      if (e?.detail?.variant !== variant) return
      if (e.detail.toggle && aTocarRef.current) controloRef.current.parar()
      else controloRef.current.tocar()
    }
    window.addEventListener('locaus:carta-tocar', aoComando)
    return () => window.removeEventListener('locaus:carta-tocar', aoComando)
  }, [variant])

  const aoEntrar = () => {
    if (movel) return
    if (temMusica) {
      tocar()
      const el = raizRef.current
      if (el) {
        const r = el.getBoundingClientRect()
        setLegenda({
          x: clamp(r.left + r.width / 2, 120, window.innerWidth - 120),
          y: Math.min(window.innerHeight - 46, r.bottom + 8),
        })
      }
    }
  }

  const aoSair = () => {
    if (!movel) parar()
  }

  const ano = perfil?.created_at ? new Date(perfil.created_at).getFullYear() : '2026'

  return (
    <div
      ref={raizRef}
      className={`cm cm--${variant} ${aTocar ? 'cm--a-tocar' : ''}`}
      style={{ '--cm-accent': accent }}
      onPointerEnter={aoEntrar}
      onPointerMove={aoMover}
      onPointerLeave={aoSair}
      onClick={() => {
        if (!movel && usaYt) tocar()
      }}
    >
      {!semImg && (
        <img
          className="cm-img"
          src={cfg.imagem}
          alt=""
          draggable={false}
          onError={() => setSemImg(true)}
        />
      )}
      <span className="cm-veu" aria-hidden="true" />

      <span className="cm-watermark" aria-hidden="true">
        {Array.from({ length: 9 }).map((_, r) => (
          <span key={r} className="cm-watermark-row">
            {Array.from({ length: 8 }).map((_, c) => (
              <span key={c}>{username}</span>
            ))}
          </span>
        ))}
      </span>

      <span className="cm-kicker">{cfg.kicker}</span>

      {variant === 'brilho' && (
        <span className="cm-brilho-estrelas" aria-hidden="true">
          {ESTRELAS_BRILHO.map((e, i) => (
            <i
              key={i}
              style={{
                left: `${e.x}%`,
                top: `${e.y}%`,
                '--s': `${e.s}px`,
                '--d': `${e.d}s`,
                '--t': `${e.t}s`,
                '--c': e.c,
              }}
            />
          ))}
        </span>
      )}
      {variant === 'ferrari' && (
        <span className="cm-ferrari-estrelas" aria-hidden="true">
          {ESTRELAS_FERRARI.map((e, i) => (
            <i
              key={i}
              style={{
                left: `${e.x}%`,
                top: `${e.y}%`,
                '--s': `${e.s}px`,
                '--d': `${e.d}s`,
                '--t': `${e.t}s`,
                '--c': e.c,
              }}
            />
          ))}
        </span>
      )}

      <span className="cm-info">
        <span className="cm-nome">{username}</span>
        <span className="cm-sub">
          @{username} · Membro #{id}
        </span>
        <span className="cm-rodape">
          {cfg.rodape} · {ano}
        </span>
      </span>

      {temMusica && (
        <span className="cm-som" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} />
          ))}
        </span>
      )}

      {!movel && aTocar && legenda && temMusica &&
        createPortal(
          <span className="cm-legenda" style={{ left: legenda.x, top: legenda.y }} role="status">
            <Music2 className="h-3 w-3" /> {meta.titulo}
          </span>,
          document.body,
        )}

      {movel && semPlayFixo && temMusica && (
        <button
          type="button"
          className="cm-play-inline"
          onClick={(e) => {
            e.stopPropagation()
            e.preventDefault()
            if (aTocar) parar()
            else tocar()
          }}
        >
          {aTocar ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {aTocar ? 'parar' : 'ouvir'}
        </button>
      )}

      {movel && !semPlayFixo && botao && temMusica &&
        createPortal(
          <button
            type="button"
            className="cm-play"
            style={{ left: botao.x, top: botao.y }}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              if (aTocar) parar()
              else tocar()
            }}
          >
            {aTocar ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {meta.titulo}
          </button>,
          document.body,
        )}
    </div>
  )
}
