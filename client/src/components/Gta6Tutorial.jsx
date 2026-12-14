/* ============================================================
   GTA6 — tutorial passo a passo.
   O conteúdo é o mesmo em todos os temas; a voz e o visual
   mudam com o tema escolhido.
   ============================================================ */

const PASSOS = {
  liberdade: [
    {
      titulo: 'Instalar a versão completa',
      texto: 'Descarrega a GTA6.Xbox.v1.0.2.1 com o cliente torrent e instala no SSD.',
      nota: 'SSD com pelo menos 208 GB livres.',
      botao: 'Torrent',
    },
    {
      titulo: 'Colocar o executável',
      texto: 'Move o game_scarlett_master.exe para dentro da pasta do jogo criada no passo 1.',
      nota: 'Não abras o .exe a partir da pasta de transferências. Clicar nele sozinho não inicia o jogo.',
      botao: 'Executável',
    },
    {
      titulo: 'Preparar a memória',
      texto:
        'Com 16 GB de RAM, cria uma paginação num SSD com o programa do xalana. Segue as instruções do programa.',
      nota: 'Com 32 GB ou 64 GB não é necessário.',
      botao: 'Instalar programa',
    },
    {
      titulo: 'Próximos passos',
      texto: 'Em breve.',
      nota: null,
      botao: null,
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
  'Os próximos passos e as demonstrações visuais serão adicionados aqui em breve.',
]

export default function Gta6Tutorial({ tema }) {
  const passos = PASSOS[tema] || PASSOS.liberdade

  return (
    <div className={`tut tut-${tema}`}>
      <div className="tut-intro">
        <h2>Antes de começares</h2>
        <p>
          Lê isto primeiro. O guia tem quatro passos e cada passo vai ter um pequeno vídeo ou imagens
          a mostrar o que fazer.
        </p>
        <p className="tut-oficial">
          <b>GTA6:</b> não é uma versão crackeada. É a versão oficial da Rockstar para Xbox, portada
          para funcionar no computador.
        </p>
        <ul>
          <li>
            <b>Espaço:</b> a versão completa ocupa cerca de 208 GB. Instala num SSD.
          </li>
          <li>
            <b>Executável:</b> o game_scarlett_master.exe tem de ficar dentro da pasta do jogo.
          </li>
          <li>
            <b>Memória:</b> com 16 GB de RAM, cria uma paginação num SSD. Com 32 GB ou 64 GB não
            precisas.
          </li>
          <li>
            <b>Vídeos e imagens:</b> em cada passo vais ter uma pequena demonstração visual do que
            fazer.
          </li>
        </ul>
      </div>

      <ol className="tut-steps">
        {passos.map((p, i) => (
          <li className="tut-step" key={i}>
            <span className="tut-num">{String(i + 1).padStart(2, '0')}</span>
            <div className="tut-body">
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              {DETALHES[i] && <p className="tut-detalhe">{DETALHES[i]}</p>}
              {p.nota && <p className="tut-nota">{p.nota}</p>}
              {i < 3 && <span className="tut-media">Vídeo ou imagens deste passo em breve</span>}
              {p.botao && (
                <span className="tut-btn-row">
                  <button type="button" className="tut-btn" disabled title="Ainda não disponível">
                    {p.botao} <span aria-hidden="true">↓</span>
                  </button>
                  <span className="tut-indisponivel">Ainda não disponível</span>
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
