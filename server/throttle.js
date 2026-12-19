/* ============================================================
   Throttle global entre instâncias (Vercel Fluid CPU)
   ------------------------------------------------------------
   Guarda a última execução numa chave de mercado_settings.
   Evita que cada cold start / cada região repita sincronizações
   externas e UPDATEs pesados em simultâneo.
   ============================================================ */
const { getDb } = require('./database');

const ultimoLocal = new Map();

async function podeCorrer(nome, minMs) {
  const agora = Date.now();
  const anterior = ultimoLocal.get(nome) || 0;
  if (agora - anterior < minMs) return false;
  ultimoLocal.set(nome, agora);

  try {
    const db = getDb();
    const chave = `sync:${nome}`;
    const row = await db
      .prepare(
        `INSERT INTO public.mercado_settings (chave, valor) VALUES (?, ?)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor
         WHERE (EXCLUDED.valor::bigint - COALESCE(NULLIF(public.mercado_settings.valor, '')::bigint, 0)) >= ?
         RETURNING chave`,
      )
      .get(chave, String(agora), String(Math.max(1000, Number(minMs) || 60_000)));
    return Boolean(row);
  } catch {
    // Se a tabela/BD falhar, deixa seguir (mais vale atualizar do que ficar preso).
    return true;
  }
}

module.exports = { podeCorrer };
