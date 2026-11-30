'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KEY = 'eldoria-champions-v1';
const REG = 'eldoria.conta';
const build = f => ({ f, m: '', x: '' });
const initial = { heroLv: { 0: { lv: 6 }, 1: { lv: 6 } }, passiva: { 0: build('a') } };
const prog = (passiva, v = 1) => ({ heroLv: initial.heroLv, passiva, v });
const snapshot = account => JSON.stringify([JSON.stringify(account), null, null, null, null, null]);

function browser() {
  const account = structuredClone(initial);
  const data = new Map([[KEY, JSON.stringify(account)], [REG, JSON.stringify({
    codigo: 'TEST', versao: 1, pv: 1, enviado: snapshot(account)
  })]]);
  const pending = [];
  const timers = [];
  let reloaded = false;
  const context = vm.createContext({
    account, URLSearchParams, ELDORIA_SERVIDOR: 'ws://mock',
    location: { search: '', reload: () => { reloaded = true; } },
    document: { readyState: 'complete', addEventListener() {} },
    addEventListener() {}, setInterval() {}, setTimeout: fn => timers.push(fn),
    localStorage: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) },
    saveAccount: () => data.set(KEY, JSON.stringify(account)),
    fetch: (url, opts) => new Promise(resolve => pending.push({
      url, body: JSON.parse(opts.body), reply: (status, json) => resolve({ status, json: async () => json })
    }))
  });
  context.window = context;
  for (const file of ['conta_servidor.js', 'progressao_srv.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), context);
  }
  return {
    context, pending, start: timers[0],
    edit(f) { account.passiva[0] = build(f); context.saveAccount(); },
    saved: () => JSON.parse(data.get(KEY)),
    reloaded: () => reloaded
  };
}

(async () => {
  const b = browser();
  b.edit('aa');
  const started = b.start();
  b.pending.shift().reply(200, { versao: 1, chaves: { [KEY]: JSON.stringify(initial) }, prog: prog(initial.passiva) });
  await new Promise(setImmediate);
  const firstSave = b.pending.shift();
  assert.equal(JSON.parse(firstSave.body.chaves[KEY]).passiva[0].f, 'aa');

  b.edit('aaa');
  b.context.ProgSrv.premio({ prog: prog(initial.passiva, 2) });
  assert.equal(b.saved().passiva[0].f, 'aaa');
  firstSave.reply(200, { versao: 2, prog: prog({ 0: build('aa') }, 2) });
  await started;
  assert.equal(b.saved().passiva[0].f, 'aaa');

  const second = b.context.ContaSrv.sincronizar();
  const secondSave = b.pending.shift();
  assert.equal(JSON.parse(secondSave.body.chaves[KEY]).passiva[0].f, 'aaa');
  secondSave.reply(200, { versao: 3, prog: prog({ 0: build('aaa') }, 2) });
  assert.equal(await second, 'salvo');
  b.context.ProgSrv.premio({ prog: prog(initial.passiva, 2) });
  assert.equal(b.saved().passiva[0].f, 'aaa');
  assert.equal(await b.context.ContaSrv.sincronizar(), 'igual');

  b.edit('');
  const conflict = b.context.ContaSrv.sincronizar();
  const remote = { ...initial, passiva: { 0: build('aaa'), 1: build('aa') } };
  b.pending.shift().reply(409, { versao: 4, chaves: { [KEY]: JSON.stringify(remote) }, prog: prog(remote.passiva, 2) });
  assert.equal(await conflict, 'trocado');
  assert.equal(b.reloaded(), true);
  assert.deepEqual(b.saved().passiva, { 0: build(''), 1: build('aa') });

  const c = browser();
  c.edit('aa');
  const save = c.context.ContaSrv.sincronizar();
  c.pending.shift().reply(200, { versao: 2, prog: prog(initial.passiva) });
  assert.equal(await save, 'salvo');
  assert.equal(c.saved().passiva[0].f, 'a');
  assert.equal(await c.context.ContaSrv.sincronizar(), 'igual');
  console.log('OK: abertura, prêmio, edição durante o envio, conflito e validação do servidor');
})().catch(error => { console.error(error); process.exitCode = 1; });
