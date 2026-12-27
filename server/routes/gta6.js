/* ============================================================
   GTA6 — downloads do tutorial
   - early_xmas.zip e Paginação by Xalana: servidor local (disco E:)
     com fallback para o release do repositório do site.
   - Port Hub by Xalana (Windows .exe / Linux x86_64): NUNCA são
     guardados neste repositório nem no release do Locaus. Os botões
     vão sempre buscar a última release do GitHub:
     https://github.com/xalanify/XalanaPorts/releases
   ============================================================ */
const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const fetchFn = typeof fetch === 'function' ? fetch : require('node-fetch');

const BASE_JOGOS =
  process.env.GTA6_JOGOS_DIR ||
  (fs.existsSync('/mnt/Disco-E/Jogos') ? '/mnt/Disco-E/Jogos' : 'E:/Jogos');

/* Cópia online dos ficheiros do GTA6 (usada quando o disco local E: não
   existe, ex.: no servidor de produção). */
const RELEASE_URL =
  'https://github.com/xalanify/site-los-locaus/releases/download/gta6-instalacao';

/* Port Hub by Xalana — sempre a última release do repositório oficial. */
const XALANA_PORTS_REPO = 'xalanify/XalanaPorts';
const XALANA_PORTS_RELEASES_URL = `https://github.com/${XALANA_PORTS_REPO}/releases`;
const XALANA_PORTS_LATEST_URL = `https://github.com/${XALANA_PORTS_REPO}/releases/latest/download`;

const XALANA_PORTS_ASSETS = {
  win: 'XalanaPorts.exe',
  linux: 'xalana-ports-linux-x86_64',
};

const XALANA_PORTS_DOWNLOADS = {
  ports: XALANA_PORTS_ASSETS.win,
  'ports-win': XALANA_PORTS_ASSETS.win,
  'ports-linux': XALANA_PORTS_ASSETS.linux,
};

const PORTS_META_TTL_MS = 5 * 60 * 1000;
let portsMetaCache = { data: null, at: 0 };

const FICHEIROS = {
  'early-xmas': {
    caminho: path.join(BASE_JOGOS, 'early_xmas.zip'),
    nome: 'early_xmas.zip',
  },
  paginacao: {
    caminho: path.join(
      BASE_JOGOS,
      'XalanaPagefile',
      'publish-single',
      'Paginação by Xalana.exe',
    ),
    nome: 'Paginação by Xalana.exe',
  },
};

const REMOTOS = {
  'early-xmas': `${RELEASE_URL}/early_xmas.zip`,
  paginacao: `${RELEASE_URL}/Paginacao-by-Xalana.exe`,
};

async function fetchLatestPortsRelease() {
  const now = Date.now();
  if (portsMetaCache.data && now - portsMetaCache.at < PORTS_META_TTL_MS) {
    return portsMetaCache.data;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'locaus-site',
  };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const r = await fetchFn(`https://api.github.com/repos/${XALANA_PORTS_REPO}/releases/latest`, {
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
        url: asset.browser_download_url || `${XALANA_PORTS_LATEST_URL}/${name}`,
        latestUrl: `${XALANA_PORTS_LATEST_URL}/${name}`,
      };
    };

    const data = {
      ok: true,
      repo: XALANA_PORTS_REPO,
      version: String(rel.tag_name || '').replace(/^v/i, ''),
      tag: rel.tag_name || '',
      name: rel.name || `Port Hub by Xalana ${rel.tag_name || ''}`.trim(),
      publishedAt: rel.published_at || null,
      releaseUrl: rel.html_url || XALANA_PORTS_RELEASES_URL,
      releasesUrl: XALANA_PORTS_RELEASES_URL,
      assets: {
        win: assetInfo(XALANA_PORTS_ASSETS.win),
        linux: assetInfo(XALANA_PORTS_ASSETS.linux),
      },
    };

    portsMetaCache = { data, at: Date.now() };
    return data;
  } catch (err) {
    if (portsMetaCache.data) return portsMetaCache.data;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* Metadados da última release do Port Hub (para os botões mostrarem a versão
   certa ao abrir o site). Resposta leve e em cache para proteger a Vercel e
   o limite de pedidos da API do GitHub. */
router.get('/ports/latest', async (req, res) => {
  try {
    const data = await fetchLatestPortsRelease();
    res.setHeader(
      'Cache-Control',
      'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
    );
    return res.json(data);
  } catch (err) {
    console.error('GTA6 Port Hub latest:', err.message || err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({
      ok: false,
      error: 'Não foi possível obter a última versão do Port Hub.',
    });
  }
});

router.get('/download/:tipo', (req, res) => {
  const tipo = String(req.params.tipo || '');

  /* Port Hub by Xalana: redireciona sempre para o asset da última release
     oficial no GitHub. Nenhum binário fica guardado no projeto do Locaus. */
  const portsAsset = XALANA_PORTS_DOWNLOADS[tipo];
  if (portsAsset) {
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, `${XALANA_PORTS_LATEST_URL}/${portsAsset}`);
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
