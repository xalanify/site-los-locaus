/* ============================================================
   GTA6 — downloads do tutorial (apenas servidor local)
   Os ficheiros ficam no disco E: desta máquina; não são copiados
   para o repositório. Em produção (sem estes ficheiros) a rota
   responde 404.
   ============================================================ */
const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

const BASE_JOGOS =
  process.env.GTA6_JOGOS_DIR ||
  (fs.existsSync('/mnt/Disco-E/Jogos') ? '/mnt/Disco-E/Jogos' : 'E:/Jogos');

/* Cópia online dos mesmos ficheiros (usada quando o disco local E: não
   existe, ex.: no servidor de produção). */
const RELEASE_URL =
  'https://github.com/xalanify/site-los-locaus/releases/download/gta6-instalacao';

const PORTS_DIR = path.join(BASE_JOGOS, 'XalanaPorts');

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
  ports: {
    caminho: path.join(PORTS_DIR, 'dist', 'XalanaPorts.exe'),
    alternativo: path.join(PORTS_DIR, 'publish-single', 'XalanaPorts.exe'),
    nome: 'XalanaPorts.exe',
  },
  'ports-win': {
    caminho: path.join(PORTS_DIR, 'dist', 'XalanaPorts.exe'),
    alternativo: path.join(PORTS_DIR, 'publish-single', 'XalanaPorts.exe'),
    nome: 'XalanaPorts.exe',
  },
  'ports-linux': {
    caminho: path.join(PORTS_DIR, 'dist', 'xalana-ports-linux-x86_64'),
    alternativo: path.join(PORTS_DIR, 'publish-linux', 'xalana-ports'),
    nome: 'xalana-ports-linux-x86_64',
  },
};

const REMOTOS = {
  'early-xmas': `${RELEASE_URL}/early_xmas.zip`,
  paginacao: `${RELEASE_URL}/Paginacao-by-Xalana.exe`,
  ports: `${RELEASE_URL}/XalanaPorts.exe`,
  'ports-win': `${RELEASE_URL}/XalanaPorts.exe`,
  'ports-linux': `${RELEASE_URL}/xalana-ports-linux-x86_64`,
};

router.get('/download/:tipo', (req, res) => {
  const item = FICHEIROS[String(req.params.tipo || '')];
  if (!item) return res.status(404).json({ error: 'Ficheiro não encontrado.' });

  try {
    const caminho = [item.caminho, item.alternativo].filter(Boolean).find((p) => fs.existsSync(p));
    if (caminho) {
      res.setHeader('Cache-Control', 'no-store');
      res.download(caminho, item.nome, (erro) => {
        if (erro && !res.headersSent) {
          console.error(`GTA6 download (${item.nome}):`, erro.message);
          res.status(500).json({ error: 'Não foi possível iniciar o download.' });
        }
      });
      return;
    }

    const remoto = REMOTOS[String(req.params.tipo || '')];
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
