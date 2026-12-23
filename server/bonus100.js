/* ============================================================
   BÓNUS DE 100 MOEDAS — entregue a todos os membros existentes.
   O motivo no mercado_ledger garante que ninguém recebe duas vezes.
   O aviso aparece uma única vez, na próxima entrada do utilizador:
   a tabela mercado_bonus_avisos guarda quem já fechou o aviso
   (assim não volta a aparecer noutro dispositivo/browser).
   ============================================================ */
const { getDb } = require('./database');

const MOTIVO = 'bonus-100-moedas-2026-12';
const VALOR = 100;

let tabelasProntas = false;

async function garantirTabelasBonus100(db) {
  if (tabelasProntas) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS public.mercado_ledger (
         id bigserial PRIMARY KEY,
         user_id bigint NOT NULL,
         valor numeric NOT NULL,
         motivo text,
         em timestamptz NOT NULL DEFAULT now()
       );
       CREATE INDEX IF NOT EXISTS mercado_ledger_idx ON public.mercado_ledger (user_id);
       CREATE TABLE IF NOT EXISTS public.mercado_bonus_avisos (
         user_id bigint NOT NULL,
         motivo text NOT NULL,
         avisado_em timestamptz NOT NULL DEFAULT now(),
         PRIMARY KEY (user_id, motivo)
       );`,
    )
    .run()
    .catch(() => {});
  tabelasProntas = true;
}

/* Dá 100 moedas a todos os membros ativos que ainda não as receberam.
   É idempotente: correr outra vez não dá moedas a mais. */
async function darMoedas100() {
  const db = getDb();
  await garantirTabelasBonus100(db);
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
    .all(VALOR, MOTIVO, MOTIVO);

  const n = Array.isArray(rows) ? rows.length : 0;
  if (n) console.log(`Bónus 100 moedas: ${VALOR} moedas entregues a ${n} membros.`);
  return n;
}

module.exports = { MOTIVO, VALOR, darMoedas100, garantirTabelasBonus100 };
