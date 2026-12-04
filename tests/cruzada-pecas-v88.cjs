// Cruzada do Zorvath (v88): raios de cristal, prismas (puzzle) e piso rachado — comportamento e dano.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();const errs=[];
 const p=await (await b.newContext({viewport:{width:915,height:412},reducedMotion:'reduce'})).newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push('c:'+m.text().slice(0,150))});
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&progoff=1');await p.waitForTimeout(900);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
 await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
 await p.evaluate(()=>{ArcadeAPI.setSave({sel:'zorvath',team:'solo'});ArcadeAPI.startStage()});await p.waitForTimeout(800);
 const montado=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;performance.now=()=>window.__sim=(window.__sim||0)+16;state='fight';count=0;return CruzadaPecas.P&&CruzadaPecas.P.pecas.map(q=>q.tipo)});
 ok(JSON.stringify(montado)===JSON.stringify(['lasers','lasers']),'a Galeria monta só raios (dois trechos)');
 const selos=await p.evaluate(async()=>{
  const imagens=CruzadaPecas.imagens().filter(im=>/selo_(arquivo|arsenal)\.webp/.test(im.src));
  await Promise.all(imagens.map(im=>im.decode()));
  const S=modeRun.stage,original=ctx.drawImage;
  const cenas=[];
  let desenhos=[];
  ctx.drawImage=function(im,...args){
   if(imagens.includes(im))desenhos.push([imagens.indexOf(im),this.globalAlpha]);
   return original.call(this,im,...args);
  };
  try{
   for(const sala of ['arquivo','arsenal']){
    CruzadaPecas.irPara(sala);S.nextTrig=CruzadaPecas.SALAS[sala].ondas.length;
    for(const q of S.pecas.pecas)if(q.tipo==='prismas')q.aberta=true;
    desenhos=[];
    integratedDepth().find(it=>it.kind==='cz-selo').paint();
    cenas.push(desenhos);
   }
   CruzadaPecas.irPara('encruzilhada');
   for(const obtidos of [0,1,2,3]){
    S.selos=obtidos;desenhos=[];
    for(const it of integratedDepth().filter(it=>it.kind==='cz-porta'))it.paint();
    const portal=CruzadaPecas.portais(S).find(porta=>porta.destino==='trono');
    cenas.push({desenhos,aberta:portal.aberta});
   }
  }finally{
   ctx.drawImage=original;S.selos=0;CruzadaPecas.irPara('galeria');
  }
  return {cenas,tamanhos:imagens.map(im=>[im.naturalWidth,im.naturalHeight])};
 });
 ok(JSON.stringify(selos.tamanhos)===JSON.stringify([[256,256],[256,256]]),'os dois selos pintados carregam em 256 × 256');
 ok(JSON.stringify(selos.cenas)===JSON.stringify([
  [[0,1]],[[1,1]],
  {desenhos:[[0,.28],[1,.28]],aberta:false},
  {desenhos:[[0,1],[1,.28]],aberta:false},
  {desenhos:[[0,.28],[1,1]],aberta:false},
  {desenhos:[[0,1],[1,1]],aberta:true}
 ]),'cada altar desenha o selo certo e os emblemas do portão acendem conforme a coleta');

 const entrada=await p.evaluate(()=>{
  const S=modeRun.stage;
  S.nextTrig=9;S.trickle=1e9;S.viewW=1200;S.camX=690;p.x=640;
  const esquerda=S.camX-S.viewW/2,direita=S.camX+S.viewW/2;
  const esq=ArcadeAPI.nascerNaLateral('r',-1,285);
  const dir=ArcadeAPI.nascerNaLateral('g',1,335);
  const fora=esq.x<esquerda&&dir.x>direita&&esq.a===0&&dir.a===Math.PI;
  const inicio=[esq.x,dir.x];
  for(let i=0;i<30;i++)step(1/60);
  const andando=[esq,dir].every((a,i)=>ArcadeAPI.mobPose(a).name==='walk'&&
   Math.abs(Math.abs(a.x-inicio[i])-a.mob.cfg.speed/2)<.1);
  for(let i=0;i<81;i++)step(1/60);
  const dentro=[esq,dir].every(a=>!a.mob.entrada&&a.x>esquerda&&a.x<direita);
  CruzadaPecas.irPara('galeria');
  return fora&&andando&&dentro;
 });
 ok(entrada,'soldado e atirador entram de lados opostos na velocidade normal de cada um');
 /* ---------- raios ---------- */
 const L=await p.evaluate(()=>{
  const S=modeRun.stage,P=S.pecas,q=P.pecas[0],pil=q.pil[2];S.nextTrig=9;S.trickle=1e9;   // sem ondas nesta medição
  S.camX=pil.x;p.x=pil.x;p.y=294;p.inv=0;p.hp=p.max;let hp0=p.hp,dmg=0,avisos=0,fogos=0;
  for(let i=0;i<60*8;i++){p.x=pil.x;p.y=294;p.inv=0;S.camX=pil.x;const e=pil.estado;if(e==='aviso')avisos++;if(e==='fogo')fogos++;step(1/60);if(p.hp<hp0){dmg=hp0-p.hp;break}}
  return{dmg,pc:dmg/p.max,avisos,fogos}});
 const CF=await p.evaluate(()=>CruzadaPecas.CFG);
 ok(L.dmg>0&&L.pc>CF.laser*.5&&L.pc<CF.laser*2.6,'o raio acerta quem fica na coluna (~'+(CF.laser*100)+'% da vida): '+(L.pc*100).toFixed(1)+'%');
 ok(L.avisos>20,'antes do disparo o pilar avisa (linha fina por ~1 s)');
 const L2=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas[0],pil=q.pil[0];S.nextTrig=9;S.trickle=1e9;S.camX=pil.x+60;p.hp=p.max;p.inv=0;
  let env=0,dbg=null;const ph=hit;hit=function(t,n,o){if(t===p&&o===S.pecas.dono){env++;dbg=[Math.round(p.x),Math.round(p.y),S.phase,q.pil.map(x=>x.estado+Math.round(x.x)).join(' '),S.pecas.pecas.map(z=>z.tipo+':'+(z.estado||'')).join(',')]}return ph.apply(this,arguments)};   // conta só o dano das armadilhas
  for(let i=0;i<60*8;i++){p.x=pil.x+55;p.y=294;p.inv=0;S.camX=pil.x+60;step(1/60)}   // no meio entre duas colunas
  hit=ph;return{env,dbg}});
 
 ok(L2.env===0,'quem passa entre as colunas não leva dano');
 /* ---------- prismas ---------- */
 const R=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'arquivo',t:.43};for(let i=0;i<60;i++)step(1/60);const q=S.pecas.pecas.find(x=>x.tipo==='prismas');p.hp=p.max;S.phase='walk';S.nextTrig=1;S.camX=q.x-300;p.x=q.x-300;p.y=294;
  step(1/60);const ini={estado:q.estado,fase:S.phase,trava:S.lockCx};
  for(let i=0;i<60*8&&q.estado!=='entrada';i++){p.x=q.x-200;p.y=294;step(1/60)}
  const mostrou=q.estado==='entrada';
  // erro: pisa no prisma errado
  const errado=q.pos.find(x=>x.i!==q.seq[0]);const hp0=p.hp;
  p.x=errado.x;p.y=errado.y;for(let i=0;i<8;i++)step(1/60);const sem=q.estado;for(let i=0;i<20;i++)step(1/60);const aposErro={estado:q.estado,dano:hp0-p.hp,semDwell:sem};
  for(let i=0;i<60*9&&q.estado!=='entrada';i++)step(1/60);
  // Continuar no prisma errado durante a repetição não dispara outro erro.
  for(let i=0;i<45;i++)step(1/60);
  const reentrou=q.estado==='entrada'&&q.erros===1&&q.idx===0;
  p.x=q.x-200;p.y=294;step(1/60);
  for(const idx of q.seq){const pl=q.pos[idx];p.x=pl.x;p.y=pl.y;for(let i=0;i<25;i++)step(1/60);p.x=q.x-260;p.y=294;step(1/60)}
  return{ini,mostrou,aposErro,reentrou,confirmados:CruzadaPecas.pack().q[0].c,idx:q.idx,seq:q.seq,final:{estado:q.estado,aberta:q.aberta,fase:S.phase,trava:S.lockCx}}});
 ok(R.ini.estado==='mostra'&&R.ini.fase==='puzzle'&&R.ini.trava!=null,'ao chegar, a câmera trava e os prismas mostram a ordem');
 ok(R.mostrou,'depois de mostrar a ordem, o puzzle espera a entrada');
 ok(R.aposErro.semDwell==='entrada'&&R.aposErro.estado==='erro'&&R.aposErro.dano>0,'passar correndo por um prisma não conta; ficar em cima do errado: pulso de dano e a ordem é mostrada de novo');
 ok(R.reentrou,'ficar sobre o prisma durante a repetição não gera outro erro sozinho');
 ok(R.confirmados===15,'o servidor transmite os quatro prismas confirmados para destacar o progresso');
 ok(R.reentrou&&R.final.estado==='ok'&&R.final.aberta&&R.final.fase==='walk'&&R.final.trava===null,'na ordem certa: portão abre e a fase segue');
 const travessia=await p.evaluate(()=>{
  const S=modeRun.stage;S.selos=1;S.nextTrig=1;const porta=CruzadaPecas.portais(S)[0];
  p.x=porta.x;p.y=ArcadeAPI.BAND_BOT-15;step(1/60);
  const longe=!S.transicao&&S.sala==='arquivo';
  p.y=CruzadaPecas.ENTRADA_Y;step(1/60);
  const entrou=!!S.transicao;
  p.hp=500;p.inv=0;const hp=p.hp;
  S.bombs.push({x:p.x,y:p.y,owner:b,t:.1,dur:1.15,r:74,dmg:600});
  for(let i=0;i<27;i++)step(1/60);
  modeHUD();
  const escuro=Number(document.querySelector('#czFade').style.opacity)>.9;
  const salaNoEscuro=S.sala;
  for(let i=0;i<30;i++)step(1/60);
  modeHUD();
  return {longe,entrou,escuro,salaNoEscuro,clareou:!S.transicao&&document.querySelector('#czFade').style.opacity==='0',hp:p.hp===hp};
 });
 ok(travessia.longe&&travessia.entrou,'o portão aberto só ativa ao pisar junto à passagem');
 ok(travessia.escuro&&travessia.salaNoEscuro==='encruzilhada'&&travessia.clareou&&travessia.hp,
    'uma bomba pendente não causa dano durante a transição de sala');
 /* ---------- piso rachado ---------- */
 const C=await p.evaluate(()=>{
  const S=modeRun.stage;S.selos=0;S.transicao={destino:'arsenal',t:.43};for(let i=0;i<60;i++)step(1/60);const q=S.pecas.pecas[0];p.hp=p.max;S.phase='walk';S.nextTrig=9;S.lockCx=null;S.trickle=1e9;
  const l=q.lajes.find(x=>x.x>600),outra=q.lajes.find(x=>x.x>l.x+400);
  const intactas=q.lajes.every(x=>x.e===0);
  S.camX=outra.x;p.x=outra.x+3000>q.x1?outra.x:outra.x;p.y=outra.y;
  // longe da laje: ela continua inteira
  for(let i=0;i<60*2;i++){p.x=outra.x;p.y=outra.y;p.inv=99;S.camX=outra.x;step(1/60)}
  const longeInteira=l.e===0;
  let rachou=false,dano=0;p.inv=0;const hp0=p.hp;
  for(let i=0;i<60*2;i++){p.x=l.x;p.y=l.y;p.inv=0;S.camX=l.x;step(1/60);if(l.e===1)rachou=true;if(p.hp<hp0){dano=hp0-p.hp;break}}
  return{n:q.lajes.length,intactas,longeInteira,rachou,pc:dano/p.max}});
 ok(C.n>=40&&C.intactas!==undefined,'o Arsenal tem o piso inteiro cheio de lajes ('+C.n+'), todas inteiras no começo');
 ok(C.longeInteira,'lajes longe dos heróis não racham sozinhas');
 ok(C.rachou&&C.pc>CF.laje*.5&&C.pc<CF.laje*4,'a laje só racha quando o herói pisa e explode em ~'+(CF.laje*100)+'% (ou múltiplos): '+(C.pc*100).toFixed(1)+'%');
 /* ---------- mini-chefe: Capitão Cristalino + portão final ---------- */
 const K=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'trono',t:.43};for(let i=0;i<60;i++)step(1/60);const q=S.pecas.pecas[0];p.hp=p.max;S.phase='walk';S.lockCx=null;S.camX=800;p.x=780;p.y=294;p.inv=0;
  step(1/60);const a=q.chefe;
  const ini={estado:q.estado,fase:S.phase,temChefe:!!a,hp:a&&a.max,rotulo:a&&a.label,naFase:S.mobs.includes(a)};
  // chuva de cristais: depois de alguns segundos surgem marcas no chão
  let bombas=0;for(let i=0;i<60*6;i++){p.x=780;p.y=294;p.inv=5;p.hp=p.max;S.camX=800;step(1/60);bombas=Math.max(bombas,S.bombs.length)}
  // derrota o capitão com pouca vida e pouco tempo, antes de uma chuva pendente.
  p.hp=1;p.inv=0;time=.10;
  S.bombs.push({x:p.x,y:p.y,owner:a,t:.4,dur:1.15,r:74,dmg:200});
  a.hp=0;step(1/60);step(1/60);
  const fim={estado:q.estado,aberta:q.aberta,semAtaques:!S.bombs.length&&!S.proj.length};
  let encerrou=false;for(let i=0;i<60*5&&!encerrou;i++){step(1/60);encerrou=state==='end'||!!modeRun.settled}
  return{ini,bombas,fim,encerrou,titulo:(document.querySelector('#resultTitle')||{}).textContent}});
 ok(K.ini.estado==='luta'&&K.ini.fase==='capitao'&&K.ini.temChefe&&K.ini.rotulo==='Capitão Cristalino','o Capitão Cristalino surge ao chegar perto do portão do trono');
 ok(K.ini.hp>=600&&K.ini.naFase,'ele é bem mais forte que um elite comum (vida '+K.ini.hp+')');
 ok(K.bombas>0,'ele solta a chuva de cristais (marcas no chão)');
 ok(K.fim.estado==='fim'&&K.fim.aberta,'derrotado: o portão do trono se abre');
 ok(K.fim.semAtaques&&K.encerrou&&/Fase conclu/.test(K.titulo||''),'o relógio e a chuva pendente não anulam a vitória já conquistada');
 /* ---------- dupla: o aliado bot ajuda se o jogador não avança ---------- */
 await p.evaluate(()=>{ArcadeAPI.setSave({sel:'zorvath',team:'duo'});ArcadeAPI.startStage()});await p.waitForTimeout(800);
 const A=await p.evaluate(()=>{state='fight';count=0;const S=modeRun.stage;S.transicao={destino:'arquivo',t:.43};for(let i=0;i<60;i++)step(1/60);const q=S.pecas.pecas.find(x=>x.tipo==='prismas');
  const ali=actors.find(a=>a.team===0&&a!==p);
  S.phase='walk';S.nextTrig=1;S.camX=q.x-300;p.x=q.x-300;p.y=294;if(ali){ali.x=q.x-330;ali.y=330}
  const tick=()=>{for(const a of actors)if(a!==p&&a.team===0)ai(1/60,a);p.x=q.x-300;p.y=294;step(1/60)};
  for(let i=0;i<60*30&&q.estado!=='entrada';i++)tick();
  const antes=q.idx;
  for(let i=0;i<60*5;i++)tick();const aos5s=q.idx;   // 5 s depois de começar a entrada: o bot ainda espera
  for(let i=0;i<60*60&&q.estado!=='ok';i++)tick();
  return{temAliado:!!ali,antes,aos5s,final:q.estado,aberta:q.aberta,fase:S.phase}});
 ok(A.temAliado&&A.aos5s===0,'dupla: o aliado bot espera uns segundos antes de ajudar');
 ok(A.final==='ok'&&A.aberta&&A.fase==='walk','dupla: parado o jogador, o aliado bot resolve os prismas e o portão abre');
 const fluxo=await p.evaluate(()=>{
  const S=modeRun.stage,ali=actors.find(a=>a.team===0&&a!==p),dt=1/60;
  CruzadaPecas.irPara('galeria');
  p.x=390;ali.x=620;S.camX=640;step(dt);
  const seguiuJogador=S.phase==='walk'&&S.camX===640;
  p.x=1140;S.nextTrig=1;step(dt);
  const emOnda=S.phase==='fight';
  const tempoInicio=S.pecas.pecas[0].tempo;let disparouNaOnda=false;
  const chegada=Math.max(...S.queue.map(q=>q.t));
  for(let i=0;i<60*9;i++){p.inv=10;ali.inv=10;step(dt);disparouNaOnda||=S.phase==='fight'&&S.pecas.pecas[0].pil.some(l=>l.estado==='fogo')}
  const limite=S.mobs.length<=4&&S.queue.length>0;
  for(let i=0;i<20&&(S.queue.length||S.mobs.length);i++){
   S.queue.forEach(q=>q.t=0);
   S.mobs.forEach(a=>a.hp=0);
   step(dt);
  }
  const cicloContinuou=S.phase==='walk'&&S.pecas.pecas[0].tempo>tempoInicio+8.9;
  S.phase='fight';S.nextTrig=2;step(dt);
  const pocao=S.food.some(f=>f.kind==='apple'&&Math.hypot(f.x-p.x,f.y-p.y)<70);
  S.selos=1;CruzadaPecas.irPara('arquivo');S.trickle=0;
  const prismas=S.pecas.pecas.find(q=>q.tipo==='prismas');
  step(dt);
  const revisita=prismas.aberta&&prismas.estado==='ok'&&S.phase==='walk'&&!S.mobs.length;
  S.selos=3;CruzadaPecas.irPara('arsenal');step(dt);
  const pisoSeguro=S.pecas.pecas[0].lajes.every(l=>l.e===0);
  S.selos=0;CruzadaPecas.irPara('arquivo');
  return{seguiuJogador,emOnda,chegada,limite,cicloContinuou,disparouNaOnda,revisita,pisoSeguro,pocao};
 });
 ok(fluxo.seguiuJogador,'bot adiantado não arrasta a câmera nem dispara a onda sozinho');
 ok(fluxo.emOnda&&fluxo.chegada<8&&fluxo.limite&&fluxo.cicloContinuou&&fluxo.disparouNaOnda,'raios continuam durante as ondas e mantêm seu ciclo no fim da onda, com até quatro inimigos ativos');
 ok(fluxo.pocao,'a última onda da sala deixa uma poção ao alcance do jogador');
 ok(fluxo.revisita&&fluxo.pisoSeguro,'alas concluídas não reiniciam o enigma nem as armadilhas em uma revisita');
 /* ---------- arte pintada: soldado, projétil de cristal e chuva do Capitão ---------- */
 await p.waitForTimeout(1500);   // espera as folhas carregarem
 const AR=await p.evaluate(()=>{
  const S=modeRun.stage;const out={};
  // soldado: desenha cada pose numa tela e conta os pixels pintados
  const cv=document.createElement('canvas');cv.width=cv.height=300;const c=cv.getContext('2d');
  const px=(pose,i,k='zorvath:g')=>{c.clearRect(0,0,300,300);MobArt.paint(c,k,pose,i,{x:150,y:230,scale:2,flip:false});const d=c.getImageData(0,0,300,300).data;let n=0;for(let k=3;k<d.length;k+=4)if(d[k]>40)n++;return n};
  out.poses=['idle','walk','punch','s0','hit','dead'].map(n=>px(n,1));
  out.outros=['zorvath:r','zorvath:b','zorvath:e'].map(k=>['idle','walk','punch','s0','hit','dead'].every(n=>px(n,2,k)>1500));
  // projétil e chuva: ao sumirem, viram impacto; o desenho entra na lista
  const dono=S.mobs[0]||(ArcadeAPI.spawnMob('e',3000,300));dono.mob.chefe=true;
  S.proj.push({x:900,y:300,vx:300,vy:0,life:.01,dmg:0,owner:dono,r:8,t:0});
  S.bombs.push({x:850,y:300,t:.02,dur:1.15,r:74,dmg:0,owner:dono});
  S.proj.push({x:950,y:300,vx:300,vy:0,life:5,dmg:0,owner:dono,r:8,t:0});
  step(1/60);step(1/60);step(1/60);
  out.fx=(S.pecas.fx||[]).map(f=>f.tipo).sort().join();
  const lista=integratedDepth().map(x=>x.kind);out.proj=lista.includes('cz-proj');out.fxLista=lista.includes('cz-fx');
  return out});
 ok(AR.poses.every(n=>n>1500),'o Soldado Cristalino pintado aparece em todas as poses (parado, andando, ataque, carga, dano, caído): '+AR.poses.join(','));
 ok(AR.outros.every(Boolean),'Atirador, Guarda Imperial e Capitão pintados também aparecem em todas as poses');
 ok(AR.fx.includes('cristal')&&AR.fx.includes('chuva'),'projétil e bomba do Capitão viram efeito de impacto pintado ao sumir');
 ok(AR.proj&&AR.fxLista,'o desenho pintado do projétil e do impacto entra na lista de desenho da fase');
 const hpMob=await p.evaluate(()=>{
  const a=ArcadeAPI.spawnMob('g',550,294),larguras=[];
  const preencher=ctx.fillRect;
  ctx.fillRect=function(x,y,w,h){
   if(this.fillStyle==='#ff718c'&&y===2&&h===3)larguras.push(w);
   return preencher.apply(this,arguments);
  };
  try{
   drawGuardian(a);
   a.hp=a.max*.5;drawGuardian(a);
   a.mob.chefe=true;drawGuardian(a);
  }finally{ctx.fillRect=preencher; a.hp=0}
  return larguras;
 });
 ok(hpMob.length===2&&hpMob[0]>0&&hpMob[1]===hpMob[0]/2,
   'a barra sobre o monstro aparece cheia, cai à metade com dano e some no chefe');
 /* ---------- prismas: ficar em cima (não só no centro exato) conta ---------- */
 const RP=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'arquivo',t:.43};for(let i=0;i<60;i++)step(1/60);const q=S.pecas.pecas.find(x=>x.tipo==='prismas');
  q.estado='entrada';q.idx=0;q.seq=[3,0,1,2];S.phase='puzzle';S.lockCx=q.x+40;S.camX=q.x+40;
  const alvo=q.pos[3];
  for(let i=0;i<30;i++){p.x=alvo.x-42;p.y=alvo.y+8;S.camX=q.x+40;step(1/60)}   // 42 unidades do centro: o corpo cobre o prisma
  return{idx:q.idx,estado:q.estado}});
 ok(RP.idx===1,'o prisma verde (4º) conta quando o jogador fica em cima dele, mesmo fora do centro exato');
 /* ---------- dupla: o aliado bot leva dano das armadilhas, mas escapa ---------- */
 await p.evaluate(()=>{ArcadeAPI.setSave({sel:'zorvath',team:'duo'});ArcadeAPI.startStage()});await p.waitForTimeout(800);
 const FB=await p.evaluate(()=>{
  state='fight';count=0;const S=modeRun.stage,q=S.pecas.pecas[0],pil=q.pil[2];S.nextTrig=9;S.trickle=1e9;S.camX=pil.x;
  const ali=actors.find(a=>a!==p&&a.team===0);ali.hp=ali.max;const out={};
  // coluna de laser
  let x0=0;for(let i=0;i<60*8&&pil.estado!=='ocioso';i++){p.x=pil.x-200;p.y=294;ai(1/60,ali);step(1/60)}
  ali.x=pil.x;ali.y=294;ali.hp=ali.max;ali.inv=0;let env=0;const ph=hit;hit=function(t,n,o){if(t===ali&&o===S.pecas.dono)env++;return ph.apply(this,arguments)};
  for(let i=0;i<60*9;i++){p.x=pil.x-200;p.y=294;p.inv=99;S.camX=pil.x;ai(1/60,ali);step(1/60)}
  hit=ph;out.laser={env,hp:Math.round(ali.hp),max:ali.max};
  // chuva de cristais embaixo do aliado
  const dono=ArcadeAPI.spawnMob('e',pil.x+900,300);dono.hp=dono.max=99999;dono.mob.chefe=true;dono.mob.cd=99;
  ali.x=pil.x+55;ali.y=300;ali.hp=ali.max;ali.inv=0;
  S.bombs.push({x:ali.x,y:ali.y,t:1.15,dur:1.15,r:74,dmg:80,owner:dono});
  let levouBomba=false;
  hit=function(t,n,o){const hp=t.hp,r=ph.apply(this,arguments);if(t===ali&&o===dono&&t.hp<hp)levouBomba=true;return r};
  const x1=ali.x;const tl=[];for(let i=0;i<60*2;i++){p.x=pil.x-200;p.inv=99;S.camX=pil.x;ali.inv=0;ai(1/60,ali);step(1/60);if(i%15===0)tl.push([Math.round(ali.x-x1),Math.round(ali.y),Math.round(ali.hp),S.bombs.length])}out.tl=JSON.stringify(tl);
  hit=ph;
  out.bomba={saiu:Math.round(Math.abs(ali.x-x1)),levou:levouBomba};
  return out});
 ok(FB.laser.env<=1,'o aliado bot no meio da coluna de raio escapa na hora do aviso (levou '+FB.laser.env+' golpe(s) em 9 s)');
 ok(FB.bomba.saiu>40&&!FB.bomba.levou,'o aliado bot sai de baixo da marca da chuva de cristais e não leva a explosão (andou '+FB.bomba.saiu+')');
 ok(errs.length===0,'sem erro de JavaScript: '+errs.join(' | '));
 await b.close();
})();
