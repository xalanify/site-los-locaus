/* ============================================================
   CS2 — jogos ao vivo e previsões
   ------------------------------------------------------------
   Fonte: bo3.gg (API pública). Sincroniza os jogos recentes /
   próximos e resolve as previsões quando o jogo termina.
   ============================================================ */
const { getDb } = require('./database');
const { podeCorrer } = require('./throttle');

const BASE = 'https://api.bo3.gg/api/v1';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36';
const TTL = 5 * 60 * 1000;
let cache = { t: 0, dados: null };
let emCurso = null;

async function json(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`bo3 ${r.status}`);
  return r.json();
}

function statusNum(s) {
  if (s === 'live' || s === 'current') return 2;
  if (s === 'finished' || s === 'defwin') return 3;
  return 1;
}

const normalizarEquipa = (v) =>
  String(v || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

function vencedor(d) {
  const a = Number(d.team1_id);
  const b = Number(d.team2_id);
  const w = Number(d.winner_team_id);
  if (w && w === a) return 'a';
  if (w && w === b) return 'b';
  const sa = Number(d.team1_score) || 0;
  const sb = Number(d.team2_score) || 0;
  if (sa > sb) return 'a';
  if (sb > sa) return 'b';
  return null;
}

async function detalhe(slug) {
  try {
    return await json(`${BASE}/matches/${encodeURIComponent(slug)}?join=team1,team2,tournament`);
  } catch {
    return null;
  }
}

async function sincronizar({ forcar = false } = {}) {
  if (!forcar && cache.dados && Date.now() - cache.t < TTL) return cache.dados;
  if (emCurso) return emCurso;

  emCurso = (async () => {
    try {
      const permitido = await podeCorrer('cs2previsoes', forcar ? 60_000 : TTL);
      if (!permitido) return cache.dados ? { ...cache.dados, cached: true } : { ok: true, cached: true };
      const [porFim, porInicio] = await Promise.all([
        json(`${BASE}/matches?page=1&limit=40&sort=-end_date`),
        json(`${BASE}/matches?page=1&limit=40&sort=-start_date`),
      ]);
      const mapa = new Map();
      for (const m of [...(porFim.results || []), ...(porInicio.results || [])]) {
        if (!m || !m.id) continue;
        mapa.set(Number(m.id), m);
      }
      const agora = Date.now();
      const brutos = [...mapa.values()]
        .filter((m) => m && ['s', 'a'].includes(String(m.tier || '').toLowerCase()))
        .filter((m) => ['upcoming', 'live', 'finished', 'defwin', 'current'].includes(m.status))
        .filter((m) => {
          if (m.team1_id && m.team2_id) return true;
          // torneios futuros Tier 1 ainda sem equipas definidas
          return m.status === 'upcoming';
        })
        .filter((m) => {
          if (m.status !== 'defwin') return true;
          const t = new Date(m.start_date).getTime();
          return Number.isFinite(t) && t <= agora + 60 * 60 * 1000;
        })
        .slice(0, 30);

      const detalhes = [];
      for (let i = 0; i < brutos.length; i += 6) {
        const grupo = brutos.slice(i, i + 6);
        const ds = await Promise.all(grupo.map((m) => detalhe(m.slug)));
        ds.forEach((d, idx) => {
          if (d) detalhes.push(d);
        });
      }

      // A lista global só traz alguns jogos. A página de cada torneio
      // atual/próximo traz TODAS as rondas (incluindo Round 5 e playoffs).
      try {
        const listaTorneios = await json(
          `${BASE}/tournaments?page=1&limit=10&sort=start_date&filter[tournaments.status][in]=current,upcoming&filter[tournaments.tier][in]=s,a`,
        );
        const torneios = (listaTorneios.results || []).slice(0, 6);
        for (const t of torneios) {
          try {
            const det = await json(`${BASE}/tournaments/${encodeURIComponent(t.slug)}`);
            const info = {
              name: det.name || t.name,
              image_url: det.image_url || t.image_url,
              region: det.region || t.region,
            };
            for (const stage of det.stages || []) {
              for (const round of stage.rounds || []) {
                for (const m of round.matches || []) {
                  if (m && m.id) detalhes.push({ ...m, tournament: info });
                }
              }
            }
          } catch {
            /* torneio sem detalhes — segue com os outros */
          }
        }
      } catch {
        /* segue com os jogos da lista global */
      }

      const porId = new Map();
      for (const d of detalhes) {
        if (d && d.id) porId.set(Number(d.id), d);
      }
      const finais = [...porId.values()];

      const db = getDb();
      for (const d of finais) {
        const torneio = d.tournament || {};
        const stream =
          (Array.isArray(d.streams) ? d.streams : []).map((s) => s && (s.url || s.embed_url)).find(Boolean) ||
          null;
        await db
          .prepare(
            `INSERT INTO cs2_matches
               (external_id, slug, competition, competition_logo, team_a, team_a_logo, team_b, team_b_logo,
                start_time, status, score_a, score_b, winner, stream_url, tier, tier_rank, region, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, now())
             ON CONFLICT (external_id) DO UPDATE SET
               slug = EXCLUDED.slug,
               competition = EXCLUDED.competition,
               competition_logo = EXCLUDED.competition_logo,
               team_a = EXCLUDED.team_a,
               team_a_logo = EXCLUDED.team_a_logo,
               team_b = EXCLUDED.team_b,
               team_b_logo = EXCLUDED.team_b_logo,
               start_time = EXCLUDED.start_time,
               status = EXCLUDED.status,
               score_a = EXCLUDED.score_a,
               score_b = EXCLUDED.score_b,
               winner = EXCLUDED.winner,
               stream_url = EXCLUDED.stream_url,
               tier = EXCLUDED.tier,
               tier_rank = EXCLUDED.tier_rank,
               region = EXCLUDED.region,
               updated_at = now()`,
          )
          .run(
            Number(d.id),
            d.slug || null,
            torneio.name || null,
            torneio.image_url || null,
            d.team1 && d.team1.name ? d.team1.name : null,
            d.team1 && d.team1.image_url ? d.team1.image_url : null,
            d.team2 && d.team2.name ? d.team2.name : null,
            d.team2 && d.team2.image_url ? d.team2.image_url : null,
            d.start_date || null,
            statusNum(d.status),
            Number(d.team1_score) || 0,
            Number(d.team2_score) || 0,
            vencedor(d),
            stream,
            d.tier || null,
            Number(d.tier_rank) || null,
            (torneio.region && torneio.region.name) || 'Global',
          );
      }

      // resolve as previsões dos jogos que já terminaram, pela equipa
      // escolhida (não pelo lado 'a'/'b', que pode mudar de ordem)
      const pendentes = await db
        .prepare(
          `SELECT p.match_id, p.user_id, p.pick, p.pick_team,
                  m.team_a, m.team_b, m.winner
             FROM cs2_predictions p
             JOIN cs2_matches m ON m.id = p.match_id
            WHERE m.status = 3
              AND m.winner IS NOT NULL
              AND p.correct IS NULL`,
        )
        .all();
      for (const p of pendentes) {
        const winnerName = p.winner === 'a' ? p.team_a : p.team_b;
        const acertou =
          p.pick_team && winnerName
            ? normalizarEquipa(p.pick_team) === normalizarEquipa(winnerName)
            : p.pick === p.winner;
        await db
          .prepare('UPDATE cs2_predictions SET correct = ? WHERE match_id = ? AND user_id = ?')
          .run(acertou, p.match_id, p.user_id);
      }

      const dados = { ok: true, atualizadoEm: new Date().toISOString() };
      cache = { t: Date.now(), dados };
      return dados;
    } catch (e) {
      console.warn('CS2 previsões sync:', e.message);
      if (cache.dados) return { ...cache.dados, aviso: e.message };
      return { ok: false, erro: e.message };
    } finally {
      emCurso = null;
    }
  })();

  return emCurso;
}

module.exports = { sincronizar };
