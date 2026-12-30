const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../database');
const store = require('../usersStore');
const storage = require('../storage');
const cosmeticos = require('../cosmeticos');
const { MOTIVO: MOTIVO_NATAL } = require('../bonusNatal');
const {
  MOTIVO: MOTIVO_BONUS100,
  VALOR: VALOR_BONUS100,
  garantirTabelasBonus100,
} = require('../bonus100');
const { enviarPush, pushAtivo } = require('../notify');
const { validateEmail } = require('../emailValidate');
const { JWT_SECRET, attachAuth, requireUser, requireAdmin } = require('../middleware/auth');
const { decorateClips } = require('./clips');

const router = express.Router();

const RESERVED = new Set(['me', 'admin', 'login', 'register', 'novo', 'publicacoes', 'perfil']);
const USER_RE = /^[\p{L}\p{N}_. -]{3,20}$/u;
const NICK_RE = /^[\p{L}\p{N}_. -]{1,24}$/u;
const TEMA_RE = /^[a-z0-9_-]{1,32}$/;
const COR_RE = /^#[0-9a-fA-F]{6}$/;
const CORES_NOME = new Set([
  '',
  'gold',
  'diamond',
  'damascus',
  'interstellar',
  'darkmatter',
  'chrome',
  'platinum',
  'obsidian',
  'rainbow',
  'red',
  'green',
  'pink',
  'cyan',
  /* Camuflagens com textura (SVGs em client/public/camo) */
  'camo-gold',
  'camo-diamond',
  'camo-damascus',
  'camo-darkmatter',
  'camo-interstellar',
  'camo-chrome',
  'camo-platinum',
  'camo-obsidian',
  'camo-redtiger',
  'camo-greentiger',
  'camo-digital',
  'camo-hex',
  'camo-woodland',
  'camo-desert',
  'camo-urban',
  'camo-neon',
  'camo-zebra',
  'camo-blue',
  'camo-red',
  'camo-purple',
]);
const EFEITOS_NOME = new Set(['', 'glow', 'blink', 'pulse', 'shimmer']);
const CARD_STYLES = new Set([
  'padrao',
  'license',
  'kova',
  'dvd',
  'felony',
  'neon',
  'blood',
  'cosmic',
  'crimson',
  'violet',
  'sleepin',
  'river',
  'dev',
]);
const PROFILE_STYLES = new Set([
  'padrao',
  'felony',
  'neon',
  'blood',
  'cosmic',
  'crimson',
  'm1key',
  'monarcs',
  'pyvno',
  'speedy',
  'lafayette',
  'saowur',
  'kichies',
]);

/* ---------- fotos de perfil ----------
   O utilizador escolhe uma imagem; o servidor sobe-a para o
   Supabase Storage e associa o link à conta. (O Vercel não tem disco.) */
const BUCKET = 'avatars';
const AVATAR_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
// 4 MB — acima disso ultrapassa o limite de corpo do Vercel (4,5 MB)
const MAX_AVATAR = 4 * 1024 * 1024;

const signUser = (u) =>
  jwt.sign(
    { uid: u.id, username: u.username, ...(u.is_admin ? { admin: true } : {}) },
    JWT_SECRET,
    { expiresIn: '30d' },
  );

/* ------------------------------------------------------------------
   Login automático por dispositivo
   ------------------------------------------------------------------
   Além do token da sessão (30 dias), guardamos um cookie HttpOnly de
   longa duração. Se o localStorage for limpo numa atualização, este
   cookie permite voltar a entrar sem pedir a palavra-passe.
   O cookie só é apagado num logout explícito.
   ------------------------------------------------------------------ */
const DEVICE_COOKIE = 'locaus_device';
const DEVICE_MAX_AGE = 365 * 24 * 60 * 60 * 1000;

const signDevice = (u) =>
  jwt.sign({ uid: u.id, device: true }, JWT_SECRET, { expiresIn: '365d' });

const cookieDe = (req, nome) => {
  const raw = String(req.headers.cookie || '');
  for (const parte of raw.split(';')) {
    const i = parte.indexOf('=');
    if (i < 0) continue;
    if (parte.slice(0, i).trim() === nome) {
      return decodeURIComponent(parte.slice(i + 1));
    }
  }
  return '';
};

const guardarCookieDispositivo = (res, user) => {
  try {
    if (!user || !user.id) return;
    res.cookie(DEVICE_COOKIE, signDevice(user), {
      httpOnly: true,
      sameSite: 'lax',
      secure: String(process.env.NODE_ENV || '').toLowerCase() === 'production',
      maxAge: DEVICE_MAX_AGE,
      path: '/',
    });
  } catch {
    /* sem cookie */
  }
};

const apagarCookieDispositivo = (res) => {
  try {
    res.clearCookie(DEVICE_COOKIE, { path: '/' });
  } catch {
    /* sem cookie */
  }
};

/* Dados extras do perfil (foto + nick no CS2) — guardados no Supabase. */
const parseSocials = (valor) => {
  if (!valor) return {};
  if (typeof valor === 'string') {
    try {
      const d = JSON.parse(valor);
      return d && typeof d === 'object' ? d : {};
    } catch {
      return {};
    }
  }
  return typeof valor === 'object' ? valor : {};
};

const profileOf = async (userId) => {
  try {
    const row = await getDb()
      .prepare(
        `SELECT avatar_url, game_nick, mouse, dpi, bio, banner_id, background_id, musica_id, musica_url, musica_nome, musica_inicio, musica_fim, dynamic_colors, accent_color, name_color, name_effect, borda_cor, fonte_perfil,
                socials, live_platform, live_url, live_since, live_until, live_auto,
                card_style, profile_style, cs2_inventory_eur, presence_override
         FROM user_profiles WHERE user_id = ?`,
      )
      .get(userId);
    const inventario = await cosmeticos.valorInventario(userId).catch(() => 0);
    return {
      avatar_url: (row && row.avatar_url) || null,
      game_nick: (row && row.game_nick) || null,
      mouse: (row && row.mouse) || null,
      dpi: (row && row.dpi) || null,
      bio: (row && row.bio) || null,
      banner_id: (row && row.banner_id) || null,
      background_id: (row && row.background_id) || null,
      musica_id: (row && row.musica_id) || null,
      musica_url: (row && row.musica_url) || null,
      musica_nome: (row && row.musica_nome) || null,
      musica_inicio: row && row.musica_inicio != null ? Number(row.musica_inicio) : 0,
      musica_fim: row && row.musica_fim != null ? Number(row.musica_fim) : 0,
      dynamic_colors: row && row.dynamic_colors != null ? Boolean(row.dynamic_colors) : true,
      accent_color: (row && row.accent_color) || null,
      name_color: (row && row.name_color) || null,
      name_effect: (row && row.name_effect) || null,
      borda_cor: (row && row.borda_cor) || null,
      fonte_perfil: null,
      card_style: (row && row.card_style) || 'padrao',
      profile_style: (row && row.profile_style) || 'padrao',
      cs2_inventory_eur: row && row.cs2_inventory_eur != null ? Number(row.cs2_inventory_eur) : 0,
      inventario_valor: inventario,
      presence_override: (row && row.presence_override) || null,
      socials: parseSocials(row && row.socials),
      live_auto: row && row.live_auto != null ? Boolean(row.live_auto) : true,
      live:
        row && row.live_url && row.live_until && new Date(row.live_until).getTime() > Date.now()
          ? {
              platform: row.live_platform || 'youtube',
              url: row.live_url,
              since: row.live_since || null,
              until: row.live_until,
              manual: true,
            }
          : null,
    };
  } catch {
    return {
      avatar_url: null,
      game_nick: null,
      mouse: null,
      dpi: null,
      bio: null,
      banner_id: null,
      background_id: null,
      musica_id: null,
      musica_url: null,
      musica_nome: null,
      musica_inicio: 0,
      musica_fim: 0,
      dynamic_colors: true,
      accent_color: null,
      name_color: null,
      name_effect: null,
      borda_cor: null,
      fonte_perfil: null,
      card_style: 'padrao',
      profile_style: 'padrao',
      cs2_inventory_eur: 0,
      inventario_valor: 0,
      presence_override: null,
      socials: {},
      live_auto: true,
      live: null,
    };
  }
};

const badgesOf = async (userId) => {
  try {
    const db = getDb();
    const rows = await db
      .prepare('SELECT badge FROM user_badges WHERE user_id = ?')
      .all(userId);
    const lista = rows.map((r) => r.badge);
    /* Distinção secreta do Enigma: 1 por cada semana ganha. */
    try {
      const v = await db
        .prepare('SELECT count(*)::int AS n FROM public.enigma_vencedores WHERE user_id = ?')
        .get(userId);
      const n = Number(v && v.n) || 0;
      if (n > 0) lista.push(`enigma-${n}`);
    } catch {
      /* tabela ainda não existe */
    }
    return lista;
  } catch {
    return [];
  }
};

/* Jogos com conta ligada (só os ids; os nicks ficam no painel admin). */
const gameAccountsOf = async (userId) => {
  try {
    const rows = await getDb()
      .prepare('SELECT DISTINCT game FROM user_game_accounts WHERE user_id = ?')
      .all(userId);
    return rows.map((r) => r.game).filter(Boolean);
  } catch {
    return [];
  }
};

/* Rank atual por jogo, a partir dos snapshots que já temos no servidor. */
const R6_RANKS = require('../data/r6-ranks.json');
const FORTNITE_DATA = require('../data/fortnite.json');
const BF6_DATA = require('../data/bf6.json');

const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
function r6RankIcon(name) {
  const partes = String(name || '').toLowerCase().split(/\s+/);
  const tier = partes[0];
  if (!tier || /no|unranked/.test(tier)) return null;
  const num = ROMAN[partes[1]];
  return `https://trackercdn.com/cdn/r6.tracker.network/ranks/3.0/medium/${tier}${num ? `-${num}` : ''}.png`;
}

const gameRanksOf = async (userId) => {
  try {
    const rows = await getDb()
      .prepare('SELECT game, nick FROM user_game_accounts WHERE user_id = ?')
      .all(userId);
    const conta = await getDb()
      .prepare('SELECT username FROM users WHERE id = ?')
      .get(userId)
      .catch(() => null);
    const username = String((conta && conta.username) || '').toLowerCase();
    const ranks = {};

    // Rainbow Six — rank atual (não o máximo)
    const r6 = [];
    for (const row of rows) {
      if (String(row.game).toLowerCase() !== 'r6') continue;
      const j = R6_RANKS.jogadores && R6_RANKS.jogadores[String(row.nick || '').toLowerCase()];
      if (j) {
        const atual = j.rank && j.rank.name && !/no rank/i.test(j.rank.name) ? j.rank : null;
        const rank = atual || (j.maxRank && !/no rank/i.test(j.maxRank.name || '') ? j.maxRank : null);
        if (rank && rank.name) {
          r6.push({
            name: rank.name,
            points: Number(rank.points ?? rank.rp) || 0,
            tier: String(rank.name).split(' ')[0].toLowerCase(),
            icon: r6RankIcon(rank.name),
          });
        }
      }
    }
    if (r6.length) ranks.r6 = r6.sort((a, b) => b.points - a.points)[0];

    // Fortnite — rank atual mais alto entre os modos atuais
    const fn = [];
    for (const row of rows) {
      if (String(row.game).toLowerCase() !== 'fortnite') continue;
      const j = FORTNITE_DATA.jogadores && FORTNITE_DATA.jogadores[String(row.nick || '').toLowerCase()];
      const listaRanks = (j && j.perfil && j.perfil.ranks) || (j && j.ranks) || [];
      for (const r of listaRanks) {
        const at = r.atualRank;
        if (!at || at.semRank || !at.nome) continue;
        fn.push({
          name: at.nome,
          icon: at.icone || null,
          valor: Number(at.valor) || 0,
          elo: at.elo == null ? null : Number(at.elo),
          modo: r.modo || null,
        });
      }
    }
    if (fn.length) ranks.fortnite = fn.sort((a, b) => b.valor - a.valor)[0];

    // Battlefield 6 — nível de carreira (snapshot tracker.gg)
    const bf = BF6_DATA && BF6_DATA.overview ? BF6_DATA : null;
    const handle = String((bf && bf.handle) || '').toLowerCase();
    if (bf && username && (handle.includes(username) || username.includes(handle))) {
      ranks.bf6 = {
        name: `Nível ${bf.overview.careerPlayerRank}`,
        level: Number(bf.overview.careerPlayerRank) || null,
        tier: 'bf',
      };
    }

    return ranks;
  } catch {
    return {};
  }
};

/* Distinções de overclock lidas da leitura REAL do PC (specs.details.avaliacao).
   Devolve o que o utilizador tem alterado: CPU acima do teto, memórias com
   overclock e/ou perfil XMP ligado. Sem leitura -> null (não mostra nada). */
const distincoesOverclock = async (userId) => {
  try {
    const row = await getDb()
      .prepare('SELECT details, ocultar_xmp FROM user_specs WHERE user_id = ?')
      .get(userId);
    let det = row && row.details;
    if (det && typeof det === 'string') {
      try { det = JSON.parse(det); } catch { det = null; }
    }
    const av = det && det.avaliacao;
    if (!av) return null;
    const ocCpu = av.cpu?.estado === 'overclock';
    const ocRam = av.ram?.estado === 'overclock';
    let xmp = Boolean(av.ram?.tem_xmp || av.ram?.estado === 'xmp');
    // Leitura marcada para esconder XMP (RAM à velocidade do kit).
    if (row && row.ocultar_xmp) xmp = false;
    if (!ocCpu && !ocRam && !xmp) return null;
    return { oc_cpu: ocCpu, oc_ram: ocRam, xmp };
  } catch {
    return null;
  }
};

/* ID visível e sequencial (1..N) pela ordem de entrada.
   O id real da BD pode saltar (contas apagadas); este nunca salta. */
const displayIdOf = async (userId) => {
  try {
    const row = await getDb()
      .prepare("SELECT COUNT(*)::int AS n FROM users WHERE id <= ? AND COALESCE(password_hash, '') NOT LIKE '!%'")
      .get(userId);
    return Number(row && row.n) || null;
  } catch {
    return null;
  }
};

const publicUser = async (u) => {
  const [prof, badges, dist, displayId, jogos, ranks] = await Promise.all([
    profileOf(u.id),
    badgesOf(u.id),
    distincoesOverclock(u.id),
    displayIdOf(u.id),
    gameAccountsOf(u.id),
    gameRanksOf(u.id),
  ]);
  return {
    id: u.id,
    display_id: displayId,
    username: u.username,
    email: u.email || null,
    is_admin: Boolean(u.is_admin),
    // Modo de recuperação ativo pelo admin -> o ecrã de nova pass aparece sempre
    recovery: Boolean(u.recovery),
    created_at: u.created_at,
    ...prof,
    badges,
    distincoes: dist,
    game_accounts: jogos,
    game_ranks: ranks,
  };
};

/* apaga o avatar antigo (R2, base de dados ou Supabase) — best-effort */
function removeAvatarFile(url) {
  if (typeof url !== 'string' || !url) return;
  storage.removeUrl(url).catch(() => {});
}

const ensureProfileRow = (db, uid) =>
  db
    .prepare('INSERT INTO user_profiles (user_id) VALUES (?) ON CONFLICT (user_id) DO NOTHING')
    .run(uid);

function validate(username, password) {
  const name = String(username || '').trim();
  if (!USER_RE.test(name)) {
    return 'O nome tem de ter 3 a 20 caracteres (letras, números, ponto, traço ou espaço).';
  }
  if (RESERVED.has(name.toLowerCase())) return 'Esse nome não está disponível.';
  if (typeof password !== 'string' || password.length < 6) {
    return 'A palavra-passe precisa de pelo menos 6 caracteres.';
  }
  if (password.length > 100) return 'Palavra-passe demasiado longa.';
  return null;
}

// Criar conta (Supabase ou local, conforme usersStore)
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body.username || '').trim();
    const err = validate(name, req.body.password);
    if (err) return res.status(400).json({ error: err });

    // Email obrigatório: formato + domínio tem de receber emails (MX)
    const emailCheck = await validateEmail(req.body.email);
    if (!emailCheck.ok) return res.status(400).json({ error: emailCheck.error });

    const exists = await store.findByUsername(name);
    if (exists) return res.status(409).json({ error: 'Esse nome já está a ser usado.' });

    const emailTaken = await store.findByEmail(emailCheck.email);
    if (emailTaken) return res.status(409).json({ error: 'Esse email já está associado a outra conta.' });

    const hash = bcrypt.hashSync(String(req.body.password), 10);
    const user = await store.createUser(name, hash, emailCheck.email);
    guardarCookieDispositivo(res, user);
    res.json({ token: signUser(user), user: await publicUser(user) });
  } catch (error) {
    if (error.message === 'EMAIL_COLUMN_MISSING') {
      return res.status(503).json({
        error:
          'O email é obrigatório, mas falta na base de dados. O admin tem de correr no Supabase: ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email text;',
      });
    }
    if (/duplicate|unique|23505/i.test(error.message)) {
      return res.status(409).json({ error: 'Esse nome já está a ser usado.' });
    }
    console.error('Erro users register:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// Apagar a própria conta de teste (só nomes que começam por teste-locaus-)
router.delete('/me/teste', requireUser, async (req, res) => {
  try {
    const db = getDb();
    const uid = Number(req.auth.uid);
    const u = await db.prepare('SELECT username FROM users WHERE id = ?').get(uid);
    if (!u || !/^teste-locaus-/i.test(String(u.username || ''))) {
      return res.status(403).json({ error: 'Esta conta não é uma conta de teste.' });
    }
    await db.prepare('DELETE FROM clip_comments WHERE user_id = ?').run(uid).catch(() => {});
    const clipsGostados = await db
      .prepare('SELECT DISTINCT clip_id FROM clip_likes WHERE user_id = ?')
      .all(uid)
      .catch(() => []);
    await db.prepare('DELETE FROM clip_likes WHERE user_id = ?').run(uid).catch(() => {});
    for (const c of clipsGostados) {
      await db
        .prepare(
          'UPDATE clips SET likes = (SELECT count(*)::int FROM clip_likes WHERE clip_id = ?) WHERE id = ?',
        )
        .run(c.clip_id, c.clip_id)
        .catch(() => {});
    }
    // opcional: recalcula todos os contadores de gostos (limpeza de testes)
    if (String(req.query.recalcular || '') === '1') {
      await db
        .prepare(
          'UPDATE clips SET likes = (SELECT count(*)::int FROM clip_likes WHERE clip_id = clips.id)',
        )
        .run()
        .catch(() => {});
    }
    await db.prepare('DELETE FROM clip_saves WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM chat_reactions WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM chat_reads WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM r6_predictions WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM cs2_predictions WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM notifications WHERE user_id = ? OR actor_id = ?').run(uid, uid).catch(() => {});
    await db.prepare('DELETE FROM push_subs WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM user_badges WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM user_profiles WHERE user_id = ?').run(uid).catch(() => {});
    await db.prepare('DELETE FROM users WHERE id = ?').run(uid);
    res.json({ ok: true });
  } catch (e) {
    console.error('Erro apagar conta teste:', e.message);
    res.status(500).json({ error: 'Não deu para apagar a conta de teste.' });
  }
});

// Mudar o próprio nome de utilizador (basta confirmar a palavra-passe)
router.post('/me/username', requireUser, async (req, res) => {
  try {
    const uid = Number(req.auth.uid);
    const novo = String(req.body.username || '').trim().replace(/\s+/g, ' ');
    const pass = String(req.body.password || '');
    if (!USER_RE.test(novo)) {
      return res
        .status(400)
        .json({ error: 'O nome tem de ter 3 a 20 caracteres (letras, números, ponto, traço ou espaço).' });
    }
    if (RESERVED.has(novo.toLowerCase())) {
      return res.status(400).json({ error: 'Esse nome não está disponível.' });
    }
    if (!pass) return res.status(400).json({ error: 'Escreve a tua palavra-passe para confirmar.' });

    const db = getDb();
    const u = await db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(uid);
    if (!u) return res.status(404).json({ error: 'Conta não encontrada.' });
    if (!bcrypt.compareSync(pass, u.password_hash)) {
      return res.status(401).json({ error: 'Palavra-passe incorreta.' });
    }

    if (String(u.username) === novo) {
      guardarCookieDispositivo(res, u);
      return res.json({ token: signUser(u), user: await publicUser(u) });
    }

    const existe = await db
      .prepare('SELECT 1 AS ok FROM users WHERE lower(username) = lower(?) AND id <> ? LIMIT 1')
      .get(novo, uid);
    if (existe) return res.status(409).json({ error: 'Esse nome já está a ser usado.' });

    await db.prepare('UPDATE users SET username = ? WHERE id = ?').run(novo, uid);
    const atual = await db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    guardarCookieDispositivo(res, atual);
    res.json({ token: signUser(atual), user: await publicUser(atual) });
  } catch (e) {
    if (/duplicate|unique|23505/i.test(e.message || '')) {
      return res.status(409).json({ error: 'Esse nome já está a ser usado.' });
    }
    console.error('Erro mudar nome:', e.message);
    res.status(500).json({ error: 'Não foi possível mudar o nome.' });
  }
});

// Entrar
router.post('/login', async (req, res) => {
  try {
    const name = String(req.body.username || '').trim();
    const user = await store.findByUsername(name);
    if (!user || !bcrypt.compareSync(String(req.body.password || ''), user.password_hash)) {
      return res.status(401).json({ error: 'Nome ou palavra-passe incorretos.' });
    }
    guardarCookieDispositivo(res, user);
    res.json({ token: signUser(user), user: await publicUser(user) });
  } catch (error) {
    console.error('Erro users login:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

/* Recuperação temporária de sessão depois de uma atualização que
   apagou o localStorage. Usa a subscrição push (endpoint + chaves)
   como prova de que é o mesmo dispositivo/conta. */
const RESTORE_DEVICE_ATE = new Date(
  process.env.RESTORE_DEVICE_ATE || '2026-12-31T23:59:59Z',
).getTime();
const ultimosRestauros = new Map();

router.post('/restore-session', async (req, res) => {
  try {
    if (Date.now() > RESTORE_DEVICE_ATE) {
      return res.status(410).json({ error: 'Recuperação de sessão expirada.' });
    }
    const b = req.body || {};
    const endpoint = String(b.endpoint || '').slice(0, 2000);
    const p256dh = String(b.keys?.p256dh || b.p256dh || '').slice(0, 300);
    const auth = String(b.keys?.auth || b.auth || '').slice(0, 300);
    if (!endpoint || !p256dh || !auth) {
      return res.status(400).json({ error: 'Subscrição inválida.' });
    }
    const agora = Date.now();
    if (agora - (ultimosRestauros.get(endpoint) || 0) < 30000) {
      return res.status(429).json({ error: 'Tenta novamente daqui a pouco.' });
    }
    ultimosRestauros.set(endpoint, agora);

    const row = await getDb()
      .prepare(
        `SELECT user_id FROM public.push_subs
          WHERE endpoint = ? AND p256dh = ? AND auth = ?
          LIMIT 1`,
      )
      .get(endpoint, p256dh, auth);
    if (!row || !row.user_id) {
      return res.status(404).json({ error: 'Dispositivo não reconhecido.' });
    }
    const user = await store.findById(row.user_id);
    if (!user || String(user.password_hash || '').startsWith('!')) {
      return res.status(404).json({ error: 'Conta não encontrada.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    guardarCookieDispositivo(res, user);
    return res.json({ token: signUser(user), user: await publicUser(user) });
  } catch (e) {
    console.error('restore-session:', e.message);
    return res.status(500).json({ error: 'Não foi possível restaurar a sessão.' });
  }
});

/* Dados mínimos e públicos para o "Entrar como" no ecrã de login. */
router.get('/mini/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });
    const user = await store.findById(id);
    if (!user) return res.status(404).json({ error: 'Conta não encontrada.' });
    const [displayId, prof] = await Promise.all([
      displayIdOf(id).catch(() => null),
      profileOf(id).catch(() => null),
    ]);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      id: user.id,
      username: user.username,
      display_id: displayId,
      avatar_url: (prof && prof.avatar_url) || null,
    });
  } catch (e) {
    console.error('users mini:', e.message);
    return res.status(500).json({ error: 'Erro interno' });
  }
});

/* Login automático pelo cookie de dispositivo (se existir). */
router.post('/device-login', async (req, res) => {
  try {
    const token = cookieDe(req, DEVICE_COOKIE);
    if (!token) return res.status(401).json({ error: 'Sem sessão de dispositivo.' });
    let dados = null;
    try {
      dados = jwt.verify(token, JWT_SECRET);
    } catch {
      apagarCookieDispositivo(res);
      return res.status(401).json({ error: 'Sessão de dispositivo expirada.' });
    }
    if (!dados || !dados.uid || !dados.device) {
      apagarCookieDispositivo(res);
      return res.status(401).json({ error: 'Sessão de dispositivo inválida.' });
    }
    const user = await store.findById(dados.uid);
    if (!user || String(user.password_hash || '').startsWith('!')) {
      apagarCookieDispositivo(res);
      return res.status(401).json({ error: 'Conta não encontrada.' });
    }
    guardarCookieDispositivo(res, user);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ token: signUser(user), user: await publicUser(user) });
  } catch (e) {
    console.error('device-login:', e.message);
    return res.status(500).json({ error: 'Erro interno' });
  }
});

/* Logout explícito: apaga o cookie de dispositivo para não voltar
   a entrar sozinho depois de o utilizador sair. */
router.post('/device-logout', (req, res) => {
  apagarCookieDispositivo(res);
  res.json({ ok: true });
});

/* ------------------------------------------------------------------
   Autorização de um PC pelo telemóvel
   ------------------------------------------------------------------
   O PC pede para entrar como a última conta. É enviado um push para
   os dispositivos dessa conta; ao tocar, o PC recebe a sessão e fica
   com o cookie de dispositivo. Sem password.
   ------------------------------------------------------------------ */
let tabelaPair = null;
function garantirPair() {
  if (!tabelaPair) {
    tabelaPair = getDb()
      .exec(`
        CREATE TABLE IF NOT EXISTS public.device_pair (
          code text PRIMARY KEY,
          user_id bigint NOT NULL,
          approve_token text UNIQUE NOT NULL,
          status text NOT NULL DEFAULT 'pendente',
          criado_em timestamptz NOT NULL DEFAULT now(),
          expira_em timestamptz NOT NULL
        );
        CREATE INDEX IF NOT EXISTS device_pair_user_idx ON public.device_pair (user_id);
      `)
      .then(() => true)
      .catch(() => false);
  }
  return tabelaPair;
}

const ultimosPares = new Map();

function paginaPair(ok, mensagem) {
  const cor = ok ? '#8fbf9f' : '#ff9f9f';
  return `<!doctype html>
<html lang="pt"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${ok ? 'PC autorizado' : 'Pedido inválido'}</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#07080d;color:#f3f0e8;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px;text-align:center">
<div style="max-width:420px;padding:28px;border:1px solid rgba(255,255,255,.1);border-radius:24px;background:#14110c">
<div style="font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:#e4cf9f">locaus.</div>
<h1 style="margin:14px 0 8px;font-size:22px;color:${cor}">${ok ? 'Computador autorizado' : 'Pedido inválido'}</h1>
<p style="margin:0;color:#9aa1b1;font-size:14px;line-height:1.5">${mensagem}</p>
<a href="/" style="display:inline-block;margin-top:20px;padding:12px 18px;border-radius:999px;background:rgba(201,168,106,.16);border:1px solid rgba(201,168,106,.4);color:#ffe9b8;text-decoration:none;font-weight:700">Voltar ao Locaus</a>
</div></body></html>`;
}

router.post('/pair/start', async (req, res) => {
  try {
    await garantirPair();
    const userId = Number(req.body?.user_id);
    if (!userId) return res.status(400).json({ error: 'Conta inválida.' });
    if (!pushAtivo()) {
      return res.status(409).json({ ok: false, motivo: 'sem_push', error: 'Push não está configurado.' });
    }
    const agora = Date.now();
    if (agora - (ultimosPares.get(userId) || 0) < 30000) {
      return res.status(429).json({ ok: false, motivo: 'espera', error: 'Espera uns segundos e tenta outra vez.' });
    }
    const user = await store.findById(userId);
    if (!user || String(user.password_hash || '').startsWith('!')) {
      return res.status(404).json({ error: 'Conta não encontrada.' });
    }
    const subs = await getDb()
      .prepare('SELECT count(*)::int AS n FROM public.push_subs WHERE user_id = ?')
      .get(userId)
      .catch(() => null);
    if (!subs || !Number(subs.n)) {
      return res.status(409).json({
        ok: false,
        motivo: 'sem_push',
        error: 'Esta conta não tem nenhum telemóvel com notificações ativas. Usa a palavra-passe uma vez.',
      });
    }
    ultimosPares.set(userId, agora);

    const db = getDb();
    await db.prepare("DELETE FROM public.device_pair WHERE expira_em < now()").run().catch(() => {});
    const code = crypto.randomBytes(24).toString('hex');
    const approveToken = crypto.randomBytes(32).toString('hex');
    await db
      .prepare(
        `INSERT INTO public.device_pair (code, user_id, approve_token, expira_em)
         VALUES (?, ?, ?, now() + interval '5 minutes')`,
      )
      .run(code, userId, approveToken);

    // Link relativo de propósito: abre no domínio que recebeu a
    // notificação (o PWA/site instalado), nunca num domínio interno.
    const linkAprovar = `/aprovar/${approveToken}`;
    await enviarPush({
      userId,
      title: 'Entrar no Locaus no PC?',
      body: 'Toca para autorizar este computador.',
      link: linkAprovar,
      tag: `pair-${code.slice(0, 16)}`,
      tipo: 'login',
      icon: '/icon-192.png?v=4',
    });

    return res.json({ ok: true, code, segundos: 300 });
  } catch (e) {
    console.error('pair/start:', e.message);
    return res.status(500).json({ error: 'Não foi possível pedir autorização.' });
  }
});

router.get('/pair/status/:code', async (req, res) => {
  try {
    await garantirPair();
    const code = String(req.params.code || '').slice(0, 100);
    if (!code) return res.status(400).json({ error: 'Código inválido.' });
    const db = getDb();
    const row = await db
      .prepare('SELECT code, user_id, status, expira_em FROM public.device_pair WHERE code = ? LIMIT 1')
      .get(code);
    if (!row) return res.status(404).json({ error: 'Pedido não encontrado.' });
    if (new Date(row.expira_em).getTime() < Date.now()) {
      await db.prepare('DELETE FROM public.device_pair WHERE code = ?').run(code).catch(() => {});
      return res.status(410).json({ error: 'Pedido expirado.' });
    }
    if (row.status !== 'aprovado') {
      return res.json({ status: row.status });
    }
    const user = await store.findById(row.user_id);
    if (!user) return res.status(404).json({ error: 'Conta não encontrada.' });
    // Marca como entregue em vez de apagar, para o telemóvel ainda poder
    // recarregar a página de autorização sem ver "expirado".
    await db
      .prepare("UPDATE public.device_pair SET status = 'entregue' WHERE code = ?")
      .run(code)
      .catch(() => {});
    guardarCookieDispositivo(res, user);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ status: 'aprovado', token: signUser(user), user: await publicUser(user) });
  } catch (e) {
    console.error('pair/status:', e.message);
    return res.status(500).json({ error: 'Erro ao verificar o pedido.' });
  }
});

router.post('/pair/approve', async (req, res) => {
  try {
    await garantirPair();
    const token = String(req.body?.token || '').slice(0, 120);
    if (!token) return res.status(400).json({ ok: false, error: 'Token inválido.' });
    const db = getDb();
    // Idempotente: se o telemóvel recarregar a página (ex.: atualização
    // do PWA) o pedido continua válido em vez de aparecer como expirado.
    const atual = await db
      .prepare(
        `SELECT status FROM public.device_pair
          WHERE approve_token = ? AND expira_em > now()
          LIMIT 1`,
      )
      .get(token);
    if (!atual) {
      return res
        .status(410)
        .json({ ok: false, error: 'Este pedido já expirou. Pede outra vez no PC.' });
    }
    if (atual.status === 'aprovado' || atual.status === 'entregue') {
      return res.json({ ok: true, jaAprovado: true });
    }
    const row = await db
      .prepare(
        `UPDATE public.device_pair
            SET status = 'aprovado'
          WHERE approve_token = ? AND status = 'pendente' AND expira_em > now()
          RETURNING code`,
      )
      .get(token);
    if (!row) {
      // Alguém aprovou ao mesmo tempo — o resultado é o mesmo.
      return res.json({ ok: true, jaAprovado: true });
    }
    return res.json({ ok: true });
  } catch (e) {
    console.error('pair/approve POST:', e.message);
    return res.status(500).json({ ok: false, error: 'Erro ao autorizar.' });
  }
});

router.get('/pair/approve/:token', async (req, res) => {
  try {
    await garantirPair();
    const token = String(req.params.token || '').slice(0, 120);
    if (!token) return res.status(400).type('html').send(paginaPair(false, 'Link inválido.'));
    const row = await getDb()
      .prepare(
        `UPDATE public.device_pair
            SET status = 'aprovado'
          WHERE approve_token = ? AND status = 'pendente' AND expira_em > now()
          RETURNING code`,
      )
      .get(token);
    if (!row) {
      return res
        .status(410)
        .type('html')
        .send(paginaPair(false, 'Este pedido já expirou ou já foi usado. Pede outra vez no PC.'));
    }
    return res
      .type('html')
      .send(paginaPair(true, 'Já podes voltar ao computador. O PC vai entrar automaticamente.'));
  } catch (e) {
    console.error('pair/approve:', e.message);
    return res.status(500).type('html').send(paginaPair(false, 'Erro ao autorizar.'));
  }
});

// Quem sou eu (com token)
router.get('/me', attachAuth, async (req, res) => {
  if (!req.auth || !req.auth.uid) {
    return res.status(401).json({ error: 'Sessão não iniciada' });
  }
  try {
    const user = await store.findById(req.auth.uid);
    if (!user) return res.status(401).json({ error: 'Conta não encontrada' });
    res.setHeader('Cache-Control', 'no-store');
    res.json(await publicUser(user));
  } catch (error) {
    console.error('Erro users me:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

/* Confirma se este membro já recebeu o bónus de Natal. */
router.get('/natal-bonus', requireUser, async (req, res) => {
  try {
    const row = await getDb()
      .prepare(
        'SELECT 1 AS ok FROM public.mercado_ledger WHERE user_id = ? AND motivo = ? LIMIT 1',
      )
      .get(req.auth.uid, MOTIVO_NATAL);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ recebido: Boolean(row), valor: 10 });
  } catch (e) {
    console.error('natal-bonus:', e.message);
    res.status(500).json({ error: 'Não foi possível verificar o bónus.' });
  }
});

/* Confirma se este membro recebeu o bónus de 100 moedas e se o aviso
   ainda não foi fechado (o aviso aparece só uma vez). */
router.get('/bonus100', requireUser, async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const db = getDb();
    const uid = req.auth.uid;
    const row = await db
      .prepare(
        'SELECT 1 AS ok FROM public.mercado_ledger WHERE user_id = ? AND motivo = ? LIMIT 1',
      )
      .get(uid, MOTIVO_BONUS100);
    if (!row) return res.json({ recebido: false, valor: VALOR_BONUS100 });
    await garantirTabelasBonus100(db);
    const visto = await db
      .prepare(
        'SELECT 1 AS ok FROM public.mercado_bonus_avisos WHERE user_id = ? AND motivo = ? LIMIT 1',
      )
      .get(uid, MOTIVO_BONUS100)
      .catch(() => null);
    res.json({ recebido: !visto, valor: VALOR_BONUS100 });
  } catch (e) {
    console.error('bonus100:', e.message);
    res.status(500).json({ error: 'Não foi possível verificar o bónus.' });
  }
});

/* Marca o aviso do bónus de 100 moedas como visto (fechado). */
router.post('/bonus100/visto', requireUser, async (req, res) => {
  try {
    const db = getDb();
    await garantirTabelasBonus100(db);
    await db
      .prepare(
        `INSERT INTO public.mercado_bonus_avisos (user_id, motivo)
         VALUES (?, ?)
         ON CONFLICT (user_id, motivo) DO NOTHING`,
      )
      .run(req.auth.uid, MOTIVO_BONUS100);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  } catch (e) {
    console.error('bonus100/visto:', e.message);
    res.status(500).json({ error: 'Não foi possível marcar o aviso como visto.' });
  }
});

// Enviar foto de perfil (o corpo do pedido É a imagem escolhida)
router.post(
  '/me/avatar',
  attachAuth,
  express.raw({ type: 'image/*', limit: MAX_AVATAR }),
  async (req, res) => {
    if (!req.auth || !req.auth.uid) {
      return res.status(401).json({ error: 'Sessão não iniciada' });
    }
    try {
      const ct = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = AVATAR_EXT[ct];
      if (!ext) {
        return res
          .status(415)
          .json({ error: 'Formato não suportado — usa JPG, PNG, WebP ou GIF.' });
      }
      if (!req.body || !req.body.length) {
        return res.status(400).json({ error: 'Imagem em falta.' });
      }

      const uid = Number(req.auth.uid);
      const name = `avatar-${uid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
      await storage.upload(BUCKET, name, req.body, ct);
      const url = storage.publicUrl(BUCKET, name);

      const db = getDb();
      await ensureProfileRow(db, uid);
      const cur = await db
        .prepare('SELECT avatar_url FROM user_profiles WHERE user_id = ?')
        .get(uid);
      await db
        .prepare(
          'UPDATE user_profiles SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(url, uid);
      // ficheiro antigo (nosso) fica para trás
      if (cur && cur.avatar_url && cur.avatar_url !== url) removeAvatarFile(cur.avatar_url);

      const user = await store.findById(uid);
      if (!user) return res.status(401).json({ error: 'Conta não encontrada' });
      res.json(await publicUser(user));
    } catch (error) {
      console.error('Erro avatar upload:', error.message);
      res.status(500).json({ error: 'Erro ao guardar a foto.' });
    }
  },
);

// Atualiza os valores dos inventários CS2 (admin). Corre também em background.
router.post('/cs2-inventory/sync', attachAuth, async (req, res) => {
  try {
    const uid = Number(req.auth && req.auth.uid);
    if (!uid) return res.status(401).json({ error: 'Sessão não iniciada' });
    const conta = await store.findById(uid);
    const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));
    if (!souAdmin) return res.status(403).json({ error: 'Só o admin pode atualizar inventários.' });
    const r = await require('../cs2inventory').sincronizarValores({ forcar: true });
    res.json({ ok: true, ...(r || {}) });
  } catch (e) {
    console.error('Erro sync inventário CS2:', e.message);
    res.status(500).json({ error: 'Não foi possível atualizar os inventários.' });
  }
});

// Guardar dados do perfil (nick no CS2, avatar_url opcional para limpar)
router.put('/me/profile', attachAuth, async (req, res) => {
  if (!req.auth || !req.auth.uid) {
    return res.status(401).json({ error: 'Sessão não iniciada' });
  }
  try {
    const uid = Number(req.auth.uid);
    const body = req.body || {};
    const hasNick = Object.prototype.hasOwnProperty.call(body, 'game_nick');
    const hasAvatar = Object.prototype.hasOwnProperty.call(body, 'avatar_url');
    const hasMouse = Object.prototype.hasOwnProperty.call(body, 'mouse');
    const hasDpi = Object.prototype.hasOwnProperty.call(body, 'dpi');
    const hasBio = Object.prototype.hasOwnProperty.call(body, 'bio');
    const hasBanner = Object.prototype.hasOwnProperty.call(body, 'banner_id');
    const hasBackground = Object.prototype.hasOwnProperty.call(body, 'background_id');
    const hasMusic = Object.prototype.hasOwnProperty.call(body, 'musica_id');
    const hasMusicUrl = Object.prototype.hasOwnProperty.call(body, 'musica_url');
    const hasMusicNome = Object.prototype.hasOwnProperty.call(body, 'musica_nome');
    const hasMusicInicio = Object.prototype.hasOwnProperty.call(body, 'musica_inicio');
    const hasMusicFim = Object.prototype.hasOwnProperty.call(body, 'musica_fim');
    const hasAccent = Object.prototype.hasOwnProperty.call(body, 'accent_color');
    const hasDynamic = Object.prototype.hasOwnProperty.call(body, 'dynamic_colors');
    const hasNameColor = Object.prototype.hasOwnProperty.call(body, 'name_color');
    const hasNameEffect = Object.prototype.hasOwnProperty.call(body, 'name_effect');
    const hasBorda = Object.prototype.hasOwnProperty.call(body, 'borda_cor');
    const hasSocials = Object.prototype.hasOwnProperty.call(body, 'socials');
    const hasLiveAuto = Object.prototype.hasOwnProperty.call(body, 'live_auto');
    const hasCardStyle = Object.prototype.hasOwnProperty.call(body, 'card_style');
    const hasProfileStyle = Object.prototype.hasOwnProperty.call(body, 'profile_style');
    const hasInventory = Object.prototype.hasOwnProperty.call(body, 'cs2_inventory_eur');
    const musicaAlterada = Boolean(body.musica_alterada);
    if (
      !hasNick &&
      !hasAvatar &&
      !hasMouse &&
      !hasDpi &&
      !hasBio &&
      !hasBanner &&
      !hasBackground &&
      !hasMusic &&
      !hasMusicUrl &&
      !hasMusicNome &&
      !hasAccent &&
      !hasDynamic &&
      !hasNameColor &&
      !hasNameEffect &&
      !hasBorda &&
      !hasSocials &&
      !hasLiveAuto &&
      !hasCardStyle &&
      !hasProfileStyle &&
      !hasInventory
    ) {
      return res.status(400).json({ error: 'Nada para guardar.' });
    }

    const db = getDb();
    await ensureProfileRow(db, uid);

    if (hasNick) {
      const nick = String(body.game_nick || '').trim();
      if (nick && !NICK_RE.test(nick)) {
        return res.status(400).json({
          error:
            'O nick no CS2 pode ter até 24 caracteres (letras, números, ponto, traço ou espaço).',
        });
      }
      await db
        .prepare(
          'UPDATE user_profiles SET game_nick = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(nick || null, uid);
    }

    if (hasBio) {
      const bio = String(body.bio ?? '').trim().slice(0, 200);
      await db
        .prepare(
          'UPDATE user_profiles SET bio = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(bio || null, uid);
    }

    if (hasAvatar) {
      const avatar = String(body.avatar_url || '').trim();
      if (avatar && avatar.length > 500) {
        return res.status(400).json({ error: 'O link da foto é demasiado longo (máx. 500).' });
      }
      if (avatar && !/^https?:\/\/\S+/i.test(avatar)) {
        return res
          .status(400)
          .json({ error: 'O link da foto tem de começar por http:// ou https://.' });
      }
      const cur = await db
        .prepare('SELECT avatar_url FROM user_profiles WHERE user_id = ?')
        .get(uid);
      await db
        .prepare(
          'UPDATE user_profiles SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(avatar || null, uid);
      if (cur && cur.avatar_url && cur.avatar_url !== avatar) removeAvatarFile(cur.avatar_url);
    }

    if (hasMouse) {
      const mouse = String(body.mouse || '').trim().slice(0, 80);
      await db
        .prepare('UPDATE user_profiles SET mouse = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?')
        .run(mouse || null, uid);
    }
    if (hasDpi) {
      const dpi = Number(body.dpi);
      const safe = Number.isFinite(dpi) && dpi > 0 && dpi < 100000 ? Math.round(dpi) : null;
      await db
        .prepare('UPDATE user_profiles SET dpi = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?')
        .run(safe, uid);
    }

    const guardarTema = async (campo, valor) => {
      const id = String(valor || '').trim();
      if (id && !TEMA_RE.test(id)) {
        return res.status(400).json({ error: 'Tema inválido.' });
      }
      await db
        .prepare(
          `UPDATE user_profiles SET ${campo} = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`,
        )
        .run(id || null, uid);
      return null;
    };

    if (hasBanner) {
      const erro = await guardarTema('banner_id', body.banner_id);
      if (erro) return erro;
    }
    if (hasBackground) {
      const erro = await guardarTema('background_id', body.background_id);
      if (erro) return erro;
    }
    if (hasMusic) {
      const erro = await guardarTema('musica_id', body.musica_id);
      if (erro) return erro;
      // user normal escolheu uma música da lista (ou "sem música"):
      // limpa a música do YouTube que o admin possa ter posto
      if (musicaAlterada) {
        const conta = await store.findById(uid);
        const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));
        if (!souAdmin) {
          await db
            .prepare(
              'UPDATE user_profiles SET musica_url = NULL, musica_nome = NULL, musica_inicio = 0, musica_fim = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(uid);
        }
      }
    }
    if (hasMusicUrl || hasMusicNome || hasMusicInicio || hasMusicFim) {
      const conta = await store.findById(uid);
      const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));
      // Música pesquisada no YouTube: só admin. Para os restantes membros
      // estes campos são ignorados (sem erro) — usam as músicas fixas.
      if (souAdmin) {
      if (hasMusicUrl) {
        const url = String(body.musica_url || '').trim();
        if (url && !/^yt:[A-Za-z0-9_-]{11}$/.test(url)) {
          return res.status(400).json({ error: 'Música inválida.' });
        }
        await db
          .prepare(
            'UPDATE user_profiles SET musica_url = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(url || null, uid);
        if (!url) {
          await db
            .prepare(
              'UPDATE user_profiles SET musica_inicio = 0, musica_fim = 0, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(uid);
        }
      }
      if (hasMusicNome) {
        const nome = String(body.musica_nome || '').trim().slice(0, 120);
        await db
          .prepare(
            'UPDATE user_profiles SET musica_nome = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(nome || null, uid);
      }
      if (hasMusicInicio || hasMusicFim) {
        const inicio = Math.max(0, Math.min(86400, Math.round(Number(body.musica_inicio) || 0)));
        let fim = Math.max(0, Math.min(86400, Math.round(Number(body.musica_fim) || 0)));
        if (fim <= inicio) fim = 0;
        await db
          .prepare(
            'UPDATE user_profiles SET musica_inicio = ?, musica_fim = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(inicio, fim, uid);
      }
      }
    }
    if (hasAccent) {
      const cor = String(body.accent_color || '').trim();
      if (cor && !COR_RE.test(cor)) {
        return res.status(400).json({ error: 'Cor de destaque inválida.' });
      }
      await db
        .prepare(
          'UPDATE user_profiles SET accent_color = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(cor || null, uid);
    }
    if (hasDynamic) {
      await db
        .prepare(
          'UPDATE user_profiles SET dynamic_colors = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(Boolean(body.dynamic_colors), uid);
    }

    if (hasBorda) {
      const borda = String(body.borda_cor || '').trim();
      if (borda && !['banner', 'branco', 'preto', 'violeta', 'azul', 'verde', 'ambar', 'rosa', 'ciano', 'vermelho', 'roxo'].includes(borda)) {
        return res.status(400).json({ error: 'Cor da borda inválida.' });
      }
      await db
        .prepare(
          'UPDATE user_profiles SET borda_cor = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        )
        .run(borda || null, uid);
    }
    if (hasNameColor || hasNameEffect) {
      const conta = await store.findById(uid);
      const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));

      if (hasNameColor) {
        const cor = String(body.name_color || '').trim();
        const pode =
          souAdmin
            ? CORES_NOME.has(cor) || cosmeticos.existeValor('cor', cor)
            : !cor || (await cosmeticos.podeEquipar(uid, 'cor', cor));
        if (pode) {
          await db
            .prepare(
              'UPDATE user_profiles SET name_color = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(cor || null, uid);
        } else if (souAdmin) {
          return res.status(400).json({ error: 'Cor de nome inválida.' });
        }
      }

      // Efeitos de nome continuam exclusivos do admin.
      if (hasNameEffect && souAdmin) {
        const efeito = String(body.name_effect || '').trim();
        if (!EFEITOS_NOME.has(efeito)) {
          return res.status(400).json({ error: 'Efeito de nome inválido.' });
        }
        await db
          .prepare(
            'UPDATE user_profiles SET name_effect = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(efeito || null, uid);
      }
    }

    if (hasCardStyle || hasProfileStyle || hasInventory) {
      const conta = await store.findById(uid);
      const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));

      // Cartas: o admin pode usar qualquer uma; os membros só as compradas.
      if (hasCardStyle) {
        const estilo = String(body.card_style || 'padrao').trim();
        const pode =
          estilo === 'padrao'
            ? true
            : souAdmin
              ? CARD_STYLES.has(estilo) || cosmeticos.existeValor('carta', estilo)
              : await cosmeticos.podeEquipar(uid, 'carta', estilo);
        if (pode) {
          await db
            .prepare(
              'UPDATE user_profiles SET card_style = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(estilo, uid);
        } else if (souAdmin) {
          return res.status(400).json({ error: 'Carta inválida.' });
        }
      }

      // Estilo de perfil e inventário CS2 continuam só para o admin.
      if (hasProfileStyle || hasInventory) {
        if (!souAdmin) {
          return res.status(403).json({ error: 'Só o admin pode mudar o estilo ou o inventário.' });
        }
        if (hasProfileStyle) {
          const estilo = String(body.profile_style || 'padrao').trim();
          if (!PROFILE_STYLES.has(estilo)) {
            return res.status(400).json({ error: 'Estilo de perfil inválido.' });
          }
          await db
            .prepare(
              'UPDATE user_profiles SET profile_style = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(estilo, uid);
        }
        if (hasInventory) {
          const valor = Number(body.cs2_inventory_eur);
          if (!Number.isFinite(valor) || valor < 0) {
            return res.status(400).json({ error: 'Valor de inventário inválido.' });
          }
          await db
            .prepare(
              'UPDATE user_profiles SET cs2_inventory_eur = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
            )
            .run(valor, uid);
          require('../cs2inventory').syncCs2InventoryBadge({ forcar: true }).catch(() => {});
        }
      }
    }

    if (hasSocials) {
      const conta = await store.findById(uid);
      const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));
      // Redes/live continuam a ser só para admin. Para os restantes
      // users os campos são ignorados (sem erro), para não bloquear
      // a alteração normal do perfil (foto, banner, mouse, DPI...).
      if (souAdmin) {
        const entrada = body.socials && typeof body.socials === 'object' ? body.socials : {};
        const permitidas = {
          youtube: ['youtube.com', 'youtu.be'],
          twitch: ['twitch.tv'],
          tiktok: ['tiktok.com'],
          kick: ['kick.com'],
        };
        const limpo = {};
        for (const [rede, valor] of Object.entries(entrada)) {
          const dominios = permitidas[rede];
          if (!dominios) continue;
          const bruto = String(valor || '').trim().slice(0, 300);
          if (!bruto) continue;
          if (!/^https?:\/\//i.test(bruto)) {
            const handle = bruto.replace(/^@/, '');
            if (!/^[A-Za-z0-9._-]{1,60}$/.test(handle)) {
              return res.status(400).json({ error: `O link de ${rede} não é válido.` });
            }
            limpo[rede] = handle;
            continue;
          }
          let host = '';
          try {
            host = new URL(bruto).hostname.replace(/^www\./i, '').toLowerCase();
          } catch {
            return res.status(400).json({ error: `O link de ${rede} não é válido.` });
          }
          const ok = dominios.some((d) => host === d || host.endsWith(`.${d}`));
          if (!ok) {
            return res.status(400).json({ error: `O link de ${rede} tem de ser do ${dominios[0]}.` });
          }
          limpo[rede] = bruto;
        }
        await db
          .prepare(
            'UPDATE user_profiles SET socials = ?::jsonb, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(JSON.stringify(limpo), uid);
      }
    }
    if (hasLiveAuto) {
      const conta = await store.findById(uid);
      const souAdmin = Boolean((req.auth && req.auth.admin) || (conta && conta.is_admin));
      if (souAdmin) {
        await db
          .prepare(
            'UPDATE user_profiles SET live_auto = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
          )
          .run(Boolean(body.live_auto), uid);
      }
    }

    const user = await store.findById(uid);
    if (!user) return res.status(401).json({ error: 'Conta não encontrada' });
    res.json(await publicUser(user));
  } catch (error) {
    console.error('Erro users profile save:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// ===================== Recuperação de palavra-passe (via email) =====================
// O utilizador escreve o nome, o site envia um link por email (válido 1h).
// Ao clicar no link abre a página /recuperar?token=... onde define a nova pass.

const crypto = require('crypto');
const mailer = require('../mailer');

// garante que a tabela pass_recovery existe (idempotente)
let passRecoveryTabela = null;
async function garantirPassRecovery() {
  if (passRecoveryTabela !== null) return passRecoveryTabela;
  try {
    const db = getDb();
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS public.pass_recovery (
        id         bigint generated by default as identity primary key,
        user_id    bigint not null,
        username   text   not null unique,
        email      text,
        status     text   not null default 'pending',
        token      text,
        expires_at timestamptz,
        code       text,
        attempts   integer not null default 0,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `).run();
    await db.prepare('CREATE INDEX IF NOT EXISTS idx_pass_recovery_token ON public.pass_recovery (token)').run();
    passRecoveryTabela = true;
  } catch (e) {
    console.error('pass_recovery (criar tabela):', e.message);
    passRecoveryTabela = false;
  }
  return passRecoveryTabela;
}

// POST /api/users/forgot   { username }  -> envia email com link de reset
router.post('/forgot', async (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    if (!username) return res.status(400).json({ error: 'Escreve o teu nome.' });

    const user = await store.findByUsername(username);
    if (!user) return res.status(404).json({ error: 'Não existe nenhuma conta com esse nome.' });

    const email = String(user.email || '').trim();
    if (!email) {
      return res.status(400).json({
        error: 'Esta conta não tem email registado. Pede ao admin para ativar a recuperação manualmente.',
      });
    }

    // gera token aleatório (32 bytes) e guarda só o hash na base
    const token = crypto.randomBytes(32).toString('hex');
    const expiresInMin = 60;
    const expiresAt = new Date(Date.now() + expiresInMin * 60 * 1000).toISOString();

    const db = getDb();
    await garantirPassRecovery();
    await db
      .prepare(
        `INSERT INTO pass_recovery
           (user_id, username, email, status, token, expires_at, attempts, created_at, updated_at)
         VALUES (?, ?, ?, 'sent', ?, ?, 0, now(), now())
         ON CONFLICT(username) DO UPDATE SET
           status = 'sent',
           token = EXCLUDED.token,
           expires_at = EXCLUDED.expires_at,
           attempts = 0,
           updated_at = now()`,
      )
      .run(user.id, user.username, email, token, expiresAt);

    const r = await mailer.sendRecoveryEmail({ to: email, username: user.username, token, expiresInMin });
    if (!r.ok && !r.dev) {
      // reverte o token se o email falhou (para o utilizador poder tentar de novo)
      await db
        .prepare('UPDATE pass_recovery SET status = \'requested\', token = NULL, expires_at = NULL, updated_at = now() WHERE username = ?')
        .run(user.username);
      return res.status(500).json({ error: r.error || 'Não foi possível enviar o email. Verifica a configuração de email no servidor (Resend/SMTP).' });
    }

    res.json({ ok: true, dev: Boolean(r.dev) });
  } catch (error) {
    console.error('Erro forgot:', error.message);
    res.status(500).json({ error: 'Erro interno: ' + (error.message || 'desconhecido') });
  }
});

// GET /api/users/reset?token=x -> valida o token e devolve o username
router.get('/reset', async (req, res) => {
  try {
    const token = String(req.query.token || '').trim();
    if (!token) return res.status(400).json({ error: 'Token em falta.' });

    const db = getDb();
    const row = await db
      .prepare(
        `SELECT pr.*, u.id AS uid, u.username AS uname
         FROM pass_recovery pr
         JOIN users u ON u.id = pr.user_id
         WHERE pr.token = ? AND pr.status IN ('sent', 'active')`,
      )
      .get(token);
    if (!row) return res.status(400).json({ error: 'Token inválido.' });
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'O link expirou. Pede um novo.' });
    }
    res.json({ ok: true, username: row.uname });
  } catch (error) {
    console.error('Erro reset GET:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/users/reset  { token, new_password }  -> define a nova pass
router.post('/reset', async (req, res) => {
  try {
    const token = String((req.body && req.body.token) || '').trim();
    const pwdIn = String((req.body && req.body.new_password) || '');
    if (!token) return res.status(400).json({ error: 'Token em falta.' });
    if (pwdIn.length < 6) {
      return res.status(400).json({ error: 'A nova palavra-passe precisa de pelo menos 6 caracteres.' });
    }
    if (pwdIn.length > 100) return res.status(400).json({ error: 'Palavra-passe demasiado longa.' });

    const db = getDb();
    const row = await db
      .prepare(
        `SELECT pr.*, u.id AS uid, u.username AS uname
         FROM pass_recovery pr
         JOIN users u ON u.id = pr.user_id
         WHERE pr.token = ? AND pr.status IN ('sent', 'active')`,
      )
      .get(token);
    if (!row) return res.status(400).json({ error: 'Token inválido.' });
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'O link expirou. Pede um novo.' });
    }

    const hash = bcrypt.hashSync(pwdIn, 10);
    await store.updatePassword(row.uid, hash);

    await db
      .prepare(
        `UPDATE pass_recovery SET status = 'used', token = NULL, updated_at = now()
         WHERE id = ?`,
      )
      .run(row.id);

    const fresh = (await store.findById(row.uid)) || { ...row, recovery: false };
    guardarCookieDispositivo(res, fresh);
    res.json({ token: signUser(fresh), user: await publicUser(fresh) });
  } catch (error) {
    console.error('Erro reset POST:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/users/exists?username=x -> existe a conta? (mantido para compatibilidade)
router.get('/exists', async (req, res) => {
  try {
    const username = String(req.query.username || '').trim();
    if (!username) return res.json({ exists: false, recovery: false });
    const user = await store.findByUsername(username);
    res.json({ exists: !!user, recovery: false });
  } catch {
    res.json({ exists: false, recovery: false });
  }
});

// ===================== Presença + lista de membros =====================
// POST /api/users/presence — o cliente "pinga" a cada 3 minutos
// A coluna `away` já existe na BD; não repetimos ALTER TABLE em cada cold start.
async function garantirAway() {
  return true;
}

router.post('/presence', requireUser, async (req, res) => {
  try {
    const db = getDb();
    await garantirAway();
    // plataforma (pc|mobile) — para mostrar "No PC" / "No Telemóvel"
    const plataforma = String((req.body && req.body.plataforma) || '').toLowerCase();
    const away = Boolean(req.body && req.body.away);
    const ok = plataforma === 'pc' || plataforma === 'mobile';
    if (ok) {
      await db
        .prepare(
          `INSERT INTO user_presence (user_id, last_seen, plataforma, away) VALUES (?, now(), ?, ?)
           ON CONFLICT (user_id) DO UPDATE SET last_seen = now(), plataforma = EXCLUDED.plataforma, away = EXCLUDED.away`,
        )
        .run(req.auth.uid, plataforma, away);
    } else {
      await db
        .prepare(
          `INSERT INTO user_presence (user_id, last_seen, away) VALUES (?, now(), ?)
           ON CONFLICT (user_id) DO UPDATE SET last_seen = now(), away = EXCLUDED.away`,
        )
        .run(req.auth.uid, away);
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro presence:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/users/me/presence-override — admin escolhe online/ausente/offline
router.post('/me/presence-override', requireAdmin, async (req, res) => {
  try {
    const uid = Number(req.auth && req.auth.uid);
    if (!uid) return res.status(401).json({ error: 'Sessão sem utilizador.' });
    const raw = req.body && req.body.status;
    const status =
      raw === 'online' || raw === 'away' || raw === 'offline'
        ? raw
        : raw === 'auto' || raw == null || raw === ''
          ? null
          : undefined;
    if (status === undefined) {
      return res.status(400).json({ error: 'Estado inválido.' });
    }
    const db = getDb();
    await ensureProfileRow(db, uid);
    await db
      .prepare(
        'UPDATE user_profiles SET presence_override = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
      )
      .run(status, uid);
    res.json({ ok: true, presence_override: status });
  } catch (error) {
    console.error('Erro presence override:', error.message);
    res.status(500).json({ error: 'Não foi possível guardar o estado.' });
  }
});

// GET /api/users/list — todos os membros + sinal online/offline
router.get('/list', attachAuth, async (req, res) => {
  try {
    await garantirAway();
    const db = getDb();
    const rows = await db
      .prepare(
        `SELECT u.id, u.username,
                (SELECT COUNT(*)::int FROM users u2 WHERE u2.id <= u.id AND COALESCE(u2.password_hash, '') NOT LIKE '!%') AS display_id,
                p.avatar_url, p.mouse, p.dpi, p.banner_id, p.background_id, p.musica_id, p.musica_url, p.musica_nome, p.musica_inicio, p.musica_fim, p.dynamic_colors, p.accent_color, p.name_color, p.name_effect, p.borda_cor, p.fonte_perfil,
                p.card_style, p.profile_style, p.cs2_inventory_eur, p.presence_override,
                p.socials, p.live_platform, p.live_url, p.live_since, p.live_until, p.live_auto,
                (p2.last_seen IS NOT NULL AND p2.last_seen > now() - interval '4 minutes') AS online,
                p2.last_seen,
                p2.away,
                CASE WHEN p2.last_seen IS NOT NULL AND p2.last_seen > now() - interval '4 minutes'
                     THEN p2.plataforma END AS plataforma
         FROM users u
         LEFT JOIN user_profiles p ON p.user_id = u.id
         LEFT JOIN user_presence p2 ON p2.user_id = u.id
         WHERE u.password_hash NOT LIKE '!%'
           AND lower(u.username) NOT LIKE 'teste%'
         ORDER BY u.username`,
      )
      .all();
    const badges = await db.prepare('SELECT user_id, badge FROM user_badges').all();
    const byUser = {};
    for (const b of badges) (byUser[b.user_id] = byUser[b.user_id] || []).push(b.badge);
    /* Distinção secreta do Enigma (contagem de semanas ganhas) */
    try {
      const venc = await db
        .prepare('SELECT user_id, count(*)::int AS n FROM public.enigma_vencedores GROUP BY user_id')
        .all();
      for (const v of venc) {
        if (Number(v.n) > 0) {
          const uid = Number(v.user_id);
          byUser[uid] = byUser[uid] || [];
          byUser[uid].push(`enigma-${Number(v.n)}`);
        }
      }
    } catch {
      /* tabela ainda não existe */
    }
    // distinções de overclock (leitura real do PC) — para os membros
    const dists = await Promise.all(rows.map((r) => distincoesOverclock(r.id)));
    const ranks = await Promise.all(rows.map((r) => gameRanksOf(r.id)));
    const games = await Promise.all(rows.map((r) => gameAccountsOf(r.id)));
    const valoresInv = await db
      .prepare(
        `SELECT cc.user_id, COALESCE(SUM(COALESCE(mp.preco, cc.custo, 0)), 0)::int AS valor
           FROM public.cosmeticos_compras cc
           LEFT JOIN public.mercado_precos mp ON mp.item_id = cc.item_id
          WHERE cc.tipo IN ('carta', 'cor')
          GROUP BY cc.user_id`,
      )
      .all()
      .catch(() => []);
    const inventarioPorUser = new Map(
      valoresInv.map((v) => [Number(v.user_id), Number(v.valor) || 0]),
    );
    res.json({
      users: rows.map((r, i) => ({
        id: Number(r.id),
        display_id: Number(r.display_id) || null,
        username: r.username,
        avatar_url: r.avatar_url || null,
        mouse: r.mouse || null,
        dpi: r.dpi || null,
        banner_id: r.banner_id || null,
        background_id: r.background_id || null,
        musica_id: r.musica_id || null,
        musica_url: r.musica_url || null,
        musica_nome: r.musica_nome || null,
        musica_inicio: r.musica_inicio != null ? Number(r.musica_inicio) : 0,
        musica_fim: r.musica_fim != null ? Number(r.musica_fim) : 0,
        dynamic_colors: r.dynamic_colors != null ? Boolean(r.dynamic_colors) : true,
        accent_color: r.accent_color || null,
        name_color: r.name_color || null,
        name_effect: r.name_effect || null,
        borda_cor: r.borda_cor || null,
        fonte_perfil: null,
        card_style: r.card_style || 'padrao',
        profile_style: r.profile_style || 'padrao',
        cs2_inventory_eur: r.cs2_inventory_eur != null ? Number(r.cs2_inventory_eur) : 0,
        inventario_valor: inventarioPorUser.get(Number(r.id)) || 0,
        socials: parseSocials(r.socials),
        live_auto: r.live_auto != null ? Boolean(r.live_auto) : true,
        live:
          r.live_url && r.live_until && new Date(r.live_until).getTime() > Date.now()
            ? {
                platform: r.live_platform || 'youtube',
                url: r.live_url,
                since: r.live_since || null,
                until: r.live_until,
                manual: true,
              }
            : null,
        online:
          r.presence_override === 'offline'
            ? false
            : r.presence_override === 'online' || r.presence_override === 'away'
              ? true
              : Boolean(r.online),
        away:
          r.presence_override === 'away'
            ? true
            : r.presence_override === 'online' || r.presence_override === 'offline'
              ? false
              : Boolean(r.online && r.away),
        last_seen: r.last_seen ? new Date(r.last_seen).toISOString() : null,
        plataforma:
          r.presence_override === 'online' || r.presence_override === 'away'
            ? r.plataforma || 'pc'
            : r.online && (r.plataforma === 'pc' || r.plataforma === 'mobile')
              ? r.plataforma
              : null,
        presence_override: r.presence_override || null,
        badges: byUser[r.id] || [],
        distincoes: dists[i] || null,
        game_ranks: ranks[i] || {},
        game_accounts: games[i] || [],
      })),
    });
  } catch (error) {
    console.error('Erro users list:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/users/online — lista leve só para o painel lateral / chat
router.get('/online', async (req, res) => {
  try {
    await garantirAway();
    const db = getDb();
    const rows = await db
      .prepare(
        `SELECT u.id, u.username, p.avatar_url, p.banner_id, p.name_color, p.name_effect,
                p.presence_override, p2.last_seen, p2.plataforma, p2.away,
                (p2.last_seen IS NOT NULL AND p2.last_seen > now() - interval '4 minutes') AS online_auto
           FROM users u
           LEFT JOIN user_profiles p ON p.user_id = u.id
           LEFT JOIN user_presence p2 ON p2.user_id = u.id
          WHERE u.password_hash NOT LIKE '!%'
            AND lower(u.username) NOT LIKE 'teste%'
            AND (
              (p2.last_seen IS NOT NULL AND p2.last_seen > now() - interval '4 minutes')
              OR p.presence_override IN ('online', 'away')
            )
          ORDER BY u.username
          LIMIT 40`,
      )
      .all();
    const badges = await db
      .prepare('SELECT user_id, badge FROM user_badges')
      .all()
      .catch(() => []);
    const badgesPorUser = new Map();
    for (const b of badges) {
      const uid = Number(b.user_id);
      if (!badgesPorUser.has(uid)) badgesPorUser.set(uid, []);
      badgesPorUser.get(uid).push(b.badge);
    }
    res.json({
      users: rows.map((r) => {
        const override = r.presence_override;
        const online =
          override === 'offline'
            ? false
            : override === 'online' || override === 'away'
              ? true
              : Boolean(r.online_auto);
        const away =
          override === 'away'
            ? true
            : override === 'online' || override === 'offline'
              ? false
              : Boolean(r.online_auto && r.away);
        return {
          id: Number(r.id),
          username: r.username,
          avatar_url: r.avatar_url || null,
          banner_id: r.banner_id || null,
          name_color: r.name_color || null,
          name_effect: r.name_effect || null,
          badges: badgesPorUser.get(Number(r.id)) || [],
          distincoes: null,
          online,
          away,
          plataforma:
            online && (r.plataforma === 'pc' || r.plataforma === 'mobile')
              ? r.plataforma
              : null,
        };
      }),
    });
  } catch (error) {
    console.error('Erro users online:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// Perfil público (+ clips visíveis ao visitante)
/* ============================================================
   Analytics simples — sem cookies, sem nomes, só contagens.
   ============================================================ */
let tabelaViews = null;
function garantirViews() {
  if (!tabelaViews) {
    tabelaViews = getDb()
      .exec(`
        CREATE TABLE IF NOT EXISTS public.page_views (
          id bigserial PRIMARY KEY,
          path text NOT NULL,
          device text,
          origem text,
          user_hash text,
          dia date NOT NULL DEFAULT (now() AT TIME ZONE 'Europe/Lisbon')::date,
          em timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS page_views_dia_idx ON public.page_views (dia DESC);
        CREATE INDEX IF NOT EXISTS page_views_path_idx ON public.page_views (path);
      `)
      .catch((e) => {
        tabelaViews = null;
        throw e;
      });
  }
  return tabelaViews;
}

const hashMembro = (uid) =>
  crypto
    .createHash('sha256')
    .update(`locaus:${uid}:${String(JWT_SECRET).slice(0, 16)}`)
    .digest('hex')
    .slice(0, 10);

router.post('/track', attachAuth, async (req, res) => {
  try {
    await garantirViews();
    const db = getDb();
    const path = String((req.body && req.body.path) || '/').slice(0, 120);
    const ref = String((req.body && req.body.referrer) || '').slice(0, 200);
    let origem = 'direto';
    if (ref) {
      try {
        origem = new URL(ref).hostname.replace(/^www\./, '');
      } catch {
        origem = 'outro';
      }
    }
    if (origem.includes('localhost')) origem = 'local';
    const ua = String(req.headers['user-agent'] || '');
    const device = /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? 'telemovel' : 'pc';
    const uid = req.auth && req.auth.uid;
    await db
      .prepare(
        'INSERT INTO public.page_views (path, device, origem, user_hash) VALUES (?, ?, ?, ?)',
      )
      .run(path, device, origem, uid ? hashMembro(uid) : null);
    res.json({ ok: true });
  } catch (e) {
    res.status(204).end();
  }
});

router.get('/analytics', requireAdmin, async (req, res) => {
  try {
    await garantirViews();
    const db = getDb();
    const desde = "(now() AT TIME ZONE 'Europe/Lisbon')::date - 13";
    const totais = await db
      .prepare(
        `SELECT COUNT(*)::int AS views,
                COUNT(DISTINCT user_hash)::int AS membros,
                COUNT(*) FILTER (WHERE user_hash IS NULL)::int AS anonimas
         FROM public.page_views WHERE dia >= ${desde}`,
      )
      .get();
    const dias = await db
      .prepare(
        `SELECT dia::text AS dia, COUNT(*)::int AS n
         FROM public.page_views WHERE dia >= ${desde}
         GROUP BY dia ORDER BY dia`,
      )
      .all();
    const paginas = await db
      .prepare(
        `SELECT path,
                COUNT(*)::int AS n,
                COUNT(DISTINCT COALESCE(user_hash, 'anon'))::int AS pessoas
         FROM public.page_views
         WHERE dia >= ${desde}
         GROUP BY path ORDER BY n DESC`,
      )
      .all();
    const dispositivos = await db
      .prepare(
        `SELECT COALESCE(device, 'pc') AS device, COUNT(*)::int AS n
         FROM public.page_views WHERE dia >= ${desde}
         GROUP BY device ORDER BY n DESC`,
      )
      .all();
    const origens = await db
      .prepare(
        `SELECT COALESCE(origem, 'direto') AS origem, COUNT(*)::int AS n
         FROM public.page_views WHERE dia >= ${desde}
         GROUP BY origem ORDER BY n DESC LIMIT 8`,
      )
      .all();
    const membros = await db
      .prepare(
        `SELECT user_hash, COUNT(*)::int AS n,
                COUNT(DISTINCT path)::int AS paginas
         FROM public.page_views
         WHERE dia >= ${desde} AND user_hash IS NOT NULL
         GROUP BY user_hash ORDER BY n DESC LIMIT 12`,
      )
      .all();

    res.setHeader('Cache-Control', 'no-store');
    res.json({ totais, dias, paginas, dispositivos, origens, membros });
  } catch (e) {
    console.error('Analytics:', e.message);
    res.status(500).json({ error: 'Não foi possível abrir as estatísticas.' });
  }
});

router.get('/:username', attachAuth, async (req, res) => {
  try {
    const name = String(req.params.username || '');
    const user = await store.findByUsername(name.slice(0, 30));
    if (!user) return res.status(404).json({ error: 'Perfil não encontrado' });

    const auth = req.auth;
    const isOwnerOrAdmin = !!(
      auth && (auth.admin || (auth.uid && Number(auth.uid) === Number(user.id)))
    );

    const db = getDb();
    await garantirAway();
    const rows = await db
      .prepare(
        `SELECT c.*, u.username, p.avatar_url AS author_avatar
         FROM clips c
         JOIN users u ON u.id = c.user_id
         LEFT JOIN user_profiles p ON p.user_id = c.user_id
         WHERE c.user_id = ? AND (c.visibility = 'public' OR ? = 1)
         ORDER BY c.created_at DESC, c.id DESC LIMIT 100`,
      )
      .all(user.id, isOwnerOrAdmin ? 1 : 0);

    const clips = await decorateClips(db, rows, auth);
    const stats = {
      clips: clips.length,
      likes: clips.reduce((s, c) => s + c.likes, 0),
      downloads: clips.reduce((s, c) => s + c.downloads, 0),
      views: clips.reduce((s, c) => s + (c.views || 0), 0),
      saved: clips.filter((c) => c.saved).length,
    };

    const [badges, prof, pres, dist, displayId, jogos, ranks] = await Promise.all([
      badgesOf(user.id),
      profileOf(user.id),
      getDb()
        .prepare('SELECT last_seen, away FROM user_presence WHERE user_id = ?')
        .get(user.id)
        .catch(() => null),
      distincoesOverclock(user.id),
      displayIdOf(user.id),
      gameAccountsOf(user.id),
      gameRanksOf(user.id),
    ]);

    // "online agora" — mesma regra da lista de membros (2 minutos),
    // com o estado manual do perfil a ter prioridade.
    const onlineAuto = !!(
      pres &&
      pres.last_seen &&
      Date.now() - new Date(pres.last_seen).getTime() < 240000
    );
    const override = prof && prof.presence_override;
    const online =
      override === 'offline'
        ? false
        : override === 'online' || override === 'away'
          ? true
          : onlineAuto;
    const away =
      override === 'away'
        ? true
        : override === 'online' || override === 'offline'
          ? false
          : Boolean(onlineAuto && pres && pres.away);

    res.json({
      found: true,
      profile: {
        id: user.id,
        display_id: displayId,
        username: user.username,
        created_at: user.created_at,
        badges,
        distincoes: dist,
        online,
        away,
        game_accounts: jogos,
        game_ranks: ranks,
        ...prof,
        // as contas de jogo ficam no backend (painel admin) — não saem aqui
      },
      isOwner: isOwnerOrAdmin,
      stats,
      clips,
    });
  } catch (error) {
    console.error('Erro users profile:', error.message);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// Álbum de cartas de um membro (visível a todos)
router.get('/:username/album', attachAuth, async (req, res) => {
  try {
    const name = String(req.params.username || '');
    const user = await store.findByUsername(name.slice(0, 30));
    if (!user) return res.status(404).json({ error: 'Perfil não encontrado' });

    const cosmeticos = require('../cosmeticos');
    const cartas = cosmeticos.ITENS.filter((x) => x.tipo === 'carta');
    const porId = new Map(cartas.map((c) => [c.id, c]));

    const db = getDb();
    const rows = await db
      .prepare(
        "SELECT item_id FROM public.cosmeticos_compras WHERE user_id = ? AND tipo = 'carta'",
      )
      .all(user.id)
      .catch(() => []);
    const perfil = await db
      .prepare('SELECT card_style FROM public.user_profiles WHERE user_id = ?')
      .get(user.id)
      .catch(() => null);

    const owned = new Set(rows.map((r) => r.item_id));
    const lista = [...owned]
      .map((id) => porId.get(id))
      .filter(Boolean)
      .map((c) => ({ valor: c.valor, nome: c.nome }));

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      total: cartas.length,
      cartas: lista,
      equipada: (perfil && perfil.card_style) || null,
    });
  } catch (e) {
    console.error('Álbum:', e.message);
    res.status(500).json({ error: 'Não foi possível abrir o álbum.' });
  }
});

// Erros próprios deste router (ex.: foto acima do limite)
router.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Foto demasiado grande (máx. 4 MB).' });
  }
  next(err);
});

module.exports = { usersRouter: router };
