// Cruzada solo: sem servidor (ou servidor antigo), cai para a fase offline em vez de ficar parado.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();const errs=[];
 const p=await (await b.newContext({viewport:{width:915,height:412}})).newPage();
 p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.goto('http://localhost:8000/index.html?semsala=1&progoff=1&servidor=ws://localhost:1');await p.waitForTimeout(900);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
 await p.evaluate(()=>{
  localStorage.setItem('eldoria.cruzada.pin','3108');
  account.tutorialDone=true;
  document.querySelector('#ljModal:has([data-tut-go])')?.remove();
  account.v40Mode='cruzada';
  showScreen('home');
 });
 const fecharTemporada=p.locator('#ljModal [data-lj-close]');
 if(await fecharTemporada.isVisible())await fecharTemporada.click();
 const jogar=p.locator('#homeScreen [data-v40-play]').filter({visible:true}).first();
 await jogar.click();
 await p.locator('#czSeletor .czs-card[data-czs=marcha]').click();   // janela de escolha: 1ª Cruzada
 const tela=p.getByRole('dialog',{name:'A Marcha Cristalina'});
 await tela.waitFor();
 ok(await tela.getByText('6 min de limite').isVisible(),'o lobby informa o limite de 6 minutos');
 ok(await tela.locator('.czl-cover img').evaluate(async im=>{await im.decode();return im.naturalWidth===864}),'a capa do Capitão carrega no lobby da Cruzada');
 for(const [width,height] of [[915,412],[568,320],[1280,576]]){
  await p.setViewportSize({width,height});
  ok(await tela.evaluate(el=>{
   const capa=el.querySelector('.czl-cover').getBoundingClientRect();
   const rota=el.querySelector('.czl-route').getBoundingClientRect();
   const botao=el.querySelector('.czl-start').getBoundingClientRect();
   return capa.height>130&&capa.right<=rota.left&&botao.bottom<=innerHeight&&el.scrollWidth<=innerWidth;
  }),'tela ocupa a paisagem e mantém o botão visível em '+width+'×'+height);
 }
 await tela.getByRole('button',{name:'Lobby'}).click();
 await tela.waitFor({state:'detached'});
 await jogar.click();await p.locator('#czSeletor .czs-card[data-czs=marcha]').click();
 await tela.getByText('Com amigo',{exact:true}).click();
 await tela.getByRole('button',{name:'Abrir amigos'}).click();
 await p.locator('#amigosV68').waitFor();
 ok(await tela.count()===0,'Com amigo abre a lista de amigos sem encobrir a tela');
 await p.locator('#amigosV68 [data-a68-fechar]').click();
 await jogar.click();await p.locator('#czSeletor .czs-card[data-czs=marcha]').click();
 await tela.getByRole('button',{name:'Iniciar Cruzada'}).click();
 let on=false;for(let i=0;i<40&&!on;i++){await p.waitForTimeout(500);on=await p.evaluate(()=>typeof modeRun!=='undefined'&&!!modeRun&&modeRun.id==='stage'&&!!modeRun.stage)}
 ok(on,'servidor fora do ar: Cruzada solo abre a fase offline');
 ok(await p.evaluate(()=>time>357&&time<=360),'o cronômetro offline começa em 6 minutos');
 const r=await p.evaluate(()=>({jog:actors.filter(a=>a.team===0).length,duo:!!(modeRun.stage&&modeRun.stage.duo),online:document.getElementById('onlineV45')?.hidden!==false}));
 ok(r.jog===1&&!r.duo&&r.online,'só o jogador, sem aliado, tela online fechada');
 ok(await p.evaluate(()=>{state='fight';time=.01;step(1/60);return state==='end'}),'a fase termina quando o cronômetro zera');
 ok(errs.length===0,'sem erro de JavaScript: '+errs.join('|'));
 await b.close();
})();
