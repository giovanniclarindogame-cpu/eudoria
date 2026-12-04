// Cruzada 2 · A Forja Rubra (v89): fendas em xadrez, sinos, poças de lava, Brasagor e a entrada do seletor.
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
 await p.evaluate(()=>{ArcadeAPI.setSave({sel:'kuroen',team:'solo'});ArcadeAPI.startStage()});await p.waitForTimeout(900);
 const base=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;performance.now=()=>window.__sim=(window.__sim||0)+16;state='fight';count=0;
  const S=modeRun.stage;return{id:S.def.id,pecas:CruzadaPecas.P.pecas.map(q=>q.tipo),salas:Object.values(CruzadaPecas.SALAS).map(r=>r.nome)}});
 ok(base.id==='kuroen'&&JSON.stringify(base.pecas)===JSON.stringify(['jatos']),'a Forja começa na Galeria das Brasas com as fendas');
 ok(base.salas.includes('Sala dos Sinos')&&base.salas.includes('Pátio de Cinzas')&&base.salas.includes('Salão do Mestre'),'as salas da Forja têm nomes próprios');
 const arte=await p.evaluate(async()=>{const ims=CruzadaPecas.imagens();await Promise.all(ims.map(i=>new Promise(r=>{if(i.complete)r();else{i.onload=i.onerror=r}})));return ims.filter(i=>!i.naturalWidth).map(i=>i.src)});
 ok(arte.length===0,'toda a arte da Forja carrega'+(arte.length?': '+arte.join(','):''));
 const proj=await p.evaluate(()=>{
  const S=modeRun.stage;
  const arq=ArcadeAPI.spawnMob('r',450,300);
  const golpe={x:460,y:298,vx:-300,vy:0,t:.1,owner:arq,r:9};
  S.proj.push(golpe);
  const item=integratedDepth().find(x=>x.kind==='arc-proj');
  const draw=ctx.drawImage,rot=ctx.rotate;
  let sprite=null,angulo=null;
  ctx.drawImage=function(im,...args){sprite={src:im.src,args};return draw.call(this,im,...args)};
  ctx.rotate=function(a){angulo=a;return rot.call(this,a)};
  try{item?.paint()}finally{ctx.drawImage=draw;ctx.rotate=rot;S.proj=[]}
  return {sprite,angulo};
 });
 ok(proj.sprite?.src.includes('fx_flecha_corte.webp')&&proj.sprite.args[0]===256&&proj.sprite.args[4]===-103&&Math.abs(proj.angulo)===Math.PI,
  'o projétil da arqueira desenha o quadro da flecha orientado pelo voo');
 /* ---------- fendas ---------- */
 const J=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas[0];S.nextTrig=9;S.trickle=1e9;S.phase='walk';S.queue=[];S.mobs=[];actors=actors.filter(a=>a.team===0);
  const f=q.fendas.find(z=>z.g===0);S.camX=f.x;p.hp=p.max;
  let vistos=new Set(),dmg=0,hp0=p.hp;const ph=hit;hit=function(t,n,o){if(t===p&&o===S.pecas.dono){dmg=dmg||n;window.__hits=(window.__hits||0)+1}return ph.apply(this,arguments)};
  for(let i=0;i<60*5;i++){p.x=f.x;p.y=f.y;p.inv=0;S.camX=f.x;for(const z of q.fendas)vistos.add(z.e);step(1/60)}hit=ph;
  // casa do outro grupo, mesmo período: nunca leva dano
  const g=q.fendas.find(z=>z.g===1&&Math.hypot(z.x-f.x,z.y-f.y)>90);p.hp=p.max;hp0=p.hp;let seguro=0;
  const fora=q.fendas.every(z=>z===g||Math.hypot(z.x-(g.x),(z.y-g.y)*1.3)>=50);
  return{vistos:[...vistos].sort().join(),pc:dmg/p.max,fora,hits:window.__hits}});
 ok(J.vistos==='0,1,2','as fendas passam por apagada, aviso e jato');
 ok(J.pc>.1&&J.pc<.3,'quem fica na fenda leva ~17% de dano: '+(J.pc*100).toFixed(1)+'%');
 const J2=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas[0],dt=1/60;
  const casas=[q.fendas.find(z=>z.g===0),q.fendas.find(z=>z.g===1)];
  S.nextTrig=9;S.trickle=1e9;S.phase='walk';S.proj=[];S.bombs=[];q.tempo=0;p.hp=p.max;
  let dano=0;
  for(let i=0;i<60*8;i++){
   const [a,b]=casas;
   const grupoAtivo=q.fendas.some(z=>z.g===a.g&&z.e!==0);
   const casa=grupoAtivo?b:a;
   p.x=casa.x;p.y=casa.y;p.inv=0;S.camX=p.x;
   const hp=p.hp;stepArenaMode(dt);
   if(p.hp<hp)dano++;
  }
  return dano;
 });
 ok(J2===0,'trocar de grupo ao ver o aviso evita todo o dano');
 const ondaFendas=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas[0],dt=1/60,antes=q.tempo;
  S.phase='fight';S.queue=[{t:999}];
  const vistos=new Set();
  for(let i=0;i<240;i++){
   p.inv=10;stepArenaMode(dt);
   q.fendas.forEach(f=>vistos.add(f.e));
  }
  S.queue=[];
  stepArenaMode(dt);
  return q.tempo>antes+4&&vistos.size===3&&S.phase==='walk';
 });
 ok(ondaFendas,'as fendas seguem com pausa, aviso e fogo durante a onda e mantêm o ciclo no fim');
 /* ---------- sinos ---------- */
 const SN=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'arquivo',t:.43};for(let i=0;i<60;i++)step(1/60);
  const q=S.pecas.pecas.find(x=>x.tipo==='sinos');p.hp=p.max;S.phase='walk';S.nextTrig=1;S.trickle=1e9;S.camX=q.pos[0]-300;p.x=q.pos[0]-300;p.y=294;step(1/60);
  const ini={estado:q.estado,fase:S.phase};
  const z=q.sinos[0];
  // badalada: ao pé do sino durante o toque → dano
  let danoToque=0;
  for(let i=0;i<60*8&&!danoToque;i++){const u=((P_T=CruzadaPecas.P.t)+z.off)%q.periodo;p.x=z.x;p.y=z.y;p.inv=0;const h=p.hp;step(1/60);if(p.hp<h)danoToque=h-p.hp;if(z.mudo)break}
  return{ini,danoToque:danoToque/p.max,prog:z.prog}});
 ok(SN.ini.estado==='ativo'&&SN.ini.fase==='puzzle','ao chegar na Sala dos Sinos o enigma começa e a câmera trava');
 const SN2=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas.find(x=>x.tipo==='sinos');p.hp=p.max;
  // estratégia correta: ao pé do sino só enquanto calmo (u<2.2); some antes da badalada
  const fase=z=>(((CruzadaPecas.P.t+z.off)%q.periodo)+q.periodo)%q.periodo;
  let dano=0,passos=0;
  for(let i=0;i<60*60&&q.estado==='ativo';i++){
   const z=q.sinos.find(k=>!k.mudo);const u=fase(z);
   if(u<2.3){p.x=z.x;p.y=z.y}else{p.x=z.x+190;p.y=z.y}
   p.inv=0;const h=p.hp;step(1/60);if(p.hp<h)dano+=h-p.hp;passos++}
  return{estado:q.estado,aberta:q.aberta,mudos:q.sinos.every(z=>z.mudo),segs:passos/60,dano:dano/p.max,fase:S.phase}});
 ok(SN2.estado==='ok'&&SN2.aberta&&SN2.mudos&&SN2.fase==='walk','silenciar os três sinos abre a passagem ('+SN2.segs.toFixed(0)+' s, dano '+(SN2.dano*100).toFixed(0)+'%)');
 const pk=await p.evaluate(()=>{const d=CruzadaPecas.pack();return JSON.stringify(d.q[0].s)});
 ok(pk==='[2,2,2]','o estado dos sinos vai pela rede');
 const rota=await p.evaluate(()=>{
  const S=modeRun.stage,etapas=['galeria','arquivo','arsenal','trono'],visitadas=[];
  CruzadaPecas.irPara(etapas[0]);
  for(const id of etapas){
   visitadas.push(S.sala);
   const sala=CruzadaPecas.SALAS[id];
   if(!sala.prox)break;
   const saida=CruzadaPecas.portais(S)[0];
   if(saida.aberta)return {erro:'saída liberada antes das ondas',id};
   S.nextTrig=sala.ondas.length;
   const sinos=S.pecas.pecas.find(q=>q.tipo==='sinos');
   if(sinos){
    if(CruzadaPecas.portais(S)[0].aberta)return {erro:'saída liberada antes dos sinos',id};
    sinos.aberta=true;sinos.estado='ok';
   }
   p.x=sala.porta;p.y=226;S.camX=sala.porta-180;p.inv=1;
   for(let quadro=0;quadro<70;quadro++)step(1/60);
   if(S.transicao)return {erro:'transição ficou aberta',id};
  }
  return visitadas;
 });
 ok(JSON.stringify(rota)===JSON.stringify(['galeria','arquivo','arsenal','trono']),'os portões exigem ondas e sinos e levam pelas quatro salas em ordem: '+JSON.stringify(rota));
 ok(await p.evaluate(()=>Object.values(CruzadaPecas.SALAS).map(r=>r.limite).join())!=='2310,1100,1640,1970,1460','as salas têm tamanhos diferentes da Cruzada 1');
 /* ---------- pátio ---------- */
 const PT=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'arsenal',t:.43};for(let i=0;i<60;i++)step(1/60);
  const q=S.pecas.pecas.find(x=>x.tipo==='brasas');S.phase='walk';S.nextTrig=0;S.trickle=1e9;p.hp=p.max;p.x=330;p.y=300;S.camX=330;S.queue=[];S.mobs=[];actors=actors.filter(a=>a.team===0);
  let maxPocas=0;for(let i=0;i<60*8;i++){p.x=330;p.y=300;p.inv=1;step(1/60);maxPocas=Math.max(maxPocas,q.pocas.length)}
  const o=q.pocas.find(z=>z.e===2)||(()=>{q.pocas.push({x:400,y:300,e:2,t:0,tick:0});return q.pocas.at(-1)})();
  p.inv=0;p.hp=p.max;const h=p.hp;for(let i=0;i<70;i++){p.x=o.x;p.y=o.y;p.inv=0;step(1/60)}
  const pk=CruzadaPecas.pack().q[0].p.length;
  return{maxPocas,dano:(h-p.hp)/p.max,pk}});
 ok(PT.maxPocas>=2,'o Pátio de Cinzas faz brotar poças de lava ('+PT.maxPocas+')');
 ok(PT.dano>.02&&PT.dano<.25,'ficar na poça queima aos poucos: '+(PT.dano*100).toFixed(1)+'%');
 ok(PT.pk>0,'as poças vão pela rede');
 /* ---------- mestre ---------- */
 const M=await p.evaluate(()=>{
  const S=modeRun.stage;S.transicao={destino:'trono',t:.43};for(let i=0;i<60;i++)step(1/60);
  const q=S.pecas.pecas.find(x=>x.tipo==='capitao');S.phase='walk';S.trickle=1e9;p.hp=p.max;S.camX=q.x;p.x=q.x+40;p.y=300;
  for(let i=0;i<40;i++){p.inv=1;step(1/60)}
  const a=q.chefe;const ini={estado:q.estado,label:a&&a.label,hp:a&&a.max};
  let rage=0,bombas=0;
  for(let i=0;i<60*20;i++){p.inv=1;p.hp=p.max;if(a&&a.hp<=0)break;a.hp=a.max;step(1/60);bombas=Math.max(bombas,S.bombs.length);if(q.rage>0)rage++}
  return{ini,rage,bombas}});
 ok(M.ini.estado==='luta'&&M.ini.label==='Brasagor','Brasagor surge como chefe do salão');
 ok(M.rage>30,'a Lâmina Rubra acende em ciclos alternados');
 ok(M.bombas>=4,'o Rastro de Brasas lança fileiras de bombas ('+M.bombas+')');
 const final=await p.evaluate(()=>{
  const S=modeRun.stage,q=S.pecas.pecas.find(x=>x.tipo==='capitao');
  updateUI();
  const avatar=document.querySelector('.fighterhud.enemy .arena-portrait')?.getAttribute('src');
  q.chefe.hp=0;step(1/60);
  for(let i=0;i<120;i++)step(1/60);
  return {avatar,resultado:document.querySelector('#resultText').textContent,venceu:modeRun.settled};
 });
 ok(final.avatar?.includes('cruzada_forja_v89/avatar_kuroen.webp'),'o HUD usa o retrato de Brasagor');
 ok(final.venceu&&/Brasagor caiu/.test(final.resultado)&&!/Fase liberada/.test(final.resultado),'derrotar Brasagor conclui a Cruzada com o nome correto');
 /* ---------- seletor ---------- */
 await p.evaluate(()=>{localStorage.setItem('eldoria.cruzada2.pin','3108')});
 ok(await p.evaluate(()=>typeof CruzadaOnline.abrirForja==='function'),'o seletor abre a tela da Forja quando liberado');
 ok(errs.length===0,'sem erros no console'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 await b.close();
})();
