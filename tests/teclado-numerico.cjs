// Teclado numérico (lado direito) funciona como a fileira de números; rótulos SHIFT e 4 no modo PC.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();const errs=[];
 const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();
 p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&progoff=1&pc=1');await p.waitForTimeout(900);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
 await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
 await p.evaluate(()=>{ArcadeAPI.setSave({sel:'zorvath',team:'solo'});ArcadeAPI.startStage()});await p.waitForTimeout(5000);
 await p.evaluate(()=>{document.getElementById('carregandoV51')?.remove();state='fight';count=0;modeRun.stage.trickle=1e9;modeRun.stage.nextTrig=9});
 const rot=await p.evaluate(()=>({dash:document.querySelector('#attack small')?.textContent,hk:[...document.querySelectorAll('#equipped .skill .hotkey')].map(e=>e.textContent).join(',')}));
 ok(rot.dash==='SHIFT','o botão do dash mostra SHIFT no PC ('+rot.dash+')');
 ok(rot.hk.split(',').slice(0,4).join(',')==='1,2,3,4','as teclas dos botões são 1, 2, 3 e 4 ('+rot.hk+')');
 await p.evaluate(()=>{0});
 await p.evaluate(()=>{window.__c=[];const oc=cast;cast=function(a,id){if(a===p)window.__c.push(id);return oc.apply(this,arguments)}});
 for(const [num,dig] of [['Numpad1','Digit1'],['Numpad2','Digit2'],['Numpad3','Digit3'],['Numpad4','Digit4']]){
  await p.evaluate(()=>{window.__c=[];p.mp=120;p.cd.fill(0)});
  await p.keyboard.press(num);await p.waitForTimeout(120);
  const a=await p.evaluate(()=>window.__c.join());
  await p.evaluate(()=>{window.__c=[];p.mp=120;p.cd.fill(0)});
  await p.keyboard.press(dig);await p.waitForTimeout(120);
  const d=await p.evaluate(()=>window.__c.join());
  ok(a===d&&(a!==''||dig==='Digit3'),num+' age igual a '+dig+' ('+(a||'sem lançamento')+' / '+(d||'sem lançamento')+')');
 }
 ok(errs.length===0,'sem erros'+(errs.length?': '+errs[0]:''));
 await b.close();
})();
