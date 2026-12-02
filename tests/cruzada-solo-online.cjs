'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const port = 8807;
const wsUrl = 'ws://127.0.0.1:' + port;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cruzada-solo-'));
  const server = spawn(process.execPath, ['servidor.cjs'], {
    cwd: path.join(__dirname, '..', 'servidor'),
    env: { ...process.env, PORT: String(port), DADOS: dir, TESTE: '1', AQUECIDAS: '1' },
    stdio: 'ignore'
  });
  let browser;
  try {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch('http://127.0.0.1:' + port + '/saude')).ok) break; } catch {}
      await delay(200);
    }
    browser = await chromium.launch();
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&servidor=' + wsUrl);
    await page.getByText('ENTRAR', { exact: true }).click();
    await page.fill('#profileName', 'Cruzada solo');
    await page.getByText('Continuar', { exact: true }).click();

    async function entrar() {
      await page.evaluate(() => {
        localStorage.setItem('eldoria.cruzada.pin', '3108');
        OnlineV45.procurar('cruzada', { solo: true });
      });
      await page.locator('.c81-chips').waitFor({ timeout: 35000 });
      await page.evaluate(() => OnlineV45.send({ t: 'ready', v: 1 }));
    }

    await entrar();
    await page.waitForFunction(() => state === 'fight' && !!OnlineV45.partidaAberta(), null, { timeout: 20000 });
    assert.equal(await page.evaluate(() => actors.filter(a => a.team === 0).length), 1);
    console.log('ok - solo online começa e só então oferece reconexão');

    await page.reload();
    await page.waitForFunction(() => !!window.ContaSrv && !!window.OnlineV45);
    await page.getByText('ENTRAR', { exact: true }).click();
    assert.equal(await page.evaluate(() => {
      // Uma sincronização pendente da conta não deve segurar a reconexão.
      const garantir = ContaSrv.garantir;
      ContaSrv.garantir = () => new Promise(() => {});
      window.restaurarGarantir = () => { ContaSrv.garantir = garantir; };
      return OnlineV45.reconectar();
    }), true);
    await page.waitForFunction(() => state === 'fight' && !!modeRun?.stage?.guest, null, { timeout: 20000 });
    console.log('ok - reconecta e volta a controlar a partida solo');

    await page.evaluate(() => { window.restaurarGarantir(); OnlineV45.cancelar(); OnlineV46.backToLobby(true); });
    await page.routeWebSocket(url => url.href === wsUrl + '/', client => {
      const remote = client.connectToServer();
      remote.onMessage(message => {
        if (JSON.parse(message).t === 'snap') return;
        client.send(message);
      });
      client.onMessage(message => remote.send(message));
    });
    await entrar();
    await page.getByText('Aguardando o servidor…', { exact: true }).waitFor({ timeout: 30000 });
    assert.equal(await page.evaluate(() => OnlineV45.partidaAberta()), null);
    const sair = page.getByRole('button', { name: 'Sair da partida', exact: true });
    await sair.click();
    await page.waitForFunction(() => !Carregamento.on && !OnlineV46.match.on && !OnlineV45.podeReconectar());
    assert.deepEqual(errors, []);
    console.log('ok - sem estado do servidor, pode sair e não fica preso em reconexão');
    await page.reload();
    await page.waitForFunction(() => !!window.ContaSrv && !!window.OnlineV45);
    await page.getByText('ENTRAR', { exact: true }).click();
    assert.equal(await page.evaluate(() => OnlineV45.podeReconectar()), false);
    await page.evaluate(() => {
      const agendar = window.setTimeout.bind(window);
      window.setTimeout = (fn, ms, ...args) =>
        agendar(fn, ms === 25000 && Carregamento.esperando ? 500 : ms, ...args);
    });
    await entrar();
    await page.waitForFunction(() => Carregamento.esperando);
    await page.waitForFunction(() => !Carregamento.on && !OnlineV46.match.on && !OnlineV45.podeReconectar());
    console.log('ok - o prazo de espera também fecha a arena e volta ao menu');
    console.log('ok - reabrir o jogo depois de sair não oferece reconexão fantasma');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
