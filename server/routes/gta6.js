/* ============================================================
   GTA6 — downloads do tutorial
   - early_xmas.zip: removido dos releases do site; o botão aponta
     para o URL do GitHub que devolve 404 (erro de ficheiro em falta).
   - Port Hub by Xalana (Windows .exe / Linux x86_64) e Paginação by
     Xalana (Windows .exe / Linux x86_64): NUNCA são guardados neste
     repositório nem no release do Locaus. Os botões vão sempre buscar
     a última release dos repositórios oficiais no GitHub:
     https://github.com/xalanify/XalanaPorts/releases
     https://github.com/xalanify/XalanaPagefile/releases
   ============================================================ */
const express = require('express');

const router = express.Router();
const fetchFn = typeof fetch === 'function' ? fetch : require('node-fetch');

const EARLY_XMAS_URL =
  'https://github.com/xalanify/site-los-locaus/releases/download/gta6-instalacao/early_xmas.zip';

const RELEASE_META_TTL_MS = 5 * 60 * 1000;
const RELEASE_CACHE_HEADER =
  'public, max-age=300, s-maxage=300, stale-while-revalidate=3600';

function createLatestReleaseSource({ repo, assets, defaultName }) {
  const releasesUrl = `https://github.com/${repo}/releases`;
  const latestUrl = `${releasesUrl}/latest/download`;
  const cache = { data: null, at: 0 };

  async function fetchLatest() {
    const now = Date.now();
    if (cache.data && now - cache.at < RELEASE_META_TTL_MS) return cache.data;

    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'locaus-site',
    };
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const r = await fetchFn(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers,
        signal: controller.signal,
      });
      if (!r.ok) throw new Error(`GitHub API ${r.status}`);
      const rel = await r.json();

      const assetInfo = (name) => {
        const asset = (rel.assets || []).find((a) => a.name === name);
        if (!asset) return null;
        return {
          name: asset.name,
          size: asset.size || null,
          digest: asset.digest || null,
          url: asset.browser_download_url || `${latestUrl}/${name}`,
          latestUrl: `${latestUrl}/${name}`,
        };
      };

      const data = {
        ok: true,
        repo,
        version: String(rel.tag_name || '').replace(/^v/i, ''),
        tag: rel.tag_name || '',
        name: rel.name || `${defaultName} ${rel.tag_name || ''}`.trim(),
        publishedAt: rel.published_at || null,
        releaseUrl: rel.html_url || releasesUrl,
        releasesUrl,
        assets: {
          win: assetInfo(assets.win),
          linux: assetInfo(assets.linux),
        },
      };

      cache.data = data;
      cache.at = Date.now();
      return data;
    } catch (err) {
      if (cache.data) return cache.data;
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    repo,
    latestUrl,
    fetchLatest,
    downloadUrl: (assetName) => `${latestUrl}/${assetName}`,
  };
}

/* Port Hub by Xalana — sempre a última release do repositório oficial. */
const PORTS_SOURCE = createLatestReleaseSource({
  repo: 'xalanify/XalanaPorts',
  defaultName: 'Port Hub by Xalana',
  assets: {
    win: 'XalanaPorts.exe',
    linux: 'xalana-ports-linux-x86_64',
  },
});

/* Paginação by Xalana — sempre a última release do repositório oficial. */
const PAGEFILE_SOURCE = createLatestReleaseSource({
  repo: 'xalanify/XalanaPagefile',
  defaultName: 'Paginação by Xalana',
  assets: {
    win: 'XalanaPagefile.exe',
    linux: 'xalana-pagefile-linux-x86_64',
  },
});

const RELEASE_DOWNLOADS = {
  ports: PORTS_SOURCE.downloadUrl('XalanaPorts.exe'),
  'ports-win': PORTS_SOURCE.downloadUrl('XalanaPorts.exe'),
  'ports-linux': PORTS_SOURCE.downloadUrl('xalana-ports-linux-x86_64'),
  paginacao: PAGEFILE_SOURCE.downloadUrl('XalanaPagefile.exe'),
  'paginacao-win': PAGEFILE_SOURCE.downloadUrl('XalanaPagefile.exe'),
  'paginacao-linux': PAGEFILE_SOURCE.downloadUrl('xalana-pagefile-linux-x86_64'),
};

const EXTRA_DOWNLOADS = {
  'early-xmas': EARLY_XMAS_URL,
};

function latestReleaseHandler(source, label) {
  return async (req, res) => {
    try {
      const data = await source.fetchLatest();
      res.setHeader('Cache-Control', RELEASE_CACHE_HEADER);
      return res.json(data);
    } catch (err) {
      console.error(`GTA6 ${label} latest:`, err.message || err);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({
        ok: false,
        error: `Não foi possível obter a última versão de ${label}.`,
      });
    }
  };
}

/* Metadados da última release (para os botões mostrarem a versão certa ao
   abrir o site). Resposta leve e em cache para proteger a Vercel e o limite
   de pedidos da API do GitHub. */
router.get('/ports/latest', latestReleaseHandler(PORTS_SOURCE, 'Port Hub'));
router.get('/pagefile/latest', latestReleaseHandler(PAGEFILE_SOURCE, 'Paginação'));

router.get('/download/:tipo', (req, res) => {
  const tipo = String(req.params.tipo || '');

  /* Port Hub / Paginação: redireciona sempre para o asset da última release
     oficial no GitHub. early-xmas aponta para o asset removido do release do
     Locaus (o GitHub responde 404, tal como pretendido). */
  const target = RELEASE_DOWNLOADS[tipo] || EXTRA_DOWNLOADS[tipo];
  if (target) {
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, target);
  }

  return res.status(404).json({ error: 'Ficheiro não encontrado.' });
});

module.exports = { gta6Router: router };
