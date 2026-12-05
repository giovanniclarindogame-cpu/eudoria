// Tela de carregamento da Caçada do Kuroen: arte do Kuroen, barra, dica do chefe; some sozinha e a luta começa.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{const b=await chromium.launch();const errs=[];
 const p=await (await b.newContext({viewport:{width:915,height:412},deviceScaleFactor:1})).newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.route('**/assets/chefes_v78/kuroen/forma*',async r=>{await new Promise(x=>setTimeout(x,450));r.continue()});   // rede lenta: dá tempo de ver a tela
 await p.goto('http://localhost:8000/index.html?allheroes=1&inicio=0&semsala=1');await p.waitForTimeout(1200);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('input','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1600);
 await p.evaluate(()=>{try{localStorage.setItem('eldoria.cruzada2.pin','3108')}catch{}});await p.click('[data-hunt-home]');await p.click('[data-cacs=kuroen]');await p.waitForTimeout(1500);
 await p.click('[data-hunt-team=solo]');await p.click('[data-hunt-start]');
 await p.waitForFunction(()=>{const e=document.querySelector('#carregandoV51');return e&&!e.hidden&&e.classList.contains('c51-cacada')},null,{timeout:15000}).catch(async e=>{await p.screenshot({path:'/tmp/claude-0/-home-user-eudoria/158112fa-b784-554e-a63d-40437506ae0f/scratchpad/kdbg.png'});console.log(await p.evaluate(()=>document.querySelector('#carregandoV51')?.outerHTML.slice(0,200)));throw e});
 await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{const e=document.querySelector('#carregandoV51');return{titulo:e.querySelector('header b')?.textContent,sub:e.querySelector('header em')?.textContent,dica:e.querySelector('.c51-dica')?.textContent,barra:e.querySelector('.c51-bar i')?.style.width,fundo:getComputedStyle(e.querySelector('.c51-art')).backgroundImage.slice(0,80),estado:state}});
 console.log('CARGA',JSON.stringify(r));
 ok(r.titulo==='KUROEN'&&/Incandescente/.test(r.sub),'a tela mostra o título do chefe');
 ok(/kuroen\/carregando\.webp/.test(r.fundo),'a arte do Kuroen está no fundo');
 ok(r.dica&&r.dica.length>20,'tem dica do chefe');
 await p.screenshot({path:(process.argv[2]||'/tmp')+'/kcarga.png'});
 await p.waitForFunction(()=>{const e=document.querySelector('#carregandoV51');return !e||e.hidden},null,{timeout:30000});
 await p.waitForFunction(()=>state==='fight',null,{timeout:20000});
 ok(true,'a tela some sozinha e a luta começa');
 ok(errs.length===0,'nenhum erro de JavaScript '+errs.slice(0,2));
 await b.close()})();
