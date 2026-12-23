/* Dá 100 moedas a todos os membros existentes (uma única vez).
   Uso: node scripts/dar-bonus100.js
   Lê as credenciais da base de dados de server/.env. */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', 'server', '.env') });

const { darMoedas100, MOTIVO, VALOR } = require('../server/bonus100');

darMoedas100()
  .then((n) => {
    console.log(`Bónus de ${VALOR} moedas (${MOTIVO}): ${n} membro(s) receberam agora.`);
    process.exit(0);
  })
  .catch((e) => {
    console.error('Falha ao dar o bónus de 100 moedas:', e.message);
    process.exit(1);
  });
