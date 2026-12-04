// Verifica a concessão no servidor e o protocolo de resultado dos modos com regras especiais.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: sleep } = require('node:timers/promises');
const progressao = require('../servidor/progressao.cjs');
const WebSocket = require('../servidor/node_modules/ws');

const servidor = path.join(__dirname, '../servidor');
const dia = Date.UTC(2026, 5, 10, 12);
const K = 'eldoria-champions-v1';
const premiosDosHerois = m => m.herois ?? (m.heroi ? [m.heroi] : []);
const timeDoHeroi = hero => [hero, (hero + 1) % 10, (hero + 2) % 10];

function conferirTabela() {
  for (const modo of ['1v1', '2v2', 'trio', 'coroa']) {
    const c = { chaves: {} };
    const conceder = (r, f = 1, agora = dia) => progressao.conceder(c, { modo, r, f, hero: 3, time: timeDoHeroi(3) }, agora);
    const bloqueio = conceder(0, 0);
    assert.equal(bloqueio.ganhou, false);
    assert.equal(bloqueio.prog.conta.total, 0);
    const pelaMetade = conceder(0, .5);
    assert.equal(pelaMetade.conta.ganho, 25);
    if (modo === 'trio') assert.deepEqual(pelaMetade.herois.map(h => h.ganho), [20, 20, 20]);
    const primeira = conceder(0);
    assert.equal(primeira.primeira, true);
    assert.equal(primeira.conta.ganho, 100);
    assert.equal(premiosDosHerois(primeira).reduce((s, h) => s + h.ganho, 0), 120);
    for (const [resultado, conta, heroi] of [[0, 50, 120], [1, 30, 60], [2, 20, 30]]) {
      const ganho = conceder(resultado);
      assert.equal(ganho.conta.ganho, conta);
      const esperado = modo === 'trio' ? Array(3).fill(heroi / 3) : [heroi];
      assert.deepEqual(premiosDosHerois(ganho).map(h => h.ganho), esperado);
    }
    assert.equal(conceder(0, 1, dia + 864e5).conta.ganho, 100);
    console.log(modo + ' — vitória, empate, derrota, bônus diário e anti-farm');
  }
  const c = { chaves: {} };
  for (const [modo, xp] of [['cacada', 100], ['cruzada', 50]]) {
    const conceder = r => progressao.conceder(c, { modo, r, hero: 3 }, dia);
    assert.equal(conceder(2).motivo, 'derrota');
    const premio = conceder(0);
    assert.equal(premio.conta.ganho, xp);
    assert.equal(premio.heroi.ganho, 160);
    assert.equal(conceder(0).motivo, 'limite');
    console.log(modo + ' — somente a primeira vitória do modo tem XP');
  }
  for (const modo of ['1v1', '2v2', 'trio', 'coroa', 'cacada', 'cruzada']) {
    for (let hero = 0; hero < 10; hero++) {
      const c = { chaves: {} };
      const ganho = modo === 'trio' ? 40 : ['cacada', 'cruzada'].includes(modo) ? 160 : 120;
      const time = timeDoHeroi(hero);
      const selecionados = modo === 'trio' ? time : [hero];
      const premio = progressao.conceder(c, { modo, r: 0, hero, time }, dia);
      assert.deepEqual(premiosDosHerois(premio).map(h => [h.id, h.ganho]), selecionados.map(id => [id, ganho]));
      const nivel = ganho >= 100 ? { lv: 2, xp: ganho - 100 } : { lv: 1, xp: ganho };
      assert.deepEqual(premio.prog.heroLv, Object.fromEntries(selecionados.map(id => [id, nivel])));
      c.prog.heroLv[hero] = { lv: 9, xp: progressao.NEED_HEROI(9) - 1 };
      const subiu = progressao.conceder(c, { modo, r: 0, hero, time }, dia + 864e5);
      assert.equal(subiu.heroi.ups, 1);
      assert.equal(subiu.heroi.maxed, true);
      const maximo = progressao.conceder(c, { modo, r: 0, hero, time }, dia + 2 * 864e5);
      assert.equal(maximo.heroi.ganho, 0);
      if (modo === 'trio') assert.deepEqual(maximo.herois.map(h => h.ganho), [0, 40, 40]);
      assert.deepEqual(maximo.prog.heroLv[hero], { lv: 10, xp: 0 });
    }
  }
  console.log('Dez campeões × seis modos — XP individual, subida de nível e teto de nível 10');
  for (const modo of ['dojo', 'guardian', 'torneio', 'zona']) {
    assert.equal(progressao.conceder(c, { modo, r: 0, hero: 3 }, dia).ganhou, false);
  }
}

async function esperar(teste, descricao) {
  for (let i = 0; i < 400; i++) {
    const r = await teste();
    if (r) return r;
    await sleep(100);
  }
  throw new Error('Tempo esgotado: ' + descricao);
}

async function verificarRede() {
  const port = 8820, base = 'http://localhost:' + port;
  const dados = await fs.mkdtemp(path.join(os.tmpdir(), 'eldoria-xp-'));
  const sv = spawn(process.execPath, ['servidor.cjs'], {
    cwd: servidor, env: { ...process.env, PORT: String(port), DADOS: dados, TESTE: '1', AQUECIDAS: '0', CRUZADA_PIN: '3108' }, stdio: process.env.DBG ? 'inherit' : 'ignore'
  });
  const sockets = new Set();
  const post = async (rota, corpo) => {
    const r = await fetch(base + '/conta/' + rota, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo)
    });
    assert.equal(r.status, 200);
    return r.json();
  };

  async function jogar(modo, contas, opc = {}) {
    const jogadores = await Promise.all(contas.map(async ({ codigo, hero }, i) => {
      const ws = new WebSocket('ws://localhost:' + port);
      sockets.add(ws);
      const j = { ws, codigo, hero, mensagens: {}, send: m => ws.send(JSON.stringify(m)) };
      ws.on('message', msg => { const m = JSON.parse(msg); j.mensagens[m.t] = m; });
      await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
      j.send({ t: 'hello', v: 3, sala: !!opc.teams, conta: codigo, p: { name: 'Jogador ' + i, hero } });
      j.send({ t: 'fila', modo, solo: !!opc.solo, pin: '3108' });
      if (opc.teams) {
        await esperar(() => j.mensagens.sala, modo + ' lobby');
        j.send({ t: 'pick', team: opc.teams[j.mensagens.sala.slot] });
        j.send({ t: 'ready', v: 1 });
      }
      return j;
    }));
    await esperar(() => jogadores.every(j => j.mensagens.snap?.st === 'fight'), modo + ' luta');
    return jogadores;
  }

  async function finalizar(modo, jogadores, ganhador, xp) {
    await esperar(() => jogadores.every(j => j.mensagens.premio && j.mensagens.over), modo + ' resultado e XP');
    const resultados = [];
    for (const j of jogadores) {
      const premio = j.mensagens.premio;
      const slot = j.mensagens.match.slot;
      const vencer = typeof ganhador === 'boolean' ? ganhador : ganhador.includes(slot);
      assert.equal(premio.r, vencer ? 0 : 2, modo + ' resultado da vaga ' + slot);
      const [contaXp, heroiXp] = typeof xp === 'function' ? xp(j, vencer) : xp;
      assert.equal(premio.conta?.ganho ?? 0, contaXp);
      assert.equal(premiosDosHerois(premio).reduce((s, h) => s + h.ganho, 0), heroiXp);
      if (j.heroiEsperado != null) assert.equal(premio.heroi?.id, j.heroiEsperado);
      if (j.timeEsperado) {
        assert.deepEqual(premio.herois.map(h => [h.id, h.ganho]), j.timeEsperado.map(id => [id, heroiXp / 3]));
        for (const id of j.timeEsperado) assert.deepEqual(premio.prog.heroLv[id], { lv: 1, xp: heroiXp / 3 });
      }
      const remoto = await post('entrar', { codigo: j.codigo });
      assert.deepEqual(remoto.prog.conta, premio.prog.conta);
      assert.deepEqual(remoto.prog.heroLv, premio.prog.heroLv);
      resultados.push({ resultado: j.mensagens.over, premio });
      j.ws.close();
    }
    return resultados;
  }

  try {
    await esperar(() => fetch(base + '/saude').then(r => r.ok).catch(() => false), 'servidor HTTP');
    const contas = [];
    for (let hero = 0; hero < 4; hero++) {
      const c = await post('criar', { chaves: { [K]: JSON.stringify({ profile: { name: 'Teste ' + hero }, coins: 0 }) } });
      contas.push({ codigo: c.codigo, hero });
    }
    const coroa = await jogar('coroa', contas);
    const { x, y } = coroa[0].mensagens.snap.cw;
    const vencedor = coroa.find(j => j.codigo === contas[2].codigo).mensagens.match.slot;
    coroa[0].send({ t: 'teste', tp: [vencedor, x, y] });
    await esperar(() => coroa[0].mensagens.snap.cw.h === vencedor, 'coroa com o vencedor');
    coroa[0].send({ t: 'teste', time: .1 });
    const fimCoroa = await finalizar('coroa', coroa, [vencedor], (_, vence) => vence ? [100, 120] : [20, 30]);
    assert.equal(fimCoroa[0].resultado.rk[0], vencedor);
    assert.equal(fimCoroa[0].resultado.w, -1, 'protocolo da tela da Coroa preservado');
    console.log('Coroa — quatro prêmios, primeiro lugar correto e XP salvo ao reentrar');

    const cacadaContas = contas.slice(0, 2);
    const perdeu = await jogar('cacada', cacadaContas);
    perdeu[0].send({ t: 'teste', time: 0 });
    const derrota = await finalizar('cacada', perdeu, false, [0, 0]);
    assert.ok(derrota.every(m => m.premio.motivo === 'derrota' && m.resultado.w === 1));
    const ganhou = await jogar('cacada', cacadaContas);
    ganhou[0].send({ t: 'teste', hp1: 0 });
    const vitoria = await finalizar('cacada', ganhou, true, [100, 160]);
    assert.ok(vitoria.every(m => m.premio.primeira && m.resultado.w === 0));
    const repetiu = await jogar('cacada', cacadaContas);
    repetiu[0].send({ t: 'teste', hp1: 0 });
    const repetida = await finalizar('cacada', repetiu, true, [0, 0]);
    assert.ok(repetida.every(m => m.premio.motivo === 'limite' && m.resultado.w === 0));
    console.log('Caçada — derrota não consome prêmio, vitória paga e repetição respeita limite diário');

    const cruzada = await jogar('cruzada', contas.slice(0, 1), { solo: true });
    cruzada[0].send({ t: 'teste', time: 0 });
    const fimCruzada = await finalizar('cruzada', cruzada, false, [0, 0]);
    assert.equal(fimCruzada[0].resultado.w, 0);
    console.log('Cruzada solo conectada — derrota reconhecida sem XP');

    const equipes = await jogar('2v2', contas);
    await esperar(() => {
      if (equipes[0].mensagens.premio) return true;
      if (equipes[0].mensagens.snap.st === 'fight') equipes[0].send({ t: 'teste', hps: [null, null, 0, 0] });
      return false;
    }, 'vitória em Equipes 2×2');
    await finalizar('2v2', equipes, [0, 1], (j, vence) => vence ? [j.hero === 3 ? 100 : 50, 120] : [20, 30]);
    console.log('Equipes — XP das duas vagas do time vencedor e dos dois rivais');

    const times = [[6, 7, 8], [9, 3, 5]];
    const trio = await jogar('trio', cacadaContas, { teams: times });
    for (const j of trio) j.timeEsperado = times[j.mensagens.match.slot];
    await esperar(() => {
      if (trio[0].mensagens.premio) return true;
      if (trio[0].mensagens.snap.st === 'fight') trio[0].send({ t: 'teste', hp1: 0 });
      return false;
    }, 'vitória no Trio');
    await finalizar('trio', trio, [0], (_, vence) => vence ? [50, 120] : [20, 30]);
    console.log('Trio — XP dividido entre os três campeões e salvo para cada um');

    const contasDuelo = contas.slice(2, 4);
    for (let h = 0; h < 10; h += 2) {
      const dupla = [];
      for (const hero of [h, h + 1]) {
        // Reutiliza duas contas no último duelo para respeitar o limite de 12 cadastros.
        const c = h === 8 ? contasDuelo[hero - h]
          : await post('criar', { chaves: { [K]: JSON.stringify({ profile: { name: 'XP ' + hero }, ownedHeroes: [hero] }) } });
        const anterior = await post('entrar', { codigo: c.codigo });
        assert.equal(anterior.prog.heroLv[hero], undefined);
        dupla.push({ codigo: c.codigo, hero, anterior: anterior.prog });
      }
      const anteriores = new Map(dupla.map(j => [j.hero, j.anterior]));
      const duelo = await jogar('1v1', dupla);
      for (const j of duelo) j.heroiEsperado = j.hero;
      await esperar(() => {
        if (duelo[0].mensagens.premio) return true;
        if (duelo[0].mensagens.snap.st === 'fight') duelo[0].send({ t: 'teste', hp0: 1000, hp1: 500, time: 0 });
        return false;
      }, 'fim do duelo dos campeões ' + h + '/' + (h + 1));
      const resultados = await finalizar('1v1', duelo, [0], (j, vence) => vence
        ? [anteriores.get(j.hero).primeiraVitoria ? 50 : 100, 120]
        : [20, 30]);
      for (const { premio } of resultados) {
        const { id, ganho } = premio.heroi;
        const esperado = ganho === 120 ? { lv: 2, xp: 20 } : { lv: 1, xp: 30 };
        assert.deepEqual(premio.prog.heroLv, { ...anteriores.get(id).heroLv, [id]: esperado });
        console.log('Campeão ' + id + ' — +' + ganho + ' XP no duelo, salvo no campeão correto');
      }
    }
  } finally {
    for (const ws of sockets) ws.terminate();
    const terminou = new Promise(resolve => sv.once('close', resolve));
    sv.kill();
    await terminou;
    await fs.rm(dados, { recursive: true, force: true });
  }
}

(async () => {
  conferirTabela();
  await verificarRede();
})().catch(erro => { console.error(erro); process.exitCode = 1; });
