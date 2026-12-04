'use strict';
/*
 * Progressão da conta no SERVIDOR (etapa 1 do "servidor é o único que concede").
 *  - c.prog guarda o que vale: moedas, cristais, nível/XP de cada campeão, nível da conta, passivas e rendimento diário.
 *  - O jogo (cliente) continua enviando o pacote de progresso; antes de gravar, o servidor CONFERE o que veio:
 *      · nível e XP dos campeões e da conta: sempre o valor do servidor (o cliente não consegue subir);
 *      · moedas e cristais: o cliente só pode GASTAR (valor menor). Ganho só pelo servidor, mais uma pequena franquia diária
 *        para o que ainda é calculado no aparelho (missões, giro diário…): EXTRA_DIA;
 *      · passivas: aceitas só se couberem nos pontos do nível que o SERVIDOR registrou;
 *      · acessórios: ids válidos e sem duplicatas; posse exigida quando os itens são pagos;
 *      · campeões/habilidades novos: só se moedas ou cristais baixaram no mesmo envio.
 *  - Quem concede é o servidor: no fim de cada partida online (conceder), com o fator do anti-farm.
 *  - Na primeira vez a conta "adota" o progresso que já estava gravado (com limites) — é a migração das contas antigas.
 */
const ITENS = require('./itens.cjs');
const ITENS_LIVRES = process.env.ITENS_GRATIS !== '0';   // mesmo padrão de js/config_teste.js
const CHAVE = 'eldoria-champions-v1';
const MAX_LV_HEROI = 10, MAX_LV_CONTA = 100;
const EXTRA_DIA = { coins: 0, crystals: 200 };       // ganho aceito do cliente por dia (o que ainda é calculado no aparelho: jornada inicial, cristais de duplicata)
const TETO_ADOCAO = { coins: 60000, crystals: 3000 };
const CAMINHOS = ['f', 'm', 'x'];
const OPC = [1, 2, 3, 3], NP = OPC.length;   // 4 degraus (1, 2, 3 e 3 opções) + nó final (igual a js/passiva_v87.js)
const NEED_HEROI = lv => 60 + 40 * lv;               // igual a js/niveis_v3.js
const NEED_CONTA = lv => 80 + 20 * lv;               // igual a js/perfil_v42.js

const dia = (t = Date.now()) => { const d = new Date(t - 3 * 36e5);   // dia de Brasília (UTC-3)
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const int = (v, mn, mx, pad = 0) => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(mn, Math.min(mx, v)) : pad; };

function lerConta(chaves) { try { const a = JSON.parse(chaves && chaves[CHAVE]); return a && typeof a === 'object' ? a : null; } catch { return null; } }

/* ---------- passivas: mesma regra de js/passiva_v87.js (1 ponto por nível; degrau 1 ponto, final 2) ---------- */
function passivaLimpa(entrada, lv) {
  const out = {}; let gasto = 0, pontos = int(lv, 1, MAX_LV_HEROI, 1);
  const src = entrada && typeof entrada === 'object' ? entrada : {};
  const r = { f: '', m: '', x: '' };
  for (const c of CAMINHOS) {
    const s = typeof src[c] === 'string' ? src[c] : '';
    for (let i = 0; i <= NP && i < s.length; i++) { const l = s[i]; if (i < NP ? 'abc'.slice(0, OPC[i]).includes(l) : l === 'k') r[c] += l; else break; }
  }
  const custo = () => CAMINHOS.reduce((t, c) => t + [...r[c]].reduce((u, _, i) => u + (i === NP ? 2 : 1), 0), 0);
  gasto = custo();
  while (gasto > pontos) {   // excesso: tira primeiro os finais, depois o caminho mais longo
    let m = null; for (const c of CAMINHOS) if (r[c].length && (!m || (r[c].length === NP + 1 && r[m].length !== NP + 1) || (r[c].length > r[m].length && r[m].length !== NP + 1))) m = c;
    if (!m) break; r[m] = r[m].slice(0, -1); gasto = custo();
  }
  Object.assign(out, r); return out;
}

/* ---------- registro ---------- */
function novo() { return { v: 1, pres: { streak: 0, last: 0 }, coins: 0, crystals: 0, heroLv: {}, conta: { lv: 1, xp: 0, total: 0 }, passiva: {}, dia: { d: 0, usado: 0, quartos: 0, ec: 0, eg: 0 }, hoje: { d: 0, matches: 0, wins: 0, dano: 0, boss: 0, cacadas: 0, metas: [], bau: false }, adotada: Date.now() }; }

function heroLvLimpo(src) {
  const out = {};
  if (src && typeof src === 'object') for (let h = 0; h < 10; h++) {
    const r = src[h]; if (!r || typeof r !== 'object') continue;
    const lv = int(r.lv, 1, MAX_LV_HEROI, 1);
    out[h] = { lv, xp: lv >= MAX_LV_HEROI ? 0 : Math.min(int(r.xp, 0, 1e6, 0), NEED_HEROI(lv) - 1) };
  }
  return out;
}
function adotar(c) {
  if (c.prog) return c.prog;
  const p = novo(), a = lerConta(c.chaves) || {};
  p.coins = int(a.coins, 0, TETO_ADOCAO.coins, 0); p.crystals = int(a.crystals, 0, TETO_ADOCAO.crystals, 0);
  p.heroLv = heroLvLimpo(a.heroLv);
  const k = a.conta || {}; const lv = int(k.lv, 1, MAX_LV_CONTA, 1);
  p.conta = { lv, xp: lv >= MAX_LV_CONTA ? 0 : Math.min(int(k.xp, 0, 1e7, 0), NEED_CONTA(lv) - 1), total: int(k.total, 0, 1e9, 0) };
  for (let h = 0; h < 10; h++) if (a.passiva && a.passiva[h]) p.passiva[h] = passivaLimpa(a.passiva[h], (p.heroLv[h] || { lv: 1 }).lv);
  c.prog = p; return p;
}
const lvHeroi = (p, h) => (p.heroLv[h] || { lv: 1 }).lv;
function viraDia(p, agora = Date.now()) {
  const d = dia(agora);
  if (p.dia.d !== d) p.dia = { d, usado: 0, quartos: 0, ec: 0, eg: 0, vit: {} };
  if (!p.hoje || p.hoje.d !== d) p.hoje = { d, matches: 0, wins: 0, dano: 0, boss: 0, cacadas: 0, metas: [], bau: false };
  if (!p.pres) p.pres = { streak: 0, last: 0 };
}
const diaAnterior = d => dia(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100, 12) - 864e5 + 3 * 36e5);

/* ---------- o que o servidor devolve para o cliente refletir ---------- */
function publico(p) {
  const hojeOk = p.hoje && p.hoje.d === dia();
  return { v: p.v, coins: p.coins, crystals: p.crystals, heroLv: p.heroLv, conta: p.conta, passiva: p.passiva, itensLivres: ITENS_LIVRES, extra: { ec: p.dia.ec, eg: p.dia.eg, max: EXTRA_DIA },
    primeiraVitoria: p.dia.primeiraVitoria ? p.dia.d : null,
    hoje: hojeOk ? { matches: p.hoje.matches, wins: p.hoje.wins, dano: p.hoje.dano, boss: p.hoje.boss, cacadas: p.hoje.cacadas, metas: p.hoje.metas, bau: p.hoje.bau } : { matches: 0, wins: 0, dano: 0, boss: 0, cacadas: 0, metas: [], bau: false },
    pres: { streak: p.pres ? p.pres.streak : 0, hoje: !!(p.pres && p.pres.last === dia()), ontem: !!(p.pres && p.pres.last === diaAnterior(dia())) } };
}

/* ---------- confere o pacote que o cliente mandou e reescreve o que é do servidor ---------- */
function conferir(c, chaves, pv, agora = Date.now()) {
  const p = adotar(c); viraDia(p, agora);
  const velhoCliente = pv != null && +pv !== p.v;   // o aparelho ainda não viu a última concessão: não deixa o valor antigo apagar o prêmio
  const a = lerConta(chaves); if (!a) return { chaves, prog: p, mudou: false };
  const antes = JSON.stringify(a);
  const ant = { coins: p.coins, crystals: p.crystals };
  // moedas e cristais: gastar pode; ganhar só dentro da franquia diária
  for (const [k, ex] of [['coins', 'ec'], ['crystals', 'eg']]) {
    const novoV = velhoCliente ? p[k] : int(a[k], 0, 1e9, p[k]);
    if (novoV <= p[k]) p[k] = novoV;
    else { const livre = Math.max(0, EXTRA_DIA[k] - p.dia[ex]), ganho = Math.min(novoV - p[k], livre); p[k] += ganho; p.dia[ex] += ganho; }
    a[k] = p[k];
  }
  const gastou = !velhoCliente && (p.coins < ant.coins || p.crystals < ant.crystals);
  // campeões e habilidades: só entram se algo foi pago neste envio
  const velho = lerConta(c.chaves) || {};
  const aceitaLista = (campo, sub) => {
    const get = o => sub ? (o && o[sub] && o[sub][campo]) : (o && o[campo]);
    const set = v => { if (sub) { a[sub] = a[sub] || {}; a[sub][campo] = v; } else a[campo] = v; };
    const n = get(a), o = get(velho);
    if (!Array.isArray(n)) return;
    const ja = new Set(Array.isArray(o) ? o : []);
    set(n.filter(x => ja.has(x) || gastou));
  };
  aceitaLista('owned'); aceitaLista('ownedHeroes'); aceitaLista('owned', 'cosmetics');
  // nível, XP e conta: só o servidor
  a.heroLv = JSON.parse(JSON.stringify(p.heroLv)); a.conta = { ...p.conta };
  // passivas: dentro dos pontos do servidor
  const pas = {}; if (a.passiva && typeof a.passiva === 'object') for (let h = 0; h < 10; h++) if (a.passiva[h]) pas[h] = passivaLimpa(a.passiva[h], lvHeroi(p, h));
  p.passiva = pas; a.passiva = JSON.parse(JSON.stringify(pas));
  // acessórios
  const itens = a.itens ?? velho.itens;
  if (itens && typeof itens === 'object') {
    const tem = { pilula: true };
    for (const id of ITENS) if (itens.tem?.[id]) tem[id] = true;
    const eq = {}, usados = new Set();
    for (let h = 0; h < 10; h++) {
      const id = itens.eq?.[h];
      if (!ITENS.includes(id) || (!ITENS_LIVRES && !tem[id]) || usados.has(id)) continue;
      eq[h] = id; usados.add(id);
    }
    a.itens = { ...itens, tem, eq };
  }
  const depois = JSON.stringify(a);
  const out = { ...chaves }; out[CHAVE] = depois;
  return { chaves: out, prog: p, mudou: antes !== depois };
}

/* ---------- concessão no fim da partida ---------- */
// tabela única de ganhos (modo → [vitória, empate, derrota]); o anti-farm entra como fator f (0, .5 ou 1)
const MOEDAS = { '1v1': [100, 50, 25], trio: [100, 50, 25], '2v2': [200, 100, 50], cacada: [160, 0, 40], cruzada: [160, 0, 40] };
const XP_HEROI = { '1v1': [120, 60, 30], trio: [120, 60, 30], '2v2': [120, 60, 30], coroa: [120, 60, 30], cacada: [160, 0, 40], cruzada: [160, 0, 40] };
// Caçada do Dia e Cruzada: recompensa só na PRIMEIRA VITÓRIA do dia de cada modo (derrota e vitórias repetidas não pagam; contam só nas metas)
const UMA_VEZ_POR_DIA = new Set(['cacada', 'cruzada']);
const XP_CONTA = [50, 30, 20];                          // igual a XP de js/perfil_v42.js (vitória, empate, derrota)
function moedasDoDia(p, base) {                          // 100% até 1.000 por dia, depois 25% (igual a dailyIncomeQuote do jogo)
  const normal = Math.min(Math.max(0, base), 1000 - p.dia.usado), quartos = (Math.max(0, base) - normal) + p.dia.quartos;
  p.dia.usado += normal; p.dia.quartos = quartos % 4; return normal + Math.floor(quartos / 4);
}
function subirHeroi(p, h, xp) {
  const r = p.heroLv[h] || (p.heroLv[h] = { lv: 1, xp: 0 }); let ups = 0;
  if (r.lv >= MAX_LV_HEROI) return { ups: 0, ganho: 0, lv: r.lv, maxed: true };
  r.xp += xp; while (r.lv < MAX_LV_HEROI && r.xp >= NEED_HEROI(r.lv)) { r.xp -= NEED_HEROI(r.lv); r.lv++; ups++; }
  if (r.lv >= MAX_LV_HEROI) r.xp = 0;
  return { ups, ganho: xp, lv: r.lv, maxed: r.lv >= MAX_LV_HEROI };
}
function subirConta(p, xp) {
  const k = p.conta; let ups = 0, moedas = 0; k.total += xp;
  if (k.lv < MAX_LV_CONTA) { k.xp += xp; while (k.lv < MAX_LV_CONTA && k.xp >= NEED_CONTA(k.lv)) { k.xp -= NEED_CONTA(k.lv); k.lv++; ups++; moedas += 50 + 10 * k.lv; } if (k.lv >= MAX_LV_CONTA) k.xp = 0; }
  p.coins += moedas; return { ups, ganho: xp, lv: k.lv, moedas };
}
// r: 0 = vitória, 1 = empate, 2 = derrota. f: fator do anti-farm. Retorna o que mostrar ao jogador.
function conceder(c, { modo, r, hero, time, f = 1, dano = 0 }, agora = Date.now()) {
  const p = adotar(c); viraDia(p, agora);
  const xpHeroi = Object.hasOwn(XP_HEROI, modo) ? XP_HEROI[modo] : null;
  if (!xpHeroi || !Number.isInteger(r) || r < 0 || r > 2) return { ganhou: false, f };
  if (!(f > 0)) return { ganhou: false, f, motivo: 'antifarm', prog: publico(p) };
  // Contadores das metas do dia registram o resultado observado, mesmo após a cota de PvE.
  p.hoje.matches++; if (r === 0) p.hoje.wins++; p.hoje.dano += Math.max(0, Math.min(20000, Math.round(+dano) || 0));
  if (modo === 'cacada') { p.hoje.cacadas++; if (r === 0) p.hoje.boss++; }
  if (UMA_VEZ_POR_DIA.has(modo)) {
    if (!p.dia.vit) p.dia.vit = {};
    if (r !== 0) return { ganhou: false, f, motivo: 'derrota', prog: publico(p) };
    if (p.dia.vit[modo]) return { ganhou: false, f, motivo: 'limite', prog: publico(p) };
    p.dia.vit[modo] = true;
  }
  const primeira = r === 0 && f === 1 && !p.dia.primeiraVitoria;
  if (primeira) p.dia.primeiraVitoria = true;
  const mo = moedasDoDia(p, Math.round((MOEDAS[modo]?.[r] ?? 0) * f)); p.coins += mo;
  const idValido = id => Number.isInteger(id) && id >= 0 && id < 10;
  const ids = modo === 'trio'
    ? (Array.isArray(time) && time.length === 3 && new Set(time).size === 3 && time.every(idValido) ? time : [])
    : (idValido(hero) ? [hero] : []);
  const totalXp = Math.round(xpHeroi[r] * f);
  const herois = ids.map((id, i) => {
    const parte = Math.floor(totalXp / ids.length) + Number(i < totalXp % ids.length);
    return { id, ...subirHeroi(p, id, parte) };
  });
  const k = subirConta(p, Math.round(XP_CONTA[r] * f * (primeira ? 2 : 1)));
  p.v++;
  return { ganhou: true, f, primeira, moedas: mo + k.moedas, heroi: herois[0] ?? null, ...(modo === 'trio' ? { herois } : {}), conta: k, prog: publico(p) };
}


/* ---------- resgates (presente diário, metas e baú) ---------- */
const PRESENTE = [{ c: 50 }, { c: 60 }, { c: 70, g: 5 }, { c: 80 }, { c: 100 }, { c: 120, g: 5 }, { c: 150, g: 25 }];   // igual a GIFT de js/retencao.js
const METAS = { wins: { t: 2, k: 'wins', c: 50 }, matches: { t: 4, k: 'matches', c: 40 }, boss: { t: 1, k: 'boss', g: 8 }, hunt: { t: 1, k: 'cacadas', c: 45 }, damage: { t: 2500, k: 'dano', c: 45 } };
const BAU = { g: 20 };
function acao(c, nome, id, agora = Date.now()) {
  const p = adotar(c); viraDia(p, agora); const hoje = dia(agora);
  if (nome === 'presente') {
    if (p.pres.last === hoje) return { ok: false, erro: 'ja' };
    const seq = p.pres.last === diaAnterior(hoje) ? p.pres.streak + 1 : 1, r = PRESENTE[(seq - 1) % 7];
    p.pres = { streak: seq, last: hoje }; p.coins += r.c || 0; p.crystals += r.g || 0; p.v++;
    return { ok: true, premio: r, prog: publico(p) };
  }
  if (nome === 'meta') {
    const m = METAS[id]; if (!m) return { ok: false, erro: 'meta' };
    if (p.hoje.metas.includes(id)) return { ok: false, erro: 'ja' };
    if ((p.hoje[m.k] || 0) < m.t) return { ok: false, erro: 'falta', atual: p.hoje[m.k] || 0 };
    p.hoje.metas.push(id); p.coins += m.c || 0; p.crystals += m.g || 0; p.v++;
    return { ok: true, premio: { c: m.c || 0, g: m.g || 0 }, prog: publico(p) };
  }
  if (nome === 'bau') {
    if (p.hoje.bau) return { ok: false, erro: 'ja' };
    if (p.hoje.metas.length < 3) return { ok: false, erro: 'falta' };
    p.hoje.bau = true; p.crystals += BAU.g; p.v++;
    return { ok: true, premio: { c: 0, g: BAU.g }, prog: publico(p) };
  }
  return { ok: false, erro: 'acao' };
}

// nível e passivas de um campeão da conta, para a luta online (o servidor é quem sabe)
function statsDe(c, hero) {
  const p = adotar(c);
  if (!Number.isInteger(hero) || hero < 0 || hero > 9) return null;
  return { hero, lv: lvHeroi(p, hero), pas: p.passiva[hero] || null };
}
module.exports = { statsDe, acao, adotar, conferir, conceder, publico, passivaLimpa, EXTRA_DIA, NEED_HEROI, NEED_CONTA };
