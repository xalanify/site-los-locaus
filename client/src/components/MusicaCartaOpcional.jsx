import { useEffect, useRef, useState } from 'react'
import { Music2 } from 'lucide-react'
import { carregarMusicas } from './CartaMusical'
import { pararYoutube, tocarYoutube } from '../lib/youtubeAudio'

let audioGlobal = null

/* Música opcional para qualquer carta que não seja já uma "carta musical". */
export default function MusicaCartaOpcional({ variant, interativo = true }) {
  const [meta, setMeta] = useState(null)
  const [tocando, setTocando] = useState(false)
  const audioRef = useRef(null)
  const raizRef = useRef(null)

  useEffect(() => {
    if (!interativo) {
      setMeta(null)
      return undefined
    }
    let vivo = true
    const aplicar = (itens) => {
      const m = itens?.[variant]
      if (m?.url) setMeta(m)
      else setMeta(null)
    }
    carregarMusicas().then((itens) => vivo && aplicar(itens))
    const aoMudar = () => carregarMusicas(true).then((itens) => vivo && aplicar(itens))
    window.addEventListener('locaus:cartas-musica', aoMudar)
    return () => {
      vivo = false
      window.removeEventListener('locaus:cartas-musica', aoMudar)
    }
  }, [variant, interativo])

  const parar = () => {
    pararYoutube()
    const a = audioRef.current
    if (a) {
      try {
        a.pause()
        a.currentTime = 0
      } catch {
        /* ignora */
      }
      if (audioGlobal === a) audioGlobal = null
    }
    setTocando(false)
  }

  const tocar = () => {
    if (!meta?.url) return
    pararYoutube()
    if (audioGlobal) {
      try {
        audioGlobal.pause()
      } catch {
        /* ignora */
      }
    }
    const yt = /^yt:([A-Za-z0-9_-]{11})$/.exec(meta.url)
    if (yt) {
      tocarYoutube(yt[1], {
        inicio: Number(meta.inicio) || 0,
        fim: Number(meta.fim) || 14,
        volume: 0.12,
      })
        .then((ok) => setTocando(Boolean(ok)))
        .catch(() => setTocando(false))
      return
    }
    const a = new Audio(meta.url)
    a.volume = 0.12
    a.currentTime = Number(meta.inicio) || 0
    a.addEventListener('timeupdate', () => {
      const fim = Number(meta.fim) || 14
      if (a.currentTime >= fim) {
        a.pause()
        setTocando(false)
      }
    })
    a.onended = () => setTocando(false)
    audioRef.current = a
    audioGlobal = a
    a.play()
      .then(() => setTocando(true))
      .catch(() => setTocando(false))
  }

  useEffect(() => {
    const el = raizRef.current?.closest('.profile-card')
    if (!el || !meta?.url) return undefined
    const entrar = () => tocar()
    const sair = () => parar()
    el.addEventListener('pointerenter', entrar)
    el.addEventListener('pointerleave', sair)
    return () => {
      el.removeEventListener('pointerenter', entrar)
      el.removeEventListener('pointerleave', sair)
      parar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta?.url])

  if (!interativo || !meta?.url) return null

  return (
    <button
      ref={raizRef}
      type="button"
      className={`pc-musica-opt${tocando ? ' on' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        if (tocando) parar()
        else tocar()
      }}
      aria-label={meta.titulo ? `Ouvir ${meta.titulo}` : 'Ouvir música da carta'}
      title={meta.titulo || 'Ouvir música'}
    >
      <Music2 className="h-3 w-3" />
      <span className="cm-som" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  )
}
