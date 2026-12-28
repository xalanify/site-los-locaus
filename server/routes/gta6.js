/* ============================================================
   GTA6 — downloads do tutorial
   - early_xmas.zip: servidor local (disco E:) com fallback para o
     release do repositório do site.
   - Port Hub by Xalana (Windows .exe / Linux x86_64) e Paginação by
     Xalana (Windows .exe / Linux x86_64): NUNCA são guardados neste
     repositório nem no release do Locaus. Os botões vão sempre buscar
     a última release dos repositórios oficiais no GitHub:
     https://github.com/xalanify/XalanaPorts/releases
     https://github.com/xalanify/XalanaPagefile/releases
   ============================================================ */
const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const fetchFn = typeof fetch === 'function' ? fetch : require('node-fetch');

const BASE_JOGOS =
  process.env.GTA6_JOGOS_DIR ||
  (fs.existsSync('/mnt/Disco-E/Jogos') ? '/mnt/Disco-E/Jogos' : 'E:/Jogos');

/* Cópia online do early_xmas.zip (usada quando o disco local E: não
   existe, ex.: no servidor de produção). */
const RELEASE_URL =
  'https://github.com/xalanify/site-los-locaus/releases/download/gta6-instalacao';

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

const FICHEIROS = {
  'early-xmas': {
    caminho: path.join(BASE_JOGOS, 'early_xmas.zip'),
    nome: 'early_xmas.zip',
  },
};

const REMOTOS = {
  'early-xmas': `${RELEASE_URL}/early_xmas.zip`,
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
     oficial no GitHub. Nenhum binário fica guardado no projeto do Locaus. */
  const releaseUrl = RELEASE_DOWNLOADS[tipo];
  if (releaseUrl) {
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, releaseUrl);
  }

  const item = FICHEIROS[tipo];
  if (!item) return res.status(404).json({ error: 'Ficheiro não encontrado.' });

  try {
    if (fs.existsSync(item.caminho)) {
      res.setHeader('Cache-Control', 'no-store');
      res.download(item.caminho, item.nome, (erro) => {
        if (erro && !res.headersSent) {
          console.error(`GTA6 download (${item.nome}):`, erro.message);
          res.status(500).json({ error: 'Não foi possível iniciar o download.' });
        }
      });
      return;
    }

    const remoto = REMOTOS[tipo];
    if (remoto) {
      res.setHeader('Cache-Control', 'no-store');
      return res.redirect(302, remoto);
    }

    console.warn(`GTA6 download: ficheiro em falta — ${item.caminho}`);
    return res.status(404).json({ error: 'Ficheiro não encontrado no servidor local.' });
  } catch (e) {
    if (!res.headersSent) {
      res.status(500).json({ error: e.message || 'Erro ao preparar o download.' });
    }
  }
});

module.exports = { gta6Router: router };
