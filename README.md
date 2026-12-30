# Los Locaus — Site Oficial

Site da comunidade **Los Locaus** (Ashow e Jazer): PWA mobile-first com área de membros, perfis personalizados, cartas colecionáveis, mercado, estatísticas de jogos, ferramentas Windows, rádio e guia GTA6.

🌐 **Online:** [www.locaus.fun](https://www.locaus.fun)

## Funcionalidades

- **Comunidade** — perfis personalizáveis, mural, chat em direto, clips, notícias e destaques.
- **Cartas / Álbum** — cartas TCG da comunidade, raridades, trocas e mercado ao vivo.
- **Moedas Locaus** — moeda diária, bónus, previsões, enigmas, prémios e loja de cosméticos.
- **Jogar** — estatísticas e previsões de Rainbow Six, CS2, Fortnite, Battlefield e outros; torneios e enigmas.
- **Ferramentas Windows** — otimização, manutenção e limpeza através do agente local (`LOCAUS-PC.bat`).
- **Rádio Locaus** — rádio e reprodução de música integradas.
- **PWA** — instalável em PC e telemóvel, com modo offline, notificações push e atualização automática.
- **Guia GTA6** — passos de instalação com botões de download sempre ligados às releases oficiais mais recentes.

### Guia GTA6 — downloads

- **Port Hub by Xalana** (`PengVIn`): botões Windows (`.exe`) e Linux (x86_64) que descarregam sempre a última release de [xalanify/XalanaPorts](https://github.com/xalanify/XalanaPorts/releases).
- **Paginação by Xalana**: botões Windows (`.exe`) e Linux (x86_64) que descarregam sempre a última release de [xalanify/XalanaPagefile](https://github.com/xalanify/XalanaPagefile/releases).
- As versões e tamanhos são atualizados ao abrir o guia, com cache curto (5 min) no browser, na Vercel e no servidor para reduzir pedidos.
- Estes binários não são guardados no repositório nem nas releases do site Locaus.

## Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS, Three.js, Lucide Icons (sem biblioteca de animação — `lib/motion-lite.jsx`)
- **Backend:** Node.js 20, Express (função serverless na Vercel), PostgreSQL/Supabase, JWT
- **Conteúdo multimédia:** Supabase Storage
- **Alojamento:** Vercel, com deploy automático a partir do branch `main`
- **Estatísticas:** atualização manual (sem workflows/cron automáticos nem auto-refresh nas páginas de estatísticas)

## Estrutura do repositório

```
.
├─ api/index.js          # entrada da função serverless da Vercel
├─ client/               # aplicação React/Vite + PWA
│  ├─ public/            # imagens, ícones, sons, modelos e assets estáticos
│  └─ src/               # páginas, componentes, estilos e lógica do site
├─ server/               # API Express, rotas, dados e integrações
├─ scripts/              # build e scripts auxiliares (ex.: R6, LOCAUS-PC)
├─ supabase-schema.sql   # esquema base da base de dados
├─ supabase-content-schema.sql
├─ vercel.json           # configuração de build, rewrites e função
└─ .github/workflows/    # automações GitHub Actions
```

## Desenvolvimento local

Requisitos: **Node.js 20+** e, para as funcionalidades de base de dados, um projeto Supabase/PostgreSQL configurado.

```bash
# dependências da raiz e do cliente
npm install
npm --prefix client install

# configuração local (não commitar)
# cria server/.env com as variáveis necessárias (Supabase, SMTP, YouTube, etc.)

# construir o frontend e arrancar a API
npm run build
npm start
# API/site em http://localhost:3001

# desenvolvimento do frontend com hot reload
npm --prefix client run dev
# em http://localhost:3000 (proxy /api -> localhost:3001)
```

As variáveis sensíveis (Supabase, SMTP, YouTube, etc.) devem ficar em `server/.env` localmente e nas **Environment Variables** da Vercel em produção. Nunca commitar `.env`.

O tema **Studio** é o tema único do site: superfícies escuras (`#090a0e`), dourado champanhe (`#d9b674`), tipografia editorial (Instrument Serif + Manrope + JetBrains Mono), sem animações contínuas e com foco em acessibilidade. Os tokens, componentes e regras estão documentados em [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md).

### Tema, desempenho e PWA

- **Identidade:** logo e ícones PWA (`logo-mark.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `icon.svg`) gerados a partir de `design-pessoas-logo/01-carro-sandwich.jpg`.
- **Performance:** imagens grandes convertidas para WebP, fontes decorativas adiadas, *boot splash* removido, `framer-motion` substituído por `motion-lite`, animações CSS desligadas no Studio, carrossel/canvas/3D adiados na Home mobile e Panorama360 carregado por evento.
- **Acessibilidade:** tabelas e formulários com rótulos/ajuda/erros, contraste e tamanho mínimo de texto auditados, foco visível e `prefers-reduced-motion` respeitado.
- **PWA:** service worker `locaus-v45` com os novos ícones e `offline.html` atualizado.

## Deploy

O deploy é automático na Vercel a cada push para `main`:

- **Build command:** `npm run build` — instala/compila o cliente e gera `client/dist`.
- **Output directory:** `client/dist`.
- **API:** `api/index.js` expõe o servidor Express como função serverless.
- **Ficheiros necessários à função:** definidos em `includeFiles` no `vercel.json`.

Os downloads do Port Hub e da Paginação são redirecionados diretamente para as releases oficiais no GitHub; o repositório do Locaus mantém-se leve e sem binários grandes de terceiros.
