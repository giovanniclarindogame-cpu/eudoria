// 2ª Cruzada (Forja Rubra) online: dois navegadores com a senha entram na fila da Forja, a fase roda no servidor e espelha nos dois.
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'fo-'));const PORT=8802;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS,ESPERA_COOP:'15000'},stdio:'ignore'});
 for(let i=0;i<40;i++){try{await fetch('http://localhost:'+PORT+'/saude');break}catch{await sleep(250)}}
 const b=await chromium.launch();const errs=[];
 const abre=async(nome,pin)=>{
  const p=await (await b.newContext({viewport:{width:915,height:412},hasTouch:true,isMobile:true})).newPage();
  p.on('pageerror',e=>errs.push(nome+': '+e.message));if(nome==='Ana')p.on('websocket',w=>{w.on('framesent',f=>{const t=String(f.payload);if(/"t":"fila"/.test(t))console.log('WS>',t.slice(-190))});w.on('framereceived',f=>{const t=String(f.payload);if(/"t":"(match|sala)"/.test(t))console.log('WS<',t.slice(0,60))})});
  await p.addInitScript(pn=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'));if(pn)try{localStorage.setItem('eldoria.cruzada2.pin',pn)}catch{}},pin);
  await p.goto('http://localhost:8000/index.html?semsala=1&servidor=ws://localhost:'+PORT);await p.waitForTimeout(900);
  await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName',nome);await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(2000);
  await p.evaluate(()=>{const x=document.querySelector('[data-tut-go]');if(x){let e=x;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
  return p;
 };
 try{
  const X=await abre('Xis','0000');
  await X.evaluate(()=>{window.__cruzCamp='kuroen';OnlineV45.procurar('cruzada')});await sleep(1500);
  ok(await X.evaluate(()=>OnlineV45.state.fase!=='sala'),'senha errada: não entra na fila da Forja');
  const A=await abre('Ana','3108'),B=await abre('Beto','3108');
  for(const page of [A,B]){
   await page.evaluate(()=>CruzadaOnline.abrirForja());
   const tela=page.locator('#czEntrada');
   await tela.getByText('Procurar dupla',{exact:true}).tap();
   await tela.getByRole('button',{name:'Buscar parceiro'}).tap();
  }
  for(const page of [A,B])await page.locator('.c81-chips').waitFor({timeout:20000});
  ok(await A.evaluate(()=>window.__cruzCamp==='kuroen'),'a busca foi feita pela Forja Rubra');
  for(const page of [A,B])await page.getByRole('button',{name:'PRONTO',exact:true}).tap();
  let on=false;for(let i=0;i<80&&!on;i++){await A.waitForTimeout(500);on=await A.evaluate(()=>typeof modeRun!=='undefined'&&!!(modeRun&&modeRun.stage&&modeRun.stage.guest))}
  if(!on)console.log('DBG',await A.evaluate(()=>JSON.stringify({st:state,on:OnlineV46.match.on,cru:OnlineV46.match.cruz,fase:OnlineV45.state.fase,stage:!!(modeRun&&modeRun.stage),g:modeRun&&modeRun.stage&&modeRun.stage.guest,id:modeRun&&modeRun.stage&&modeRun.stage.def.id})),errs);
  ok(on,'a Forja começa nos dois navegadores como convidados (o servidor roda a fase)');
  await A.waitForTimeout(3500);
  const id=await Promise.all([A,B].map(pg=>pg.evaluate(()=>({def:modeRun.stage.def.id,jog:actors.filter(a=>a.team===0).length}))));
  ok(id.every(x=>x.def==='kuroen'&&x.jog===2),'os dois estão na fase da Forja com a dupla '+JSON.stringify(id));
  await A.waitForFunction(()=>state==='fight',null,{timeout:30000});
  await A.evaluate(()=>{OnlineV45.send({t:'teste',cz:{cam:900,nt:0,x:780}})});await sleep(2500);
  const m=await Promise.all([A,B].map(pg=>pg.evaluate(()=>({mobs:modeRun.stage.mobs.length,cam:Math.round(modeRun.stage.camX)}))));
  ok(m.every(x=>x.mobs>0&&x.cam>=800),'monstros da Forja e câmera do servidor nas duas telas '+JSON.stringify(m));
  ok(errs.length===0,'sem erros de JavaScript '+errs.slice(0,3).join(' | '));
 }catch(e){console.error('FALHOU: exceção',e.message.slice(0,200));process.exitCode=1}
 await b.close();sv.kill();
})();
