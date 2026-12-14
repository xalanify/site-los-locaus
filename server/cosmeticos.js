/* ============================================================
   LOJA DE COSMÉTICOS (aberta a todos os membros)
   ------------------------------------------------------------
   Os cosméticos pagam-se com ACERTOS das previsões (R6 + CS2).
   Comprar desconta os acertos disponíveis, mas NÃO altera a
   classificação total: essa continua a contar todos os acertos.

   Só há três categorias: cores de nome, cartas e estilos de
   perfil. Os estilos de perfil estão marcados "Em breve" e ainda
   não podem ser comprados.

   Tabela: cosmeticos_compras (uma linha por item comprado)
   ============================================================ */
const { getDb } = require('./database');

const CORES_TODAS = [
  { id: 'cor-red', nome: 'Red Tiger', valor: 'red', custo: 7, cor: '#ef4444' },
  { id: 'cor-green', nome: 'Green Tiger', valor: 'green', custo: 8, cor: '#22c55e' },
  { id: 'cor-obsidian', nome: 'Obsidian (MW2019)', valor: 'obsidian', custo: 26, cor: '#334155' },
  { id: 'cor-pink', nome: 'Rosa', valor: 'pink', custo: 9, cor: '#ec4899' },
  { id: 'cor-cyan', nome: 'Ciano', valor: 'cyan', custo: 10, cor: '#22d3ee' },
  { id: 'cor-gold', nome: 'Gold (BO1)', valor: 'gold', custo: 38, cor: '#f59e0b' },
  { id: 'cor-damascus', nome: 'Damascus (MW19)', valor: 'damascus', custo: 22, cor: '#60a5fa' },
  { id: 'cor-interstellar', nome: 'Interstellar', valor: 'interstellar', custo: 32, cor: '#818cf8' },
  { id: 'cor-darkmatter', nome: 'Dark Matter', valor: 'darkmatter', custo: 24, cor: '#a855f7' },
  { id: 'cor-platinum', nome: 'Platinum', valor: 'platinum', custo: 20, cor: '#cbd5e1' },
  { id: 'cor-diamond', nome: 'Diamond (BO2)', valor: 'diamond', custo: 28, cor: '#fde68a' },
  { id: 'cor-chrome', nome: 'Chrome', valor: 'chrome', custo: 25, cor: '#e5e7eb' },
  { id: 'cor-rainbow', nome: 'Dark Aether', valor: 'rainbow', custo: 34, cor: '#c084fc' },
  /* Artes novas (imagens em client/public/camo/arte-*.jpg) */
  { id: 'cor-arte-topo', nome: 'Topográfico', valor: 'arte-topo', custo: 120, cor: '#ff7a59' },
  { id: 'cor-arte-nebula', nome: 'Nebulosa', valor: 'arte-nebula', custo: 122, cor: '#a855f7' },
  { id: 'cor-arte-neon', nome: 'Neon Flux', valor: 'arte-neon', custo: 124, cor: '#67e8f9' },
  { id: 'cor-arte-tempestade', nome: 'Tempestade', valor: 'arte-tempestade', custo: 126, cor: '#ff3b3b' },
  { id: 'cor-arte-brasas', nome: 'Brasas', valor: 'arte-brasas', custo: 128, cor: '#ef4444' },
  { id: 'cor-arte-galaxia', nome: 'Galáxia', valor: 'arte-galaxia', custo: 130, cor: '#f472b6' },
  { id: 'cor-arte-cristal', nome: 'Cristal', valor: 'arte-cristal', custo: 132, cor: '#a78bfa' },
  { id: 'cor-arte-metal', nome: 'Hex Metal', valor: 'arte-metal', custo: 134, cor: '#cbd5e1' },
  { id: 'cor-arte-hipnose', nome: 'Hipnose', valor: 'arte-hipnose', custo: 150, cor: '#a855f7' },
  { id: 'cor-arte-eter', nome: 'Éter', valor: 'arte-eter', custo: 152, cor: '#818cf8' },
  { id: 'cor-arte-rubra', nome: 'Rubra', valor: 'arte-rubra', custo: 154, cor: '#dc2626' },
  { id: 'cor-arte-cromo', nome: 'Cromo Líquido', valor: 'arte-cromo', custo: 158, cor: '#e5e7eb' },
  { id: 'cor-arte-malaquite', nome: 'Malaquite', valor: 'arte-malaquite', custo: 160, cor: '#10b981' },
  { id: 'cor-arte-filigrana', nome: 'Filigrana', valor: 'arte-filigrana', custo: 162, cor: '#bfdbfe' },
  { id: 'cor-arte-dragao', nome: 'Dragão', valor: 'arte-dragao', custo: 164, cor: '#ef4444' },
  { id: 'cor-arte-estrela', nome: 'Estrela', valor: 'arte-estrela', custo: 166, cor: '#dc2626' },
  { id: 'cor-arte-ouro', nome: 'Ouro', valor: 'arte-ouro', custo: 168, cor: '#f5c542' },
  { id: 'cor-arte-inverno', nome: 'Inverno', valor: 'arte-inverno', custo: 174, cor: '#bfdbfe' },
  { id: 'cor-arte-vela', nome: 'Vela', valor: 'arte-vela', custo: 178, cor: '#93c5fd' },
  { id: 'cor-arte-siberia', nome: 'Sibéria', valor: 'arte-siberia', custo: 180, cor: '#e5e7eb' },
  { id: 'cor-arte-mercurio', nome: 'Mercúrio', valor: 'arte-mercurio', custo: 182, cor: '#cbd5e1' },
  { id: 'cor-arte-marmore', nome: 'Mármore', valor: 'arte-marmore', custo: 184, cor: '#1d4ed8' },
  { id: 'cor-arte-tinta', nome: 'Tinta', valor: 'arte-tinta', custo: 186, cor: '#14b8a6' },
  { id: 'cor-arte-asfalto', nome: 'Asfalto', valor: 'arte-asfalto', custo: 188, cor: '#64748b' },
  { id: 'cor-arte-ouro-negro', nome: 'Ouro Negro', valor: 'arte-ouro-negro', custo: 190, cor: '#b45309' },
  { id: 'cor-arte-glitch', nome: 'Glitch', valor: 'arte-glitch', custo: 192, cor: '#ef4444' },
  { id: 'cor-arte-anjo', nome: 'Anjo', valor: 'arte-anjo', custo: 194, cor: '#a1a1aa' },
  { id: 'cor-arte-teia', nome: 'Teia', valor: 'arte-teia', custo: 196, cor: '#cbd5e1' },
  { id: 'cor-arte-suspenso', nome: 'Suspenso', valor: 'arte-suspenso', custo: 198, cor: '#e5e7eb' },
  { id: 'cor-arte-prisma', nome: 'Prisma', valor: 'arte-prisma', custo: 200, cor: '#e0f2fe' },
];

/* Normaliza nomes para podermos retirar itens por nome (sem acentos). */
const normNome = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^carta\s+/, '')
    .trim();

const CORES_REMOVER = new Set([
  'cristal', 'hex metal', 'mercurio', 'anjo', 'ouro', 'teia', 'ouro negro',
  'roxo camuflado', 'galaxia', 'prisma', 'rubra', 'filigrana', 'topografico',
  'vela', 'neon camuflado', 'green tiger camuflado', 'desert camuflado',
  /* retiradas a pedido */
  'asfalto', 'suspenso', 'damascus camuflado', 'hipnose', 'nebulosa',
  'platinum camuflado', 'inverno', 'estrela', 'chrome camuflado', 'tempestade',
  'malaquite', 'interstellar camuflado', 'brasas', 'cromo liquido',
  'vermelho camuflado', 'chrome', 'azul camuflado', 'zebra camuflado',
  'platinum', 'red tiger camuflado', 'hex camuflado', 'digital camuflado',
  'urban camuflado', 'woodland camuflado',
  /* retiradas a pedido (nomes) */
  'obsidian camuflado', 'marmore', 'dragao',
]);

const CORES = CORES_TODAS.filter((c) => !CORES_REMOVER.has(normNome(c.nome)));

/* Camuflagens: textura real aplicada às letras (background-clip: text).
   O `valor` coincide com o nome do SVG em client/public/camo/ e com a
   classe .nome-cor-<valor> em index.css. */
const CAMOS_TODAS = [
  { id: 'camo-gold', nome: 'Gold Camuflado', valor: 'camo-gold', custo: 39, cor: '#f5c542' },
  { id: 'camo-diamond', nome: 'Diamond Camuflado', valor: 'camo-diamond', custo: 33, cor: '#fde68a' },
  { id: 'camo-damascus', nome: 'Damascus Camuflado', valor: 'camo-damascus', custo: 23, cor: '#60a5fa' },
  { id: 'camo-darkmatter', nome: 'Dark Matter Camuflado', valor: 'camo-darkmatter', custo: 27, cor: '#a855f7' },
  { id: 'camo-interstellar', nome: 'Interstellar Camuflado', valor: 'camo-interstellar', custo: 31, cor: '#818cf8' },
  { id: 'camo-chrome', nome: 'Chrome Camuflado', valor: 'camo-chrome', custo: 35, cor: '#e5e7eb' },
  { id: 'camo-platinum', nome: 'Platinum Camuflado', valor: 'camo-platinum', custo: 21, cor: '#cbd5e1' },
  { id: 'camo-obsidian', nome: 'Obsidian Camuflado', valor: 'camo-obsidian', custo: 19, cor: '#334155' },
  { id: 'camo-redtiger', nome: 'Red Tiger Camuflado', valor: 'camo-redtiger', custo: 12, cor: '#ef4444' },
  { id: 'camo-greentiger', nome: 'Green Tiger Camuflado', valor: 'camo-greentiger', custo: 13, cor: '#22c55e' },
  { id: 'camo-digital', nome: 'Digital Camuflado', valor: 'camo-digital', custo: 14, cor: '#6b7f3a' },
  { id: 'camo-hex', nome: 'Hex Camuflado', valor: 'camo-hex', custo: 15, cor: '#f5c542' },
  { id: 'camo-woodland', nome: 'Woodland Camuflado', valor: 'camo-woodland', custo: 16, cor: '#3f5e2a' },
  { id: 'camo-desert', nome: 'Desert Camuflado', valor: 'camo-desert', custo: 17, cor: '#b08a55' },
  { id: 'camo-urban', nome: 'Urban Camuflado', valor: 'camo-urban', custo: 18, cor: '#6b6b6b' },
  { id: 'camo-neon', nome: 'Neon Camuflado', valor: 'camo-neon', custo: 36, cor: '#e879f9' },
  { id: 'camo-zebra', nome: 'Zebra Camuflado', valor: 'camo-zebra', custo: 37, cor: '#f5f5f5' },
  { id: 'camo-blue', nome: 'Azul Camuflado', valor: 'camo-blue', custo: 30, cor: '#3aa0d8' },
  { id: 'camo-red', nome: 'Vermelho Camuflado', valor: 'camo-red', custo: 29, cor: '#b91c1c' },
  { id: 'camo-purple', nome: 'Roxo Camuflado', valor: 'camo-purple', custo: 40, cor: '#a855f7' },
].map((x) => ({ ...x, textura: true }));

const CAMOS = CAMOS_TODAS.filter((c) => !CORES_REMOVER.has(normNome(c.nome)));

/* Cartas de perfil — mudam o estilo do cartão do perfil. */
const CARTAS_TODAS = [
  { id: 'carta-license', nome: 'Carta Aimer License', valor: 'license', custo: 50, cor: '#e4e4e7' },
  { id: 'carta-kova', nome: 'Carta Kova', valor: 'kova', custo: 52, cor: '#a1a1aa' },
  { id: 'carta-neon', nome: 'Carta Neon', valor: 'neon', custo: 55, cor: '#e879f9' },
  { id: 'carta-dvd', nome: 'Carta Red DVD', valor: 'dvd', custo: 58, cor: '#ff4d4d' },
  { id: 'carta-felony', nome: 'Carta Felony', valor: 'felony', custo: 60, cor: '#c084fc' },
  { id: 'carta-blood', nome: 'Carta Blood', valor: 'blood', custo: 62, cor: '#ff3b3b' },
  { id: 'carta-cosmic', nome: 'Carta Cosmic', valor: 'cosmic', custo: 65, cor: '#60a5fa' },
  { id: 'carta-crimson', nome: 'Carta Crimson', valor: 'crimson', custo: 68, cor: '#ef4444' },
  { id: 'carta-violet', nome: 'Carta Violet', valor: 'violet', custo: 70, cor: '#c084fc' },
  { id: 'carta-sleepin', nome: 'Carta Sleepin', valor: 'sleepin', custo: 75, cor: '#e4e4e7' },
  { id: 'carta-river', nome: 'Carta River', valor: 'river', custo: 80, cor: '#f9a8d4' },
  /* Cartas com as artes novas */
  { id: 'carta-arte-topo', nome: 'Carta Topográfica', valor: 'arte-topo', custo: 85, cor: '#ff7a59' },
  { id: 'carta-arte-nebula', nome: 'Carta Nebulosa', valor: 'arte-nebula', custo: 87, cor: '#a855f7' },
  { id: 'carta-arte-neon', nome: 'Carta Neon Flux', valor: 'arte-neon', custo: 89, cor: '#67e8f9' },
  { id: 'carta-arte-tempestade', nome: 'Carta Tempestade', valor: 'arte-tempestade', custo: 91, cor: '#ff3b3b' },
  { id: 'carta-arte-tranzit', nome: 'Carta Tranzit', valor: 'arte-tranzit', custo: 105, cor: '#d9a441' },
  { id: 'carta-arte-hipnose', nome: 'Carta Hipnose', valor: 'arte-hipnose', custo: 120, cor: '#c084fc' },
  { id: 'carta-arte-eter', nome: 'Carta Éter', valor: 'arte-eter', custo: 125, cor: '#818cf8' },
  { id: 'carta-arte-rubra', nome: 'Carta Rubra', valor: 'arte-rubra', custo: 130, cor: '#dc2626' },
  { id: 'carta-arte-cromo', nome: 'Carta Cromo', valor: 'arte-cromo', custo: 140, cor: '#e5e7eb' },
  { id: 'carta-arte-malaquite', nome: 'Carta Malaquite', valor: 'arte-malaquite', custo: 145, cor: '#10b981' },
  { id: 'carta-arte-filigrana', nome: 'Carta Filigrana', valor: 'arte-filigrana', custo: 150, cor: '#bfdbfe' },
  { id: 'carta-arte-dragao', nome: 'Carta Dragão', valor: 'arte-dragao', custo: 155, cor: '#ef4444' },
  { id: 'carta-arte-estrela', nome: 'Carta Estrela', valor: 'arte-estrela', custo: 160, cor: '#dc2626' },
  { id: 'carta-arte-ouro', nome: 'Carta Ouro', valor: 'arte-ouro', custo: 165, cor: '#f5c542' },
  { id: 'carta-arte-vidro', nome: 'Carta Vidro', valor: 'arte-vidro', custo: 170, cor: '#e2e8f0' },
  { id: 'carta-arte-operador', nome: 'Carta Operador', valor: 'arte-operador', custo: 175, cor: '#a1a1aa' },
  { id: 'carta-arte-inverno', nome: 'Carta Inverno', valor: 'arte-inverno', custo: 180, cor: '#bfdbfe' },
  { id: 'carta-arte-corrente', nome: 'Carta Corrente', valor: 'arte-corrente', custo: 185, cor: '#94a3b8' },
  { id: 'carta-arte-vela', nome: 'Carta Vela', valor: 'arte-vela', custo: 190, cor: '#93c5fd' },
  { id: 'carta-arte-siberia', nome: 'Carta Sibéria', valor: 'arte-siberia', custo: 195, cor: '#e5e7eb' },
  { id: 'carta-arte-mercurio', nome: 'Carta Mercúrio', valor: 'arte-mercurio', custo: 200, cor: '#cbd5e1' },
  { id: 'carta-arte-marmore', nome: 'Carta Mármore', valor: 'arte-marmore', custo: 205, cor: '#1d4ed8' },
  { id: 'carta-arte-tinta', nome: 'Carta Tinta', valor: 'arte-tinta', custo: 210, cor: '#14b8a6' },
  { id: 'carta-arte-asfalto', nome: 'Carta Asfalto', valor: 'arte-asfalto', custo: 215, cor: '#64748b' },
  { id: 'carta-arte-ouro-negro', nome: 'Carta Ouro Negro', valor: 'arte-ouro-negro', custo: 220, cor: '#b45309' },
  { id: 'carta-arte-glitch', nome: 'Carta Glitch', valor: 'arte-glitch', custo: 225, cor: '#ef4444' },
  { id: 'carta-arte-anjo', nome: 'Carta Anjo', valor: 'arte-anjo', custo: 230, cor: '#a1a1aa' },
  { id: 'carta-arte-teia', nome: 'Carta Teia', valor: 'arte-teia', custo: 235, cor: '#cbd5e1' },
  { id: 'carta-arte-suspenso', nome: 'Carta Suspenso', valor: 'arte-suspenso', custo: 240, cor: '#e5e7eb' },
  { id: 'carta-arte-prisma', nome: 'Carta Prisma', valor: 'arte-prisma', custo: 245, cor: '#e0f2fe' },
  /* Cartas com música (hover) — fotografias + tema sonoro */
  { id: 'carta-supra', nome: 'Carta Supra', valor: 'supra', custo: 330, cor: '#ff6a00' },
  { id: 'carta-nfs', nome: 'Carta Underground', valor: 'nfs', custo: 345, cor: '#a855f7' },
  { id: 'carta-niko', nome: 'Carta Niko', valor: 'niko', custo: 355, cor: '#e5e7eb' },
  { id: 'carta-gta5g', nome: 'Carta GTA V', valor: 'gta5g', custo: 375, cor: '#e0b25a' },
  /* Cartas com design próprio — brilho animado e edição Ferrari. */
  { id: 'carta-brilho', nome: 'Carta Brilho', valor: 'brilho', custo: 395, cor: '#ffe9a8' },
  { id: 'carta-ferrari', nome: 'Carta Ferrari', valor: 'ferrari', custo: 410, cor: '#ef4444' },

  /* Carta exclusiva do Enigma — 1/1, não é vendida na loja nem no mercado.
     Só o vencedor a recebe; se a vender, passa a ser do comprador. */
  {
    id: 'carta-enigma-cromada',
    nome: 'Carta do Enigma',
    valor: 'cromada',
    custo: 100,
    cor: '#dbe3ee',
    exclusivo: true,
  },
  {
    id: 'carta-enigma2',
    nome: 'Carta do Enigma 2',
    valor: 'enigma2',
    custo: 0,
    cor: '#f5c542',
    exclusivo: true,
  },
];

/* Cartas retiradas por pedido do admin. */
const CARTAS_REMOVER = new Set([
  'dragao', 'inverno', 'tempestade', 'nebulosa', 'cromo', 'vidro', 'corrente',
  'anjo', 'ouro', 'vela', 'ouro negro', 'suspenso', 'prisma', 'hipnose', 'asfalto',
  'rubra', 'sleepin', 'topografica', 'violet', 'river', 'cosmic', 'kova', 'felony',
  'blood', 'cismon', 'crimson', 'aimer license', 'mercurio', 'eter', 'marmore', 'neon', 'tinta',
  'arte-neon', 'neon flux', 'operador', 'teia',
  /* cartas retiradas a pedido */
  'filigrana',
  'malaquite',
]);

/* Cartas novas com foto — design TCG inspirado nas cartas de Pokémon.
   As imagens estão em client/public/cartas/. */
const CARTAS_FOTO = [
  {
    id: 'carta-foto-worldatwar',
    nome: 'Carta World at War',
    valor: 'foto-guerra',
    custo: 126,
    cor: '#d6c98a',
  },
  {
    id: 'carta-foto-olhos',
    nome: 'Carta Olhar',
    valor: 'foto-olhos',
    custo: 130,
    cor: '#c084fc',
  },
];

const CARTAS_G6 = [
  { id: 'carta-g6-vigia', nome: 'Carta Vigia', valor: 'g6vigia', custo: 430, cor: '#d9b36a' },
  { id: 'carta-g6-pixel', nome: 'Carta Pixel', valor: 'g6pixel', custo: 435, cor: '#ff2448' },
  { id: 'carta-g6-verao', nome: 'Carta Verão', valor: 'g6verao', custo: 445, cor: '#ff9a5c' },
];

const CARTAS = [
  ...CARTAS_TODAS.filter((c) => !CARTAS_REMOVER.has(normNome(c.nome))),
  ...CARTAS_FOTO,
  ...CARTAS_G6,
];

/* Estilos de perfil — mudam o design da página de perfil.
   Ainda estão "Em breve": aparecem na loja mas não podem ser comprados. */
const ESTILOS = [
  { id: 'estilo-felony', nome: 'Estilo Felony', valor: 'felony', custo: 120, cor: '#f5f5f5', emBreve: true },
  { id: 'estilo-neon', nome: 'Estilo Neon', valor: 'neon', custo: 125, cor: '#e879f9', emBreve: true },
  { id: 'estilo-blood', nome: 'Estilo Blood', valor: 'blood', custo: 130, cor: '#ff2d2d', emBreve: true },
  { id: 'estilo-cosmic', nome: 'Estilo Cosmic', valor: 'cosmic', custo: 135, cor: '#60a5fa', emBreve: true },
  { id: 'estilo-crimson', nome: 'Estilo Crimson', valor: 'crimson', custo: 140, cor: '#ef4444', emBreve: true },
  // Coleção nova (7) — aproximações dos layouts de perfil da referência
  { id: 'estilo-m1key', nome: 'Estilo M1KEY', valor: 'm1key', custo: 120, cor: '#ef4444', emBreve: true },
  { id: 'estilo-monarcs', nome: 'Estilo Monarcs', valor: 'monarcs', custo: 122, cor: '#ddd6c8', emBreve: true },
  { id: 'estilo-pyvno', nome: 'Estilo Pyvno', valor: 'pyvno', custo: 126, cor: '#a78bfa', emBreve: true },
  { id: 'estilo-speedy', nome: 'Estilo Speedy', valor: 'speedy', custo: 128, cor: '#facc15', emBreve: true },
  { id: 'estilo-lafayette', nome: 'Estilo Lafayette', valor: 'lafayette', custo: 134, cor: '#d4af37', emBreve: true },
  { id: 'estilo-saowur', nome: 'Estilo Saowur', valor: 'saowur', custo: 136, cor: '#f472b6', emBreve: true },
  { id: 'estilo-kichies', nome: 'Estilo Kichies', valor: 'kichies', custo: 140, cor: '#22c55e', emBreve: true },
];

/* Hierarquia das cores de nome:
   - estáticas (simples) -> mais baratas
   - animadas/texturadas -> mais caras
   - exceções (as 4 camuflagens premium) -> as mais caras de todas */
const CORES_ESTATICAS = new Set(['cor-red', 'cor-green', 'cor-pink', 'cor-cyan']);
const CORES_EXCECAO = new Set([
  'cor-darkmatter',
  'cor-damascus',
  'cor-obsidian',
  'camo-darkmatter',
  'camo-damascus',
  'camo-purple',
  'camo-gold',
]);

const nivelCor = (item) => {
  if (CORES_EXCECAO.has(item.id)) return 2;
  if (String(item.valor || '').startsWith('arte-')) return 2;
  if (CORES_ESTATICAS.has(item.id)) return 0;
  return 1;
};

/* As 7 artes mais recentes ficam com valores altos (cores e cartas). */
const PRECOS_ALTOS = {
  'cor-arte-asfalto': 220,
  'cor-arte-ouro-negro': 235,
  'cor-arte-glitch': 250,
  'cor-arte-anjo': 265,
  'cor-arte-teia': 280,
  'cor-arte-suspenso': 295,
  'cor-arte-prisma': 310,
  'carta-arte-asfalto': 280,
  'carta-arte-ouro-negro': 300,
  'carta-arte-glitch': 320,
  'carta-arte-anjo': 340,
  'carta-arte-teia': 360,
  'carta-arte-suspenso': 380,
  'carta-arte-prisma': 400,
};
const comPrecoAlto = (x) => (PRECOS_ALTOS[x.id] ? { ...x, custo: PRECOS_ALTOS[x.id] } : x);

/* ------------------------------------------------------------
   Escada de preços (pedido do admin):
   - cores de nome: 10, 13, 16, 19, ... (+3)
   - cartas:        40, 42, 44, 46, ... (+2)
   As estáticas ficam em baixo, as animadas no meio e as quatro
   exceções no topo.
   ------------------------------------------------------------ */
function comEscada(lista, inicio, passo) {
  const ordem = [...lista].sort((a, b) => {
    const na = nivelCor(a);
    const nb = nivelCor(b);
    if (na !== nb) return na - nb;
    return a.custo - b.custo;
  });
  return ordem.map((x, i) => ({ ...x, custo: inicio + passo * i }));
}

const PRECOS_FIXOS = {
  'cor-obsidian': 17,
};
const comPrecoFixo = (x) => (PRECOS_FIXOS[x.id] ? { ...x, custo: PRECOS_FIXOS[x.id] } : x);

const NOMES_PRECO = comEscada([...CORES, ...CAMOS], 10, 3).map(comPrecoAlto).map(comPrecoFixo);
const CORES_PRECO = NOMES_PRECO.filter((x) => CORES.some((c) => c.id === x.id));
const CAMOS_PRECO = NOMES_PRECO.filter((x) => CAMOS.some((c) => c.id === x.id));

/* As cartas com as artes novas ficam num patamar próprio, no topo.
   A Carta Tranzit é peça de colecionador: fica sozinha acima de todas. */
const CARTA_TRANZIT = CARTAS.find((x) => x.id === 'carta-arte-tranzit');
const CARTAS_ARTE = CARTAS.filter(
  (x) => String(x.valor || '').startsWith('arte-') && x.id !== 'carta-arte-tranzit',
);
const CARTAS_NORMAIS = CARTAS.filter((x) => !String(x.valor || '').startsWith('arte-'));
const CARTAS_PRECO = [
  ...comEscada(CARTAS_NORMAIS, 40, 2),
  ...comEscada(CARTAS_ARTE, 90, 4),
  ...(CARTA_TRANZIT ? [{ ...CARTA_TRANZIT, custo: 320 }] : []),
].map(comPrecoAlto);

/* Os banners e os efeitos saíram da loja. Os banners continuam
   disponíveis no editor de perfil; os efeitos já comprados ficam
   guardados na conta, mas deixam de aparecer para compra. */
/* Escala para o mercado: os itens caros ficam distribuídos entre 45 e 90. */
const escalaPreco = (c) => {
  const v = Number(c) || 10;
  if (v <= 45) return Math.round(v);
  const t = Math.min(1, (v - 45) / 300);
  return Math.round(45 + t * 45);
};

const PRECOS_FOTO = {
  'carta-foto-worldatwar': 126,
  'carta-foto-olhos': 130,
  'carta-supra': 96,
  'carta-nfs': 98,
  'carta-niko': 99,
  'carta-gta5g': 101,
  'carta-brilho': 100,
  'carta-ferrari': 100,
  'carta-g6-vigia': 50,
  'carta-g6-pixel': 50,
  'carta-g6-verao': 50,
};


const NOVAS_CARTAS_G6 = new Set(['g6vigia', 'g6pixel', 'g6verao']);

const ITENS_BRUTOS = [
  ...CORES_PRECO.map((x) => ({ ...x, tipo: 'cor', campo: 'name_color' })),
  ...CAMOS_PRECO.map((x) => ({ ...x, tipo: 'cor', campo: 'name_color' })),
  ...CARTAS_PRECO.map((x) => ({ ...x, tipo: 'carta', campo: 'card_style' })),
].map((x) => ({
  ...x,
  custo: PRECOS_FOTO[x.id] ?? escalaPreco(x.custo),
}));

/* Teto do mercado: 50. As cartas ficam sempre acima do resto:
   - cores/nomes: 1..30
   - cartas existentes: 34..46
   - cartas novas G6: 50 (fixo, com pequena oscilação no mercado) */
const _cartasBase = ITENS_BRUTOS.filter(
  (x) => x.tipo === 'carta' && !NOVAS_CARTAS_G6.has(x.valor),
);
const _minCarta = Math.min(..._cartasBase.map((x) => Number(x.custo) || 0));
const _maxCarta = Math.max(..._cartasBase.map((x) => Number(x.custo) || 0));
const _coresBase = ITENS_BRUTOS.filter((x) => x.tipo !== 'carta');
const _minCor = Math.min(..._coresBase.map((x) => Number(x.custo) || 0));
const _maxCor = Math.max(..._coresBase.map((x) => Number(x.custo) || 0));

const ITENS = ITENS_BRUTOS.map((x) => {
  if (NOVAS_CARTAS_G6.has(x.valor)) return { ...x, custo: 50 };
  if (x.tipo === 'carta') {
    const t = _maxCarta === _minCarta ? 0.5 : (Number(x.custo) - _minCarta) / (_maxCarta - _minCarta);
    return { ...x, custo: Math.round(34 + t * 12) };
  }
  const t = _maxCor === _minCor ? 0.5 : (Number(x.custo) - _minCor) / (_maxCor - _minCor);
  return { ...x, custo: Math.max(1, Math.round(1 + t * 29)) };
});

const POR_ID = new Map(ITENS.map((x) => [x.id, x]));

let tabela = null;
function garantirTabela() {
  if (!tabela) {
    tabela = getDb()
      .exec(`
        CREATE TABLE IF NOT EXISTS public.cosmeticos_compras (
          id bigint generated always as identity primary key,
          user_id bigint not null references public.users(id) on delete cascade,
          item_id text not null,
          tipo text not null,
          custo integer not null,
          comprado_em timestamptz not null default now(),
          unique (user_id, item_id)
        );
        CREATE INDEX IF NOT EXISTS cosmeticos_user_idx ON public.cosmeticos_compras (user_id);
      `)
      .then(() => true)
      .catch(() => false);
  }
  return tabela;
}

async function acertosDe(uid) {
  const db = getDb();
  const row = await db
    .prepare(
      `SELECT
         COALESCE(SUM(base), 0)::int AS base,
         COALESCE(SUM(payout), 0)::int AS payout,
         COALESCE(SUM(stakes), 0)::int AS stakes
       FROM (
         SELECT
           count(*) FILTER (WHERE correct IS TRUE AND COALESCE(stake, 0) = 0)::int AS base,
           COALESCE(SUM(CASE WHEN correct IS TRUE AND COALESCE(stake, 0) > 0 THEN 2 * stake ELSE 0 END), 0)::int AS payout,
           COALESCE(SUM(COALESCE(stake, 0)), 0)::int AS stakes
         FROM r6_predictions WHERE user_id = ?
         UNION ALL
         SELECT
           count(*) FILTER (WHERE correct IS TRUE AND COALESCE(stake, 0) = 0)::int AS base,
           COALESCE(SUM(CASE WHEN correct IS TRUE AND COALESCE(stake, 0) > 0 THEN 2 * stake ELSE 0 END), 0)::int AS payout,
           COALESCE(SUM(COALESCE(stake, 0)), 0)::int AS stakes
         FROM cs2_predictions WHERE user_id = ?
       ) x`,
    )
    .get(uid, uid);
  const base = Number(row && row.base) || 0;
  const payout = Number(row && row.payout) || 0;
  const stakes = Number(row && row.stakes) || 0;
  return Math.max(0, base + payout - stakes);
}

async function gastosDe(uid) {
  const db = getDb();
  const row = await db
    .prepare(
      'SELECT COALESCE(SUM(custo), 0)::int AS gastos FROM public.cosmeticos_compras WHERE user_id = ?',
    )
    .get(uid);
  return Number(row && row.gastos) || 0;
}

/* Valor atual do inventário: cartas + cores de nome que o membro
   tem neste momento. Se vender um item, a linha sai de
   cosmeticos_compras e o valor deixa de contar. */
async function valorInventario(uid) {
  try {
    const db = getDb();
    const rows = await db
      .prepare(
        `SELECT cc.item_id, cc.custo, mp.preco
           FROM public.cosmeticos_compras cc
           LEFT JOIN public.mercado_precos mp ON mp.item_id = cc.item_id
          WHERE cc.user_id = ?
            AND cc.tipo IN ('carta', 'cor')`,
      )
      .all(uid);
    return Math.round(
      rows.reduce((soma, r) => {
        const item = POR_ID.get(r.item_id);
        const valor = Number(r.preco) || Number(r.custo) || Number(item && item.custo) || 0;
        return soma + valor;
      }, 0),
    );
  } catch {
    return 0;
  }
}

/* Créditos do mercado (vendas). Positivo = entrou dinheiro,
   negativo = gasto numa compra do mercado. */
async function creditosDe(uid) {
  try {
    const row = await getDb()
      .prepare('SELECT COALESCE(SUM(valor), 0) AS c FROM public.mercado_ledger WHERE user_id = ?')
      .get(uid);
    return Math.round(Number(row && row.c) || 0);
  } catch {
    return 0;
  }
}

async function listar(uid) {
  await garantirTabela();
  const db = getDb();
  const compras = await db
    .prepare('SELECT item_id, comprado_em FROM public.cosmeticos_compras WHERE user_id = ?')
    .all(uid);
  const comprados = new Set(compras.map((c) => c.item_id));
  const perfil = await db
    .prepare(
      'SELECT name_color, name_effect, banner_id, card_style, profile_style FROM user_profiles WHERE user_id = ?',
    )
    .get(uid)
    .catch(() => null);

  const acertos = await acertosDe(uid);
  const gastos = await gastosDe(uid);
  const creditos = await creditosDe(uid);

  return {
    acertos,
    gastos,
    creditos,
    disponiveis: Math.max(0, acertos - gastos + creditos),
    perfil: perfil || {
      name_color: null,
      name_effect: null,
      banner_id: null,
      card_style: 'padrao',
      profile_style: 'padrao',
    },
    itens: [...ITENS]
      .sort((a, b) => a.custo - b.custo || String(a.nome).localeCompare(String(b.nome), 'pt'))
      .map((x) => ({
        ...x,
        comprado: comprados.has(x.id),
        equipado: Boolean(perfil && perfil[x.campo] === x.valor),
      })),
  };
}

/* Saldo de Moedas Locaus (1 acerto = 1 moeda). Igual para a loja e
   para o indicador do site; os acertos continuam a contar na
   classificação — só as moedas é que são gastas. */
async function saldo(uid) {
  await garantirTabela();
  const acertos = await acertosDe(uid);
  const gastos = await gastosDe(uid);
  const creditos = await creditosDe(uid);
  return { acertos, gastos, creditos, disponiveis: Math.max(0, acertos - gastos + creditos) };
}

async function comprar(uid, itemId) {
  await garantirTabela();
  const item = POR_ID.get(String(itemId || ''));
  if (!item) throw new Error('Item inválido.');
  if (item.exclusivo) throw new Error('Este item é exclusivo do vencedor do enigma.');
  if (item.emBreve) throw new Error('Este estilo de perfil chega em breve.');

  const db = getDb();
  const ja = await db
    .prepare('SELECT 1 FROM public.cosmeticos_compras WHERE user_id = ? AND item_id = ?')
    .get(uid, item.id);
  if (ja) throw new Error('Já tens este cosmético.');

  const acertos = await acertosDe(uid);
  const gastos = await gastosDe(uid);
  const disponiveis = Math.max(0, acertos - gastos);
  if (disponiveis < item.custo) {
    throw new Error(
      `Faltam ${item.custo - disponiveis} moeda(s) Locaus. Tens ${disponiveis} disponíveis.`,
    );
  }

  await db
    .prepare(
      'INSERT INTO public.cosmeticos_compras (user_id, item_id, tipo, custo) VALUES (?, ?, ?, ?)',
    )
    .run(uid, item.id, item.tipo, item.custo);

  return listar(uid);
}

async function aplicar(uid, itemId) {
  await garantirTabela();
  const item = POR_ID.get(String(itemId || ''));
  if (!item) throw new Error('Item inválido.');

  const db = getDb();
  const comprado = await db
    .prepare('SELECT 1 FROM public.cosmeticos_compras WHERE user_id = ? AND item_id = ?')
    .get(uid, item.id);
  if (!comprado) throw new Error('Compra este cosmético primeiro.');

  await db
    .prepare(
      `INSERT INTO public.user_profiles (user_id, ${item.campo}) VALUES (?, ?)
       ON CONFLICT (user_id) DO UPDATE SET ${item.campo} = EXCLUDED.${item.campo}`,
    )
    .run(uid, item.valor);

  return listar(uid);
}

/* Itens que o membro já comprou (para equipar no editor de perfil,
   mesmo com a loja fechada). */
async function meus(uid) {
  await garantirTabela();
  const compras = await getDb()
    .prepare('SELECT item_id FROM public.cosmeticos_compras WHERE user_id = ?')
    .all(uid);
  const ids = new Set(compras.map((c) => c.item_id));
  return {
    itens: ITENS.filter((x) => ids.has(x.id)).map((x) => ({
      id: x.id,
      tipo: x.tipo,
      nome: x.nome,
      valor: x.valor,
      cor: x.cor,
    })),
  };
}

/** O membro possui este cosmético? (usado ao equipar no perfil) */
async function podeEquipar(uid, tipo, valor) {
  const alvo = String(valor || '');
  if (!alvo) return false;
  const item = ITENS.find((x) => x.tipo === tipo && x.valor === alvo);
  if (!item) return false;
  await garantirTabela();
  const row = await getDb()
    .prepare('SELECT 1 FROM public.cosmeticos_compras WHERE user_id = ? AND item_id = ?')
    .get(uid, item.id);
  return Boolean(row);
}

/** Existe no catálogo? (admin pode equipar qualquer item) */
function existeValor(tipo, valor) {
  return ITENS.some((x) => x.tipo === tipo && x.valor === String(valor || ''));
}

module.exports = {
  listar,
  comprar,
  aplicar,
  saldo,
  meus,
  podeEquipar,
  existeValor,
  valorInventario,
  ITENS,
};
