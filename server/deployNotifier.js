/* ============================================================
   AVISO AUTOMÁTICO DE NOVA VERSÃO
   ------------------------------------------------------------
   Quando o site é publicado, o build cria client/dist/version.json.
   No arranque do servidor (produção), se esta versão ainda não foi
   anunciada, envia push + notificação no sino a todos os membros.

   Só corre em produção e apenas uma vez por versão. Em localhost
   não envia nada.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { getDb } = require('./database');
const { notifyTodos, pushAtivo } = require('./notify');

const CLOUD_MARCAS = [
  'RAILWAY_ENVIRONMENT',
  'RAILWAY_PROJECT_ID',
  'RAILWAY_SERVICE_ID',
  'RAILWAY_GIT_COMMIT_SHA',
  'RAILWAY_PUBLIC_DOMAIN',
  'RAILWAY_STATIC_URL',
  'RAILWAY_DEPLOYMENT_ID',
  'VERCEL',
  'RENDER',
  'DYNO',
  'K_SERVICE',
];

const emProducao = () => {
  if (process.env.DEPLOY_NOTIFY === '0') return false;
  if (String(process.env.NODE_ENV || '').toLowerCase() !== 'production') return false;
  const site = String(process.env.SITE_URL || '');
  if (!site || /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(site)) return false;
  // Railway/cloud ou Linux de produção (o local de desenvolvimento é Windows).
  if (CLOUD_MARCAS.some((k) => process.env[k])) return true;
  return process.platform === 'linux' && Boolean(process.env.PORT);
};

function lerVersao() {
  // versão gerada pelo scripts/build.js (muda em cada build/deploy)
  try {
    const raw = fs.readFileSync(
      path.join(__dirname, '..', 'client', 'dist', 'version.json'),
      'utf8',
    );
    const dados = JSON.parse(raw);
    if (dados && dados.version) return String(dados.version);
  } catch {
    /* sem version.json */
  }

  // fallback: commit do deploy
  const commit =
    process.env.RAILWAY_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA;
  if (commit) return String(commit);

  // último fallback: hash do bundle atual
  try {
    const html = fs.readFileSync(
      path.join(__dirname, '..', 'client', 'dist', 'index.html'),
      'utf8',
    );
    const m = html.match(/assets\/index-([A-Za-z0-9_-]+)\.js/);
    if (m) return `build-${m[1]}`;
  } catch {
    /* sem dist */
  }
  return null;
}

async function marcarUmaVez(chave) {
  const db = getDb();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS public.avisos_push (
         chave text primary key,
         criado_em timestamptz not null default now()
       )`,
    )
    .run()
    .catch(() => {});
  const novo = await db
    .prepare(
      `INSERT INTO public.avisos_push (chave) VALUES (?)
       ON CONFLICT (chave) DO NOTHING RETURNING chave`,
    )
    .get(chave);
  return Boolean(novo);
}

async function avisarNovaVersao() {
  if (!emProducao()) return { enviado: false, motivo: 'fora de producao' };

  // Permite silenciar um deploy específico: se existir a chave, é
  // consumida e este deploy não envia notificação. O seguinte volta
  // ao normal.
  try {
    const silenciado = await getDb()
      .prepare(
        "DELETE FROM public.mercado_settings WHERE chave = 'deploy_silencioso' RETURNING chave",
      )
      .get();
    if (silenciado) return { enviado: false, motivo: 'deploy silenciado' };
  } catch {
    /* sem tabela de settings */
  }

  if (!pushAtivo()) return { enviado: false, motivo: 'push desligado' };

  const versao = lerVersao();
  if (!versao) return { enviado: false, motivo: 'sem versao' };

  const chave = `deploy:${versao}`;
  const primeiraVez = await marcarUmaVez(chave).catch(() => false);
  if (!primeiraVez) return { enviado: false, motivo: 'versao ja anunciada', versao };

  const link = `/?nova-versao=${encodeURIComponent(versao)}`;
  const tag = `deploy-${String(versao).slice(0, 18)}`;

  const enviados = await notifyTodos({
    type: 'sistema',
    entity: 'deploy',
    entityId: null,
    title: 'Nova atualização no Locaus',
    body: 'Já está disponível uma versão nova. Toca para abrir e atualizar.',
    link,
    tipo: 'update',
    tag,
  }).catch((e) => {
    console.error('Aviso de deploy:', e.message);
    return 0;
  });

  // limpa chaves antigas (mais de 30 dias)
  await getDb()
    .prepare("DELETE FROM public.avisos_push WHERE criado_em < now() - interval '30 days'")
    .run()
    .catch(() => {});

  return { enviado: true, versao, membros: enviados };
}

module.exports = { avisarNovaVersao, lerVersao, emProducao };
