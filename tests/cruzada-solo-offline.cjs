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
 await p.evaluate(()=>{localStorage.setItem('eldoria.cruzada.pin','3108');OnlineV45.procurar('cruzada',{solo:true})});
 let on=false;for(let i=0;i<40&&!on;i++){await p.waitForTimeout(500);on=await p.evaluate(()=>typeof modeRun!=='undefined'&&!!modeRun&&modeRun.id==='stage'&&!!modeRun.stage)}
 ok(on,'servidor fora do ar: Cruzada solo abre a fase offline');
 const r=await p.evaluate(()=>({jog:actors.filter(a=>a.team===0).length,duo:!!(modeRun.stage&&modeRun.stage.duo),online:document.getElementById('onlineV45')?.hidden!==false}));
 ok(r.jog===1&&!r.duo&&r.online,'só o jogador, sem aliado, tela online fechada');
 ok(errs.length===0,'sem erro de JavaScript: '+errs.join('|'));
 await b.close();
})();
