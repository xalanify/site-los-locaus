import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ZoomIn, ZoomOut, X } from 'lucide-react'

/* ============================================================
   GTA6 — tutorial passo a passo.
   O conteúdo é o mesmo em todos os temas; a voz e o visual
   mudam com o tema escolhido.
   ============================================================ */

const MAGNET_BUILD =
  'magnet:?xt=urn:btih:465d6a0eac381e68ca77115f44f19f0c968b9590&tr=udp://open.tracker.cl:1337/announce'
const EARLY_XMAS_PASSWORD = 'thankyoucyberleek'
const DOWNLOAD_BASE = '/api/gta6/download'
const XALANA_PORTS_LATEST_API = '/api/gta6/ports/latest'
const XALANA_PAGEFILE_LATEST_API = '/api/gta6/pagefile/latest'
const XALANA_PORTS_LATEST_BASE =
  'https://github.com/xalanify/XalanaPorts/releases/latest/download'
const XALANA_PAGEFILE_LATEST_BASE =
  'https://github.com/xalanify/XalanaPagefile/releases/latest/download'
const PORTS_CACHE_KEY = 'locaus:gta6:ports-latest'
const PAGEFILE_CACHE_KEY = 'locaus:gta6:pagefile-latest'
const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000

const RELEASE_RESOURCES = {
  ports: {
    label: 'Port Hub by Xalana',
    latestBase: XALANA_PORTS_LATEST_BASE,
    fallbackAssets: { win: 'XalanaPorts.exe', linux: 'xalana-ports-linux-x86_64' },
    extra: 'O único port incluído é o PengVIn (exclusivo Linux + AMD). O VODKA foi descontinuado e não está incluído.',
  },
  pagefile: {
    label: 'Paginação by Xalana',
    latestBase: XALANA_PAGEFILE_LATEST_BASE,
    fallbackAssets: { win: 'XalanaPagefile.exe', linux: 'xalana-pagefile-linux-x86_64' },
    extra: 'Com 32 GB ou 64 GB não é necessário.',
  },
}

function lerCacheRelease(cacheKey, permitirExpirado = false) {
  try {
    const raw = localStorage.getItem(cacheKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.data?.ok || !parsed?.at) return null
    if (!permitirExpirado && Date.now() - parsed.at > RELEASE_CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

function guardarCacheRelease(cacheKey, data) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* sem armazenamento */
  }
}

function useLatestRelease(apiUrl, cacheKey) {
  const [release, setRelease] = useState(() => lerCacheRelease(cacheKey))

  /* Busca a última release ao abrir o tutorial, com cache local de 5 min (a
     maioria das visitas não faz pedido nenhum). Os botões usam sempre
     releases/latest/download/... por isso o download é sempre a release mais
     recente mesmo que a versão mostrada esteja em cache. */
  useEffect(() => {
    if (release?.ok) return undefined
    let ativo = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10000)
    fetch(apiUrl, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (ativo && data?.ok) {
          setRelease(data)
          guardarCacheRelease(cacheKey, data)
        }
      })
      .catch(() => {
        if (!ativo) return
        const velho = lerCacheRelease(cacheKey, true)
        if (velho) setRelease(velho)
      })
      .finally(() => clearTimeout(timer))
    return () => {
      ativo = false
      clearTimeout(timer)
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, cacheKey])

  return release
}

function formatarTamanho(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return ''
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

const PASSOS = {
  liberdade: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'Descarrega a GTA6.Xbox.v1.0.2.1 com o cliente torrent e instala no SSD.',
      nota: 'SSD com pelo menos 208 GB livres.',
      imagem: '/gta6/tutorial/passo-01.svg',
      botao: 'Torrent',
      acao: { tipo: 'magnet', href: MAGNET_BUILD },
    },
    {
      titulo: 'Colocar o executável',
      texto:
        'Descarrega o early_xmas.zip, extrai com a palavra-passe e coloca o game_scarlett_master.exe dentro da pasta do jogo criada no passo 1.',
      nota: 'Não abras o .exe a partir da pasta de transferências. Clicar nele sozinho não inicia o jogo.',
      password: EARLY_XMAS_PASSWORD,
      imagem: '/gta6/tutorial/passo-02.svg',
      botao: 'Descarregar executável',
      acao: { tipo: 'download', href: `${DOWNLOAD_BASE}/early-xmas` },
    },
    {
      titulo: 'Preparar a memória',
      texto:
        'Com 16 GB de RAM, descarrega o Paginação by Xalana (Windows ou Linux) e cria uma paginação num SSD. Segue as instruções do programa.',
      nota: 'Paginação by Xalana — Windows x64 (.exe) e Linux x86_64 (última release). Com 32 GB ou 64 GB não é necessário.',
      imagem: '/gta6/tutorial/passo-03.svg',
      programaXalana: true,
      recurso: 'pagefile',
      botoes: [
        {
          botao: 'Windows (.exe)',
          acao: { tipo: 'download', href: `${DOWNLOAD_BASE}/paginacao-win` },
        },
        {
          botao: 'Linux (x86_64)',
          acao: { tipo: 'download', href: `${DOWNLOAD_BASE}/paginacao-linux` },
        },
      ],
    },
    {
      titulo: 'Instalar o Port Hub by Xalana',
      texto:
        'Instala o Port Hub by Xalana (Xalana Ports) para instalar o PengVIn e deixar o GTA a funcionar.',
      aviso:
        'Quando iniciares o jogo pela primeira vez — ou depois de alguma atualização — vai demorar sim, mais de 20 minutos, porque irá compilar os pipelines e shaders todos. É normal demorar.',
      nota: 'Port Hub by Xalana — Windows x64 (.exe) e Linux x86_64 (última release). O único port incluído é o PengVIn (exclusivo Linux + AMD). O VODKA foi descontinuado e não está incluído.',
      imagem: '/gta6/tutorial/passo-04.svg',
      programaXalana: true,
      recurso: 'ports',
      botoes: [
        {
          botao: 'Windows (.exe)',
          acao: { tipo: 'download', href: `${DOWNLOAD_BASE}/ports-win` },
        },
        {
          botao: 'Linux (x86_64)',
          acao: { tipo: 'download', href: `${DOWNLOAD_BASE}/ports-linux` },
        },
      ],
    },
  ],
  vigia: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'Descarrega e instala a GTA6.Xbox.v1.0.2.1. Deixa a instalação terminar por completo.',
      nota: 'Convém instalar num SSD. A versão completa ocupa cerca de 208 GB.',
      botao: 'Torrent',
    },
    {
      titulo: 'Instalar o executável',
      texto: 'Coloca o game_scarlett_master.exe dentro da pasta do jogo que instalaste no passo 1.',
      nota: 'Não basta clicar no .exe. Não vai funcionar só com isso.',
      botao: 'Executável',
    },
    {
      titulo: 'Preparar a memória',
      texto:
        'Com 16 GB de RAM, por recomendação do xalana, cria uma paginação num SSD. Usa o programa e segue os passos.',
      nota: 'Com 32 GB ou 64 GB não precisas.',
      botao: 'Instalar programa',
    },
    {
      titulo: 'Próximos passos',
      texto: 'Em breve.',
      nota: null,
      botao: null,
    },
  ],
  pixel: [
    {
      titulo: 'INSTALAR VERSÃO COMPLETA',
      texto: 'GTA6.Xbox.v1.0.2.1. Instala e espera.',
      nota: 'SSD RECOMENDADO. ~208 GB.',
      botao: 'TORRENT',
    },
    {
      titulo: 'INSTALAR EXECUTÁVEL',
      texto: 'game_scarlett_master.exe na pasta do jogo do passo 1.',
      nota: 'NÃO BASTA ABRIR O .EXE.',
      botao: 'EXECUTÁVEL',
    },
    {
      titulo: 'PAGINAÇÃO',
      texto: '16 GB? POR RECOMENDAÇÃO DO XALANA, PAGINAÇÃO NO SSD COM O PROGRAMA. SEGUE OS PASSOS.',
      nota: '32/64 GB? NÃO PRECISAS.',
      botao: 'INSTALAR PROGRAMA',
    },
    {
      titulo: 'PRÓXIMOS PASSOS',
      texto: 'EM BREVE.',
      nota: null,
      botao: null,
    },
  ],
  rosa: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'GTA6.Xbox.v1.0.2.1. Instalação limpa, sem interromper.',
      nota: 'SSD. Cerca de 208 GB.',
      botao: 'Torrent',
    },
    {
      titulo: 'Instalar o executável',
      texto: 'game_scarlett_master.exe dentro da pasta do jogo do passo 1.',
      nota: 'Não basta clicar no .exe.',
      botao: 'Executável',
    },
    {
      titulo: 'Memória',
      texto: '16 GB? Paginação no SSD, por recomendação do xalana, com o programa. Segue os passos.',
      nota: '32 GB / 64 GB: não precisas.',
      botao: 'Instalar programa',
    },
    {
      titulo: 'Próximos passos',
      texto: 'Em breve.',
      nota: null,
      botao: null,
    },
  ],
  verao: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'Descarrega a GTA6.Xbox.v1.0.2.1 e instala com calma.',
      nota: 'Convém ser num SSD. Cerca de 208 GB.',
      botao: 'Torrent',
    },
    {
      titulo: 'Instalar o executável',
      texto: 'Coloca o game_scarlett_master.exe na pasta do jogo do passo 1.',
      nota: 'Não basta clicar no .exe. Tem de estar no sítio certo.',
      botao: 'Executável',
    },
    {
      titulo: 'Memória',
      texto: 'Com 16 GB, por recomendação do xalana, cria uma paginação num SSD com o programa. Segue os passos.',
      nota: 'Com 32 GB ou 64 GB não precisas.',
      botao: 'Instalar programa',
    },
    {
      titulo: 'Próximos passos',
      texto: 'Em breve.',
      nota: null,
      botao: null,
    },
  ],
  lente: [
    {
      titulo: 'INSTALAR VERSÃO COMPLETA',
      texto: 'GTA6.Xbox.v1.0.2.1. Instalação completa.',
      nota: 'SSD. 208 GB.',
      botao: 'TORRENT',
    },
    {
      titulo: 'INSTALAR EXECUTÁVEL',
      texto: 'game_scarlett_master.exe na pasta do jogo do passo 1.',
      nota: 'NÃO BASTA CLICAR NO .EXE.',
      botao: 'EXECUTÁVEL',
    },
    {
      titulo: 'PAGINAÇÃO',
      texto: '16 GB? POR RECOMENDAÇÃO DO XALANA: SSD + PROGRAMA. SEGUE OS PASSOS.',
      nota: '32/64 GB? NÃO PRECISAS.',
      botao: 'INSTALAR PROGRAMA',
    },
    {
      titulo: 'PRÓXIMOS PASSOS',
      texto: 'EM BREVE.',
      nota: null,
      botao: null,
    },
  ],
  mynight: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'GTA6.Xbox.v1.0.2.1. Deixa instalar até ao fim.',
      nota: 'SSD recomendado. Cerca de 208 GB.',
      botao: 'Torrent',
    },
    {
      titulo: 'Instalar o executável',
      texto: 'game_scarlett_master.exe dentro da pasta do jogo do passo 1.',
      nota: 'Não basta clicar no .exe.',
      botao: 'Executável',
    },
    {
      titulo: 'Preparar a memória',
      texto: 'Com 16 GB, por recomendação do xalana, cria uma paginação num SSD com o programa. Segue os passos.',
      nota: 'Com 32 GB ou 64 GB não precisas.',
      botao: 'Instalar programa',
    },
    {
      titulo: 'Próximos passos',
      texto: 'Em breve.',
      nota: null,
      botao: null,
    },
  ],
  london: [
    {
      titulo: 'INSTALAR VERSÃO COMPLETA',
      texto: 'GTA6.Xbox.v1.0.2.1. Instala e não interrompas.',
      nota: 'SSD. 208 GB.',
      botao: 'TORRENT',
    },
    {
      titulo: 'INSTALAR EXECUTÁVEL',
      texto: 'game_scarlett_master.exe na pasta do jogo do passo 1.',
      nota: 'NÃO BASTA CLICAR NO .EXE.',
      botao: 'EXECUTÁVEL',
    },
    {
      titulo: 'PAGINAÇÃO',
      texto: '16 GB? POR RECOMENDAÇÃO DO XALANA: SSD + PROGRAMA. SEGUE OS PASSOS.',
      nota: '32/64 GB? NÃO PRECISAS.',
      botao: 'INSTALAR PROGRAMA',
    },
    {
      titulo: 'PRÓXIMOS PASSOS',
      texto: 'EM BREVE.',
      nota: null,
      botao: null,
    },
  ],
}

const DETALHES = [
  'Abre o torrent e escolhe o SSD onde tens espaço. A versão completa ocupa cerca de 208 GB; deixa a instalação terminar sem interromper.',
  'O executável não se abre a partir da pasta de transferências. Tem de ficar dentro da pasta do jogo, ao lado dos restantes ficheiros.',
  'A paginação dá memória extra ao sistema. Podes criá-la no SSD do jogo ou noutro SSD. O programa do xalana explica cada passo. Só é necessária com 16 GB de RAM.',
]

const AJUDA_WINDOWS = (
  <details className="tut-ajuda">
    <summary>O Windows bloqueou? Como permitir no Windows 10 e 11</summary>
    <div className="tut-ajuda-corpo">
      <p>
        Estes programas foram criados pelo <b>Xalana</b> e <b>não têm assinatura digital</b>. Por
        isso o Windows pode mostrar um aviso ou impedir a instalação na primeira vez — é normal.
        No <b>Windows 11</b> isto acontece com mais frequência e os caminhos das definições são
        diferentes do Windows 10.
      </p>
      <p>
        <b>Nos dois Windows:</b> clica com o botão direito no ficheiro descarregado →{' '}
        <b>Propriedades</b> → marca <b>Desbloquear</b> (se aparecer) → <b>Aplicar</b> → <b>OK</b>.
        Se aparecer o ecrã azul “O Windows protegeu o seu PC”, clica em <b>Mais informações</b> e
        depois em <b>Executar assim mesmo</b>.
      </p>
      <p>
        <b>Windows 10:</b> abre <b>Segurança do Windows</b> →{' '}
        <b>Aplicativos e controle de navegador</b> → <b>Proteção baseada em reputação</b> →{' '}
        <b>Configurações de Proteção baseada em reputação</b> e desativa temporariamente{' '}
        <b>Verificar aplicativos e arquivos</b>. Se o antivírus apagar o ficheiro, vai a{' '}
        <b>Proteção contra vírus e ameaças</b> → <b>Gerenciar configurações</b> →{' '}
        <b>Adicionar ou remover exclusões</b> e adiciona a pasta ou o ficheiro.
      </p>
      <p>
        <b>Windows 11:</b> além do aviso do SmartScreen, pode aparecer o{' '}
        <b>Controle de aplicativos inteligentes</b> (Smart App Control), que bloqueia mais apps sem
        assinatura. Abre <b>Segurança do Windows</b> → <b>Aplicativos e controle de navegador</b> →{' '}
        <b>Configurações do Controle de aplicativos inteligentes</b> → <b>Desativar</b>. Se essa
        opção não aparecer no teu PC, vai a <b>Proteção baseada em reputação</b> →{' '}
        <b>Configurações de Proteção baseada em reputação</b> e desativa temporariamente{' '}
        <b>Verificar aplicativos e arquivos</b>. Se o Defender apagar o ficheiro, usa{' '}
        <b>Proteção contra vírus e ameaças</b> → <b>Gerenciar configurações</b> →{' '}
        <b>Adicionar ou remover exclusões</b>.
      </p>
      <p>
        Depois de instalados, podes voltar a ligar essas proteções. Só instala estes ficheiros se os
        descarregaste desta página.
      </p>
    </div>
  </details>
)

export default function Gta6Tutorial({ tema }) {
  const passos = PASSOS[tema] || PASSOS.liberdade
  const [imagemZoom, setImagemZoom] = useState(null)
  const [zoom, setZoom] = useState(1)
  const portsRelease = useLatestRelease(XALANA_PORTS_LATEST_API, PORTS_CACHE_KEY)
  const pagefileRelease = useLatestRelease(XALANA_PAGEFILE_LATEST_API, PAGEFILE_CACHE_KEY)

  const releases = { ports: portsRelease, pagefile: pagefileRelease }
  const buttonKind = (b) => (b.acao.href.endsWith('-win') ? 'win' : 'linux')
  const buttonAsset = (p, b) => {
    const release = p.recurso ? releases[p.recurso] : null
    return release?.assets?.[buttonKind(b)] || null
  }
  const buttonHref = (p, b) => {
    const resource = p.recurso ? RELEASE_RESOURCES[p.recurso] : null
    if (!resource) return b.acao.href
    const asset = buttonAsset(p, b)
    if (asset?.latestUrl) return asset.latestUrl
    return `${resource.latestBase}/${resource.fallbackAssets[buttonKind(b)]}`
  }
  const stepNote = (p) => {
    if (!p.recurso) return p.nota
    const resource = RELEASE_RESOURCES[p.recurso]
    const release = releases[p.recurso]
    if (!resource || !release?.ok) return p.nota
    const winSize = formatarTamanho(release.assets?.win?.size)
    const linuxSize = formatarTamanho(release.assets?.linux?.size)
    const detalhes = [
      winSize ? `Windows x64 (.exe, ${winSize})` : 'Windows x64 (.exe)',
      linuxSize ? `Linux x86_64 (${linuxSize})` : 'Linux x86_64',
    ].join(' e ')
    return `${resource.label} ${release.tag || `v${release.version}`} — ${detalhes}, última release.${resource.extra ? ` ${resource.extra}` : ''}`
  }

  const abrirZoom = (imagem, titulo, numero) => {
    setZoom(1)
    setImagemZoom({ src: imagem, titulo, numero })
  }

  const fecharZoom = () => {
    setImagemZoom(null)
    setZoom(1)
  }

  const mudarZoom = (delta) => {
    setZoom((z) => Math.max(1, Math.min(3, Math.round((z + delta) * 10) / 10)))
  }

  useEffect(() => {
    if (!imagemZoom) return undefined
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aoTecla = (e) => {
      if (e.key === 'Escape') {
        setImagemZoom(null)
        setZoom(1)
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.max(1, Math.min(3, Math.round((z + 0.25) * 100) / 100)))
      } else if (e.key === '-') {
        setZoom((z) => Math.max(1, Math.min(3, Math.round((z - 0.25) * 100) / 100)))
      }
    }
    window.addEventListener('keydown', aoTecla)
    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', aoTecla)
    }
  }, [imagemZoom])

  return (
    <div className={`tut tut-${tema}`}>
      <div className="tut-intro">
        <h2>Antes de começares</h2>
        <p className="tut-oficial">
          <b>GTA6:</b> não é uma versão crackeada. É a versão oficial da Rockstar para Xbox,
          portada/traduzida para funcionar no computador/Windows/Linux, etc. Lembrando que ainda
          não está a 100%.
        </p>
      </div>

      <ol className="tut-steps">
        {passos.map((p, i) => (
          <li className="tut-step" key={i}>
            <span className="tut-num">{String(i + 1).padStart(2, '0')}</span>
            <div className="tut-body">
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              {DETALHES[i] && <p className="tut-detalhe">{DETALHES[i]}</p>}
              {p.password && (
                <p className="tut-pass">
                  Palavra-passe do arquivo: <code>{p.password}</code>
                </p>
              )}
              {p.programaXalana && (
                <p className="tut-programa">
                  <b>Programa criado pelo Xalana e sem assinatura digital.</b> É normal o Windows
                  bloquear a instalação na primeira vez — vê abaixo como permitir no Windows 10 e no
                  Windows 11.
                </p>
              )}
              {p.aviso && <p className="tut-aviso">{p.aviso}</p>}
              {p.nota && <p className="tut-nota">{stepNote(p)}</p>}
              {p.imagem ? (
                <figure className="tut-imagem">
                  <button
                    type="button"
                    className="tut-imagem-btn"
                    onClick={() => abrirZoom(p.imagem, p.titulo, i + 1)}
                    aria-label={`Ampliar imagem ilustrativa do passo ${i + 1}: ${p.titulo}`}
                    title="Clicar para ampliar"
                  >
                    <img
                      src={p.imagem}
                      alt={`Imagem ilustrativa do passo ${i + 1}: ${p.titulo}`}
                      loading="lazy"
                    />
                    <span className="tut-imagem-lupa" aria-hidden="true">
                      <ZoomIn className="h-3.5 w-3.5" /> Ampliar
                    </span>
                  </button>
                  <figcaption>Imagem ilustrativa · clica para ampliar</figcaption>
                </figure>
              ) : (
                i < 3 && <span className="tut-media">Vídeo ou imagens deste passo em breve</span>
              )}
              {p.botoes && p.botoes.length > 0 && (
                <span className="tut-btn-row tut-btn-row--versoes">
                  {p.botoes.map((b) => {
                    const asset = buttonAsset(p, b)
                    const href = buttonHref(p, b)
                    const size = formatarTamanho(asset?.size)
                    const titulo = `Descarregar ${b.botao}${size ? ` (${size})` : ''} — última release`
                    return (
                      <a
                        key={b.botao}
                        className="tut-btn"
                        href={href}
                        {...(b.acao.tipo === 'download' ? { download: '' } : {})}
                        title={titulo}
                      >
                        {b.botao} <span aria-hidden="true">↓</span>
                      </a>
                    )
                  })}
                </span>
              )}
              {p.botao && (
                <span className="tut-btn-row">
                  {p.acao ? (
                    <a
                      className="tut-btn"
                      href={p.acao.href}
                      {...(p.acao.tipo === 'download' ? { download: '' } : {})}
                      title={
                        p.acao.tipo === 'magnet'
                          ? 'Abrir no cliente torrent'
                          : `Descarregar ${p.botao}`
                      }
                    >
                      {p.botao} <span aria-hidden="true">↓</span>
                    </a>
                  ) : (
                    <>
                      <button type="button" className="tut-btn" disabled title="Ainda não disponível">
                        {p.botao} <span aria-hidden="true">↓</span>
                      </button>
                      <span className="tut-indisponivel">Ainda não disponível</span>
                    </>
                  )}
                </span>
              )}
              {p.programaXalana && AJUDA_WINDOWS}
            </div>
          </li>
        ))}
      </ol>

      {imagemZoom &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="tut-zoom-overlay"
            onClick={fecharZoom}
            role="dialog"
            aria-modal="true"
            aria-label={`Imagem ampliada do passo ${imagemZoom.numero}: ${imagemZoom.titulo}`}
          >
            <div className="tut-zoom-box" onClick={(e) => e.stopPropagation()}>
              <header className="tut-zoom-head">
                <div className="tut-zoom-titulo">
                  <small>Passo {String(imagemZoom.numero).padStart(2, '0')}</small>
                  <strong>{imagemZoom.titulo}</strong>
                </div>
                <div className="tut-zoom-acoes">
                  <button
                    type="button"
                    onClick={() => mudarZoom(-0.5)}
                    disabled={zoom <= 1}
                    aria-label="Reduzir zoom"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="tut-zoom-nivel" aria-live="polite">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => mudarZoom(0.5)}
                    disabled={zoom >= 3}
                    aria-label="Ampliar zoom"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={fecharZoom} aria-label="Fechar imagem">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </header>

              <div className="tut-zoom-palco">
                <img
                  key={imagemZoom.src}
                  src={imagemZoom.src}
                  alt={`Imagem ilustrativa do passo ${imagemZoom.numero}: ${imagemZoom.titulo}`}
                  className="tut-zoom-img"
                  style={{ width: `${zoom * 100}%` }}
                  onDoubleClick={() => setZoom((z) => (z >= 2 ? 1 : 2))}
                />
              </div>

              <p className="tut-zoom-dica">
                Usa + / − ou faz duplo clique para ampliar. Arrasta ou usa o scroll para ver os
                detalhes. Toca fora ou em X para fechar.
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
