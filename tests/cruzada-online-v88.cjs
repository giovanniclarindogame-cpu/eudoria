// Cruzada online (cliente + servidor): dois navegadores entram na fila com a senha, a fase roda no servidor e os navegadores espelham.
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const { atravessar }=require('./cruzada-rota.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'co-'));const PORT=8801;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,CRUZADA_PIN:'3108',PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS,ESPERA_COOP:'15000'},stdio:'ignore'});
 for(let i=0;i<40;i++){try{await fetch('http://localhost:'+PORT+'/saude');break}catch{await sleep(250)}}
 const b=await chromium.launch();const errs=[];
 const abre=async nome=>{
  const p=await (await b.newContext({viewport:{width:nome==='Beto'?1000:915,height:412},hasTouch:true,isMobile:true})).newPage();
  p.on('pageerror',e=>errs.push(nome+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text()))errs.push(nome+' c: '+m.text().slice(0,160))});
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
  await p.goto('http://localhost:8000/index.html?semsala=1&servidor=ws://localhost:'+PORT);await p.waitForTimeout(900);
  await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName',nome);await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(2000);
  await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
  return p;
 };
 try{
  const A=await abre('Ana'),B=await abre('Beto');
  /* ---------- cartão com senha ---------- */
  ok(await A.evaluate(()=>CruzadaPin.liberada()),'a Cruzada está liberada para todos (sem senha)');
  await A.evaluate(()=>{showScreen('home')});await A.waitForTimeout(400);
  const r=await A.evaluate(async()=>{const r=await ContaSrv.post('/conta/cruzada_pin',{pin:'1234'});return r.ok});
  ok(r===false,'senha errada: o servidor recusa');
  /* ---------- entra com a senha ---------- */
  for(const p of [A,B])await p.evaluate(()=>{localStorage.setItem('eldoria.cruzada.pin','3108')});
  ok(await A.evaluate(()=>CruzadaPin.liberada()),'com a senha guardada, a Cruzada fica liberada');
  for(const page of [A,B]){
  await page.evaluate(()=>CruzadaOnline.abrirMarcha());
  const tela=page.getByRole('dialog',{name:'A Marcha Cristalina'});
  await tela.getByText('Procurar dupla',{exact:true}).tap();
  await tela.getByRole('button',{name:'Buscar parceiro'}).tap();
 }
  // sala de escolha → pronto
  for(const page of [A,B])await page.locator('.c81-chips').waitFor({timeout:12000});
  ok(await A.evaluate(()=>document.querySelector('.v45-tag')?.textContent==='DUPLA'&&/5 salas.*6:00/.test(document.querySelector('.c81-chips')?.textContent||'')),
     'a seleção mostra dupla e o tempo da Cruzada');
  for(const page of [A,B])await page.getByRole('button',{name:'PRONTO',exact:true}).tap();
  let on=false;for(let i=0;i<60&&!on;i++){await A.waitForTimeout(500);on=await A.evaluate(()=>typeof modeRun!=='undefined'&&!!(modeRun&&modeRun.stage&&modeRun.stage.guest))}
  ok(on,'a Cruzada começa nos dois navegadores como convidados (o servidor roda a fase)');
  await A.waitForTimeout(3500);
  const st0=await A.evaluate(()=>({estado:state,cam:Math.round(modeRun.stage.camX),jog:actors.filter(a=>a.team===0).length}));
  ok(st0.jog===2,'a fase tem os dois jogadores');
  ok(await A.evaluate(()=>document.querySelector('.fighterhud.enemy').classList.contains('arc-sem-alvo')),
     'o placar esconde o inimigo quando a fase está vazia');
  ok(await A.evaluate(()=>{const y=p.y;move(p,0,-300);const limitado=p.y===ArcadeAPI.BAND_TOP;p.y=y;return limitado}),
     'o movimento previsto no navegador respeita o limite superior do piso');
  // pula para a primeira onda pelo comando de teste do servidor
  await A.waitForFunction(()=>state==='fight');
  await A.evaluate(()=>{OnlineV45.send({t:'teste',cz:{cam:900,nt:0,x:780}})});
  for(const page of [A,B]){
   await page.waitForFunction(()=>{
    const S=modeRun.stage,a=S.mobs.find(a=>a.mob.netEntrada?.[1]<.12);
    if(!a)return false;
    const translate=ctx.translate;
    const posicoes=[];
    ctx.translate=function(x,y){posicoes.push(x);return translate.call(this,x,y)};
    try{drawGuardian(a)}finally{ctx.translate=translate}
    const x=posicoes[0];
    return a.mob.netPose.name==='walk'&&x===a.x&&posicoes.at(-1)===x;
   });
  }
  ok(true,'as duas telas desenham o monstro e sua barra na posição do servidor ao cruzar a borda');
  ok(await A.evaluate(()=>document.getElementById('modeObjective').hidden&&
    document.querySelector('.fighterhud.enemy').classList.contains('arc-sem-alvo')),
    'na onda, as dicas e a barra superior dos inimigos comuns ficam ocultas');
  const w=await A.evaluate(()=>({fase:modeRun.stage.phase,mobs:modeRun.stage.mobs.length,pose:modeRun.stage.mobs[0]&&modeRun.stage.mobs[0].mob.netPose&&modeRun.stage.mobs[0].mob.netPose.name,cam:Math.round(modeRun.stage.camX)}));
  ok(w.mobs>0&&!!w.pose,'os monstros do servidor aparecem no navegador com a pose do servidor ('+w.mobs+' monstros, pose '+w.pose+')');
  const w2=await B.evaluate(()=>({mobs:modeRun.stage.mobs.length}));
  ok(w2.mobs>0,'o outro jogador também vê os monstros');
  ok(w.cam>=800,'a câmera segue o servidor (cam '+w.cam+')');
  ok(await A.evaluate(()=>modeRun.stage.mobs.every(a=>a.max>=350)),
     'os soldados em dupla têm vida suficiente para resistir à abertura');
  await A.waitForFunction(()=>{
   const a=modeRun.stage.mobs.find(a=>!a.mob.netEntrada);
   if(!a)return false;
   OnlineV45.send({t:'teste',tp:[OnlineV45.state.sala?.slot??0,a.x-35,a.y]});
   window.__cruzImpact=0;
   const anterior=window.combatImpact;
   window.combatImpact=function(){window.__cruzImpact++;return anterior.apply(this,arguments)};
   return true;
  });
  // Posiciona o jogador diante da onda para receber um golpe real do servidor.
  try{await A.waitForFunction(()=>window.__cruzImpact>0,{},{timeout:5000})}catch{}
  ok(await A.evaluate(()=>window.__cruzImpact>0),'o dano recebido online provoca impacto no navegador');
  await atravessar({
   ordem:['arsenal','arquivo'],
   enviar:m=>A.evaluate(m=>OnlineV45.send({t:'teste',...m}),m),
   aguardar:async esperado=>{
    for(const page of [A,B])await page.waitForFunction(({sala,selos,fade,ph})=>{
     const S=ArcadeAPI.S;return S.sala===sala&&(selos===undefined||S.selos===selos)&&
      (fade!==null||!S.transicao)&&(!ph||S.phase===ph);
    },esperado,{timeout:7000});
   }
  });
  ok(await A.evaluate(()=>ArcadeAPI.S.visita===6&&ArcadeAPI.S.selos===3)&&
     await B.evaluate(()=>ArcadeAPI.S.visita===6&&ArcadeAPI.S.selos===3),
     'os clientes sincronizam seis travessias, a ordem escolhida e os dois selos');
  const cap=await A.evaluate(()=>modeRun.stage.mobs.some(a=>a.mob.chefe));
  ok(cap,'o Capitão Cristalino aparece no navegador');
  for(const page of [A,B])await page.waitForFunction(()=>{
   const painel=document.querySelector('.fighterhud.enemy');
   const img=painel.querySelector('.arena-portrait');
   return getComputedStyle(painel).visibility==='visible'&&
    painel.querySelector('.title b').textContent==='Capitão Cristalino'&&
    img.src.includes('avatar_capitao.webp')&&img.complete&&img.naturalWidth===192;
  });
  ok(true,'o Capitão mostra sua barra superior e o avatar novo nos dois navegadores');
  await A.evaluate(()=>{OnlineV45.send({t:'teste',cz:{matar:true}})});
  let fim=false;for(let i=0;i<40&&!fim;i++){await A.waitForTimeout(500);fim=await A.evaluate(()=>state==='end'||!!(modeRun&&modeRun.settled))}
  ok(fim,'ao vencer, o navegador mostra o fim da fase');
  ok(await A.evaluate(()=>modeRun.stage.corpses.length===0),'os corpos somem da fase online após a queda');
  /* ---------- Cruzada SOLO: começa na hora, só o jogador ---------- */
  const C=await abre('Caio');
  await C.evaluate(()=>{localStorage.setItem('eldoria.cruzada.pin','3108');OnlineV45.procurar('cruzada',{solo:true})});
  await C.locator('.c81-chips').waitFor({timeout:12000});
  const restam=await C.evaluate(()=>OnlineV45.state.sala.fim-Date.now());
  ok(restam>15000,'o teste solo confirma Pronto com mais de 15 s no contador');
  await C.getByRole('button',{name:'PRONTO',exact:true}).tap();
  await C.waitForFunction(()=>!!ArcadeAPI.S?.guest,null,{timeout:10000});
  ok(true,'tocar em Pronto na Cruzada solo começa a partida antes do fim do contador');
  await C.waitForFunction(()=>state==='fight');
  const solo=await C.evaluate(()=>({jog:actors.filter(a=>a.team===0).length,duo:modeRun.stage.duo}));
  ok(solo.jog===1&&!solo.duo,'no solo só há o jogador na fase (sem aliado) e os monstros têm a vida normal');
  await C.evaluate(()=>{OnlineV45.send({t:'teste',cz:{cam:900,nt:0,x:780}})});
  await C.waitForFunction(()=>modeRun.stage.mobs.length>0,null,{timeout:10000});
  ok(await C.evaluate(()=>modeRun.stage.mobs.length>0),'no solo os monstros do servidor aparecem');
  ok(errs.length===0,'sem erro de JavaScript: '+errs.slice(0,3).join(' | '));
 }finally{await b.close();sv.kill()}
})();
