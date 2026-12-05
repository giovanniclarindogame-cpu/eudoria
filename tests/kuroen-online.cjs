// Caçada online contra o Kuroen: dois jogadores pelo servidor, juntos contra o chefe do motor genérico.
// Sem senha o servidor recusa; com a senha os dois entram na MESMA fila do Kuroen e veem o chefe, os golpes e a vida iguais.
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8798,SRV='ws://localhost:'+PORT;
(async()=>{
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'1'},stdio:process.env.DBG?'inherit':'ignore'});
 const saude=()=>fetch('http://localhost:'+PORT+'/saude').then(r=>r.json());
 for(let i=0;i<40;i++){try{await saude();break}catch{await sleep(250)}}
 const br=await chromium.launch();const errs=[];
 async function player(name,hero,pin){const pg=await (await br.newContext({viewport:{width:915,height:412}})).newPage();pg.on('pageerror',e=>errs.push(name+': '+e.message));
  await pg.addInitScript(p=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'));if(p)try{localStorage.setItem('eldoria.cruzada2.pin',p)}catch{}},pin);
  await pg.goto('http://localhost:8000/index.html?allheroes=1&cacada=1&servidor='+encodeURIComponent(SRV));await pg.waitForTimeout(900);
  await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('#profileName',name);await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(2000);await pg.evaluate(()=>document.querySelector('#ljModal')?.remove());
  await pg.evaluate(h=>equipChampion(h,false),hero);return pg}
 // 1) senha errada: o servidor recusa
 const X=await player('Xis',2,'0000');
 await X.evaluate(()=>{window.__huntBossOverride='kuroen';OnlineV45.procurar('cacada')});await sleep(1500);
 ok(await X.evaluate(()=>OnlineV45.state.fase!=='sala'&&OnlineV45.state.fase!=='fila'||/teste/i.test(document.querySelector('#onlineV45')?.textContent||'')),'senha errada: não entra na fila do Kuroen');
 // 2) senha certa
 const A=await player('Ana',2,'3108'),B=await player('Beto',5,'3108');const P=[A,B];
 for(const pg of P){await pg.evaluate(()=>{window.__huntBossOverride='kuroen';OnlineV45.procurar('cacada')});await sleep(300)}
 for(const pg of P)await pg.waitForFunction(()=>OnlineV45.state.fase==='sala'&&!(document.querySelector('#onlineV45')?.hidden??true),null,{timeout:40000});
 ok(await A.evaluate(()=>/Kuroen/.test(document.querySelector('.c81-banner').textContent)),'a sala mostra o Kuroen');
 for(const pg of P){await pg.click('[data-v45="ready"]');await sleep(150)}
 for(const pg of P)await pg.waitForFunction(()=>window.OnlineV46?.match.on&&state==='fight'&&modeRun&&modeRun.gb,null,{timeout:40000}).catch(async e=>{console.log(await pg.evaluate(()=>JSON.stringify({on:OnlineV46.match.on,st:state,mr:!!modeRun,gb:!!(modeRun&&modeRun.gb),hunt:!!(modeRun&&modeRun.hunt),ov:window.__huntBossOverride,mode:arenaModeId,fase:OnlineV45.state.fase})));throw e});
 await sleep(1500);
 const est=await Promise.all(P.map(pg=>pg.evaluate(()=>({id:modeRun.gb.def.id,guest:!!modeRun.gb.guest,max:b.max,boss:window.__huntBossOverride}))));
 ok(est.every(e=>e.id==='kuroen'&&e.guest&&e.max===4200&&e.boss==='kuroen'),'os dois veem o Kuroen (vida 4200) rodando no servidor '+JSON.stringify(est));
 const nat=await Promise.all(P.map(pg=>pg.evaluate(async()=>{const R=modeRun.gb,acts=new Set(),x0=b.x,y0=b.y;let mov=0;const t0=performance.now();while(performance.now()-t0<14000){if(R.act)acts.add(R.act.id);mov=Math.max(mov,Math.hypot(b.x-x0,b.y-y0));await new Promise(r=>setTimeout(r,60))}return{acts:acts.size,mov:Math.round(mov)}})));
 ok(nat.every(n=>n.acts>=2&&n.mov>100),`o chefe se move e ataca sozinho nas duas telas (${nat.map(n=>n.acts+' golpes, '+n.mov+' px')})`);
 const pos=await Promise.all(P.map(pg=>pg.evaluate(()=>[Math.round(b.x),Math.round(b.y)])));
 ok(Math.hypot(pos[0][0]-pos[1][0],pos[0][1]-pos[1][1])<40,'o chefe está no mesmo lugar nas duas telas '+JSON.stringify(pos));
 await A.evaluate(()=>OnlineV45.send({t:'teste',hp1:2000}));await sleep(2600);
 const hp=await Promise.all(P.map(pg=>pg.evaluate(()=>({hp:Math.round(b.hp),form:KuroenArte.st.form}))));
 ok(hp.every(h=>Math.abs(h.hp-2000)<150)&&hp.every(h=>h.form>=2),'vida igual e transformação nas duas telas '+JSON.stringify(hp));
 await A.evaluate(()=>OnlineV45.send({t:'teste',hp1:0}));await sleep(500);
 const fim=await Promise.all(P.map(pg=>pg.waitForFunction(()=>getComputedStyle(document.querySelector('#outcome')).display!=='none',null,{timeout:20000}).then(()=>true).catch(()=>false)));
 ok(fim.every(Boolean),'os dois veem a tela de resultado');
 ok(errs.length===0,'nenhum erro de JavaScript '+errs.slice(0,3).join(' | '));
 await br.close();sv.kill()})();
