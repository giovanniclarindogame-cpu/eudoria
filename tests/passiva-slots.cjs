// Passivas: 2 slots de build por campeão (a ativa fica em account.passiva; a outra, na reserva).
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();const errs=[];
 const p=await (await b.newContext({viewport:{width:915,height:412},hasTouch:true,isMobile:true})).newPage();
 p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&progoff=1');await p.waitForTimeout(900);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
 await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
 const R=await p.evaluate(()=>{const P=PassivaV87;account.heroLv={3:{lv:10,xp:0}};account.passiva={};delete account.passivaReserva;delete account.passivaSlot;
  P.escolher(3,'f','a');P.escolher(3,'f','a');const b1=P.reg(3).f;
  P.trocarSlot(3,1);const vazia=P.reg(3).f==='';const livres2=P.livres(3);
  P.escolher(3,'m','b');const b2=P.reg(3).m;
  P.trocarSlot(3,0);const volta=P.reg(3).f===b1&&P.reg(3).m==='';
  P.trocarSlot(3,1);const volta2=P.reg(3).m===b2&&P.reg(3).f==='';
  return{b1,vazia,livres2,b2,volta,volta2,ativo:P.slotAtivo(3)}});
 ok(R.b1.length===2&&R.vazia&&R.livres2===10,'o slot 2 começa vazio e com todos os 10 pontos livres');
 ok(R.volta&&R.volta2&&R.ativo===1,'cada slot guarda a sua build; trocar de slot troca a build ativa (account.passiva)');
 await p.evaluate(()=>{showScreen('library')});await p.waitForTimeout(300);await p.evaluate(()=>{openChampionDetails(3);PassivaV87.abrir(3)});await p.waitForTimeout(400);
 const U=await p.evaluate(()=>({abas:document.querySelectorAll('.pv87-sl').length,on:document.querySelector('.pv87-sl.on')?.textContent.trim()}));
 ok(U.abas===2&&/Build 2/.test(U.on),'a tela mostra as abas Build 1 / Build 2 com a ativa marcada');
 await p.click('.pv87-sl:not(.on)');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>PassivaV87.slotAtivo(3)===0&&/Build 1/.test(document.querySelector('.pv87-sl.on').textContent)),'tocar na aba troca de build');
 ok(errs.length===0,'sem erro de JavaScript: '+errs.join('|'));
 await b.close();
})();
