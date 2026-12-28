# Los Locaus — Site Oficial

Site da comunidade **Los Locaus** (Ashow e Jazer).

🌐 **https://www.locaus.fun**

## Última atualização — 26 de dezembro de 2026

- **Port Hub by Xalana — sempre a última release (atual v2.3.0):** os botões **Windows (.exe)** e **Linux (x86_64)** do tutorial GTA6 apontam diretamente para `releases/latest/download/...` de [github.com/xalanify/XalanaPorts](https://github.com/xalanify/XalanaPorts/releases) — o clique descarrega sempre a release mais recente e não passa pela função da Vercel. Ao abrir o tutorial a versão é atualizada através de `/api/gta6/ports/latest`, com cache de 5 min na Vercel, cache em memória no servidor e cache local no browser (5 min), para minimizar pedidos e proteger os limites da Vercel/GitHub. Nenhum binário do Port Hub fica guardado no GitHub do Locaus. A imagem ilustrativa do passo mostra apenas o **PengVIn** (o único port incluído).
- **Paginação by Xalana — sempre a última release (atual v1.1.0):** o passo 03 (Preparar a memória) tem agora dois botões — **Windows (.exe)** e **Linux (x86_64)** — que apontam diretamente para `releases/latest/download/...` de [github.com/xalanify/XalanaPagefile](https://github.com/xalanify/XalanaPagefile/releases) (`XalanaPagefile.exe` e `xalana-pagefile-linux-x86_64`). A versão é atualizada via `/api/gta6/pagefile/latest` com o mesmo sistema de cache de 5 min; nenhum binário da Paginação fica guardado no GitHub do Locaus.

## Atualização anterior — 25 de dezembro de 2026

- **Cores originais do site restauradas** — o tema vermelho de Natal foi removido.
- **Mensagem inicial simplificada** — ao entrar na página inicial aparece apenas **“Bom Natal e Boas Festas”**.
- **Neve mantida apenas em cima das cartas** do mercado e do card GTA6 da página inicial; a neve global no ecrã foi removida.
- **Xalana Ports (Port Hub) para Windows e Linux:** o tutorial GTA6 tem agora dois botões — **Windows (.exe)** e **Linux (xalana-ports)** — com downloads atualizados.
- **Aviso do VODKA na página do GTA6:** aviso fixo por baixo do título a informar que o VODKA foi descontinuado e já não é seguro, e que o Port Hub já não o inclui nem instala.
- **Rádio Locaus com abrir/fechar:** botão **“Abrir rádio”** mostra a rádio com animação suave e o mesmo botão passa a **“Fechar rádio”** no mesmo sítio.
- **Bio do perfil `xalana`** atualizada com o link do GitHub: [github.com/xalanify](https://github.com/xalanify).
- Continua ativo o **bónus de 100 Moedas Locaus** para todos os membros existentes, com aviso único no próximo login, e o aviso foi feito para funcionar em **ecrãs grandes, tablets e telemóveis**.
- O saldo de moedas é atualizado automaticamente depois de fechar o aviso.

## O que o site tem

### Comunidade
- **Início** com rádio Locaus, destaque GTA6, prévia do mercado e torneios.
- **Clips** — vídeos da comunidade, com gostos, visualizações, downloads e clips privados.
- **Chat em direto** da comunidade.
- **Membros** — lista de membros, estado online e perfis públicos.
- **Perfis personalizáveis** — avatar, banner, fundo, cores de nome, temas e cartão de perfil.
- **Cartas / Álbum** — coleção de cartas TCG da comunidade.
- **Publicações e novidades** da comunidade.

### Jogar
- **Previsões R6 e CS2** — votos nos jogos, classificação e moedas por acertos.
- **Estatísticas de jogos** — CS2, Rainbow Six, Fortnite, Battlefield e mais.
- **Torneios** e informação competitiva.
- **Enigmas** com desafios e prémios.
- **Distinções e badges** para membros.
- **Notícias e atualizações** dos jogos.

### Mercado e Moedas Locaus
- **Mercado ao vivo** — compra e venda de cartas e itens, com preços, gráficos e histórico.
- **Loja de cosméticos** — estilos de perfil, cores, banners, fundos e cartas.
- **Locaus Packs** e **edições limitadas** numeradas.
- **Moedas Locaus** — moeda diária, bónus, prémios de previsões/enigmas e ajustes pelo admin.

### Sistema e ferramentas
- **Ferramentas Windows** — otimização, manutenção, limpeza e desinstalação de programas.
- **PCs dos membros** — informação dos computadores da comunidade.
- **Agente local / InfoAoVivo (beta)** — ligação entre o site e o PC para ferramentas e overlays.
- **Builds** — área de builds gerida pelo admin.

### Conteúdo e apps
- **Rádio Locaus** e reprodução de música.
- **Vídeos do YouTube** e destaque de conteúdo.
- **Guia GTA6** com novidades, downloads e tutoriais.
- **PWA instalável** em PC e telemóvel, com modo offline, notificações push e atualização automática.
- **Layout responsivo** para computador, tablet e telemóvel.

### Conta e administração
- Registo, login, recuperação de palavra-passe e sessão automática no mesmo dispositivo/PWA.
- **Painel de administração** para gerir membros, conteúdo, mercado, economia, packs, cartas, anúncios e ferramentas.

## Tecnologia

- **Frontend:** React, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Node.js, Express, PostgreSQL (Supabase), JWT
- **Alojamento:** Vercel (deploy automático a partir do GitHub)
- **Base de dados e ficheiros:** Supabase / armazenamento na nuvem
