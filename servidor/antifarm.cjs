'use strict';
/*
 * Anti-farm (combinar vitórias): quantas vezes as MESMAS duas pessoas se enfrentaram nas últimas 24 h.
 * Por par (conta, ou nome quando não há conta): 1ª–3ª partida = recompensa cheia · 4ª–5ª = metade · 6ª em diante = sem recompensa.
 * Vale só entre pessoas (bots não contam) e só nos modos com rival humano (1v1, 2v2, trio, coroa). Guardado em DADOS/pares.json.
 */
const fs = require('fs'), path = require('path');
const DADOS = process.env.DADOS || path.join(__dirname, 'dados'), ARQ = path.join(DADOS, 'pares.json');
const JANELA = 24 * 3600e3, CHEIO = 3, METADE = 5;
let pares = {};
try { pares = JSON.parse(fs.readFileSync(ARQ, 'utf8')) || {}; } catch {}
let gravar = null;
function salvar() { clearTimeout(gravar); gravar = setTimeout(() => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(pares)); } catch {} }, 2000); }
const quem = j => j.contaId ? 'c:' + j.contaId : 'n:' + String((j.perfil && j.perfil.name) || '').trim().toLowerCase();
const chave = (a, b) => [a, b].sort().join('|');
function limpar(agora) { for (const k of Object.keys(pares)) { pares[k] = pares[k].filter(t => agora - t < JANELA); if (!pares[k].length) delete pares[k]; } }
// times: lista de listas de jogadores humanos por lado. Registra a partida e devolve, por jogador, { f: fator 0/0.5/1, n: nº da partida contra esse rival }
function registrar(times) {
  const agora = Date.now(); limpar(agora);
  const out = new Map();
  for (let i = 0; i < times.length; i++) for (const a of times[i]) {
    let pior = 0;
    for (let k = 0; k < times.length; k++) if (k !== i) for (const b of times[k]) {
      const c = chave(quem(a), quem(b)); if (quem(a) === quem(b)) continue;
      pior = Math.max(pior, (pares[c] || []).length + 1);
    }
    out.set(a, { f: pior > METADE ? 0 : pior > CHEIO ? 0.5 : 1, n: pior });
  }
  for (let i = 0; i < times.length; i++) for (const a of times[i]) for (let k = i + 1; k < times.length; k++) for (const b of times[k]) {
    if (quem(a) === quem(b)) continue; const c = chave(quem(a), quem(b)); (pares[c] = pares[c] || []).push(agora);
  }
  salvar(); return out;
}
module.exports = { registrar, quem, CHEIO, METADE };
