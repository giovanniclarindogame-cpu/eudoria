// Escolha da Cruzada: 1ª disponível, 2ª "em breve" liberada com a senha de teste (3108, conferida no servidor).
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const PORT=8813,sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const env={...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'1',DADOS:fs.mkdtempSync(path.join(os.tmpdir(),'czs-'))};delete env.CRUZADA2_PIN;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env,stdio:'ignore'});
 const b=await chromium.launch();const errs=[];
 try{
  for(let i=0;i<80;i++){try{if((await fetch('http://localhost:'+PORT+'/saude')).ok)break}catch{}await sleep(250)}
  const p=await (await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();
  p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
  await p.goto('http://localhost:8000/index.html?semsala=1&servidor=ws://localhost:'+PORT+'&allheroes=1');await p.waitForTimeout(900);
  await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(2000);
  await p.evaluate(()=>CruzadaOnline.abrir());await p.waitForTimeout(400);
  const A=await p.evaluate(()=>({cards:document.querySelectorAll('#czSeletor .czs-card').length,forja:document.querySelector('.czs-card.forja').textContent}));
  ok(A.cards===2&&/Em breve/i.test(A.forja),'a janela mostra a 1ª Cruzada e a 2ª "Em breve"');
  await p.click('.czs-card.forja');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>!!document.getElementById('czPin')),'tocar na 2ª pede a senha');
  await p.fill('#czPinIn','0000');await p.click('.czpin-ok');await p.waitForTimeout(700);
  ok(await p.evaluate(()=>!!document.getElementById('czPin')&&!CruzadaPin.forjaLiberada()),'senha errada não libera');
  await p.fill('#czPinIn','3108');await p.click('.czpin-ok');await p.waitForTimeout(900);
  ok(await p.evaluate(()=>!document.getElementById('czPin')&&CruzadaPin.forjaLiberada()&&/EM TESTE/.test(document.querySelector('.czs-card.forja').textContent)),'senha 3108 libera a 2ª para teste');
  await p.click('.czs-card[data-czs=marcha]');await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!!document.getElementById('czEntrada')&&!document.getElementById('czSeletor')),'a 1ª Cruzada abre a tela da Marcha Cristalina');
  await p.click('#czEntrada [data-cz-voltar]');
  await p.evaluate(()=>CruzadaOnline.abrir());
  await p.click('.czs-card.forja');
  await p.locator('.czl-mode').filter({hasText:'Com aliado'}).click();
  await p.getByRole('button',{name:'Iniciar com aliado'}).click();
  await p.waitForFunction(()=>modeRun?.stage?.def?.id==='kuroen');
  ok(await p.evaluate(()=>modeRun.stage.duo&&actors.filter(a=>a.team===0).length===2),'a tela da Forja inicia localmente com aliado');
  await p.evaluate(async()=>{
   await Promise.all(CruzadaPecas.imagens().map(im=>im.decode().catch(()=>{})));
   window.arenaQA.begin();
   const bot=actors.find(a=>a.team===0&&a!==window.arenaQA.player);
   for(let quadro=0;quadro<10;quadro++)modeAI(1/60,bot);
  });
  ok(errs.length===0,'sem erro de JavaScript: '+errs.join('|'));
 }finally{await b.close();sv.kill()}
})();
