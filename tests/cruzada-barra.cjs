// Cruzada: a barra do personagem (área escura) nunca encosta no analógico nem nos botões de skill.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();
 for(const [w,h] of [[1280,576],[915,412],[844,390],[740,360],[667,375],[568,320]]){
  const p=await (await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,reducedMotion:'reduce'})).newPage();
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
  await p.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&progoff=1');await p.waitForTimeout(900);
  await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
  await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
  await p.evaluate(()=>{ArcadeAPI.setSave({sel:'zorvath',team:'solo'});ArcadeAPI.startStage();ItensV85.equip(p,'licenca')});await p.waitForTimeout(2500);
  await p.waitForSelector('#itemBtn85:not([hidden])');
  if(w===1280){
   await p.evaluate(()=>{document.getElementById('itemBtn85').style.left='792px'});
   await p.waitForTimeout(1200);
  }
  const r=await p.evaluate(()=>{
   const c=document.querySelector('#battle .hud .fighterhud:not(.enemy)').getBoundingClientRect();
   const caixas=[document.querySelector('#stick'),...document.querySelectorAll('#controls .action,#controls #equipped *,#itemBtn85')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>8&&r.height>8&&r.top>innerHeight*.45);
   const sobre=caixas.filter(r=>!(c.right+4<=r.left||c.left>=r.right+4||c.bottom<=r.top||c.top>=r.bottom));
   return{sobre:sobre.length,esq:Math.round(c.left),dir:Math.round(c.right),w:Math.round(c.width),centro:Math.round((c.left+c.right)/2),tela:innerWidth,fundo:Math.round(c.bottom)}});
  ok(r.sobre===0&&Math.abs(r.centro-w/2)<3&&r.fundo<=h+1,`${w}×${h}: barra ${r.esq}–${r.dir} (largura ${r.w}), centralizada, sem encostar nas habilidades nem no item`);
  await p.context().close();
 }
 await b.close();
})();
