/* ============================================================
   BÓNUS DE NATAL — 10 moedas por membro, uma única vez.
   O motivo no mercado_ledger garante que ninguém recebe duas vezes.
   ============================================================ */
const { getDb } = require('./database');

const MOTIVO = 'natal-2026-10-moedas';
const VALOR = 10;

let emCurso = null;

async function darMoedasNatal() {
  if (emCurso) return emCurso;
  emCurso = (async () => {
    const db = getDb();
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS public.mercado_ledger (
           id bigserial PRIMARY KEY,
           user_id bigint NOT NULL,
           valor numeric NOT NULL,
           motivo text,
           em timestamptz NOT NULL DEFAULT now()
         );
         CREATE INDEX IF NOT EXISTS mercado_ledger_idx ON public.mercado_ledger (user_id);`,
      )
      .run()
      .catch(() => {});

    const rows = await db
      .prepare(
        `INSERT INTO public.mercado_ledger (user_id, valor, motivo)
         SELECT u.id, ?, ?
           FROM public.users u
          WHERE u.password_hash NOT LIKE '!%'
            AND NOT EXISTS (
              SELECT 1 FROM public.mercado_ledger l
               WHERE l.user_id = u.id AND l.motivo = ?
            )
         RETURNING user_id`,
      )
      .all(VALOR, MOTIVO, MOTIVO)
      .catch(() => []);

    const n = Array.isArray(rows) ? rows.length : 0;
    if (n) console.log(`Bónus de Natal: ${VALOR} moedas entregues a ${n} membros.`);
    return n;
  })().finally(() => {
    emCurso = null;
  });
  return emCurso;
}

module.exports = { darMoedasNatal, MOTIVO, VALOR };
