// Cada skill do Zorvath isolada: acerta de perto, erra de longe, termina no tempo, respeita guarda/esquiva, pilar bloqueia o raio, Supernova interrompível.
const {chromium}=require('playwright');
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:844,height:390}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8000/index.html?allheroes=1&semcarga=1&semsala=1');await pg.waitForTimeout(900);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('input','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1500);
 const R=await pg.evaluate(async()=>{
  window.__sim=1000;performance.now=()=>window.__sim;window.requestAnimationFrame=()=>0;
  let sd=11;Math.random=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296};
  account.activeChampion=0;selected=[...CHAMPIONS[0].kit];HuntAPI.launch({team:'solo'});state='fight';count=0;
  const H=modeRun.hunt,A=H.a;const out={},prob=[];
  const tick=()=>{window.__sim+=1000/60;combatHitStop=0;combatShake=0;step(1/60)};
  // joga a luta "limpa": jogador sem IA, parado; chefe começa a skill pedida
  // cada tentativa é uma luta NOVA (nada vaza entre testes); depois da skill o chefe não encadeia outra
  const rodar=(skill,form,dist,{guard=false,inv=0,seg=6,pillar=null}={})=>{
   HuntAPI.launch({team:'solo'});state='fight';count=0;
   const H=modeRun.hunt,A=H.a;
   H.form=form;H.shown=form;if(form===2)A.hp=A.max*.6;if(form===3)A.hp=A.max*.3;
   p.hp=p.max=100000;p.inv=inv;p.root=0;p.slow=0;A.x=150;A.y=330;p.x=150+dist;p.y=330;p.a=Math.PI;pillars=pillar?[{x:150+dist/2,y:300,r:28}]:[];
   const oh0=hit;if(guard){hit=function(t,n,o){if(t===p){p.guard=true;p.guardPerfect=0;p.st=100;p.a=Math.PI}return oh0.apply(this,arguments)}}   // guarda de frente no instante do golpe
   for(const k of Object.keys(H.cds))H.cds[k]=0;
   H.rest=-1;H.next=skill;H.aggro=p;H.aggroAt=1e9;
   const hp0=p.hp;let inicio=null,fim=null,hitT=null,terminouEm=null;
   for(let i=0;i<60*seg;i++){p.x=150+dist;p.y=330;if(inv)p.inv=Math.max(p.inv,1);if(pillar&&pillars.length!==1)pillars=[{x:150+dist/2,y:300,r:28}];
    if(fim!==null){H.rest=999;H.next=null}
    window.__sim+=1000/60;combatHitStop=0;combatShake=0;step(1/60);const t=i/60;
    if(H.act&&H.act.id===skill&&inicio===null)inicio=t;
    if(inicio!==null&&!H.act&&fim===null){fim=t;terminouEm=t}
    if(p.hp<hp0&&hitT===null)hitT=t;
    if(fim!==null&&t>fim+1.3)break;
   }
   const r={dano:Math.round(hp0-p.hp),inicio,dur:fim!=null&&inicio!=null?+(fim-inicio).toFixed(2):null,hit:hitT,H,A};
   hit=oh0;defendHeld=false;return r;
  };
  const D={perto:110,medio:230,longe:450,muitoLonge:700};
  // --- por skill/forma: dano por distância ---
  const matriz={};
  for(const [sk,forms] of [['basic',[1,2,3]],['s0',[1,2,3]],['s1',[1,2,3]],['s2',[1,2,3]],['s3',[2,3]],['s4',[2,3]],['s5',[3]]]){
   for(const f of forms){const o={};for(const [dn,d] of Object.entries(D)){{const r=rodar(sk,f,d,{seg:sk==='s5'?9:6});delete r.H;delete r.A;o[dn]=r}}matriz[sk+'/f'+f]=o}
  }
  out.matriz=matriz;
  // --- esperado: acerta no alcance, não acerta longe demais; termina ---
  const quer=(sk,f,dn,deve,motivo)=>{const r=matriz[sk+'/f'+f][dn];if(r.inicio===null)prob.push(`${sk}/f${f}@${dn}: a skill NÃO iniciou`);else if(r.dur===null)prob.push(`${sk}/f${f}@${dn}: a skill NÃO terminou em 5 s`);else if(deve&&r.dano<=0)prob.push(`${sk}/f${f}@${dn}: devia acertar (${motivo}) e não acertou`);else if(!deve&&r.dano>0)prob.push(`${sk}/f${f}@${dn}: acertou mas devia errar (${motivo}) dano ${r.dano}`)};
  for(const f of [1,2,3]){quer('basic',f,'perto',true,'combo');quer('basic',f,'longe',false,'longe');
   quer('s0',f,'perto',true,'chicote 125');quer('s0',f,'longe',false,'chicote');
   quer('s2',f,'perto',true,'psíquica (sem esquivar)');quer('s2',f,'longe',true,'psíquica prende quem não sai');
   quer('s1',f,'medio',true,'disco');quer('s1',f,'longe',true,'disco longe (alcance até ~540)')}
  for(const f of [2,3]){quer('s3',f,'medio',true,'raio');quer('s3',f,'longe',true,'raio');
   quer('s4',f,'perto',true,'explosão 210');quer('s4',f,'longe',false,'explosão');}
  quer('s5',3,'perto',true,'supernova (jogador parado)');quer('s5',3,'longe',true,'supernova segue o jogador');
  // --- guarda: reduz dano / esquiva (inv) anula ---
  const g=rodar('s0',1,110,{guard:true}),ng=rodar('s0',1,110);out.guarda={com:g.dano,sem:ng.dano};
  if(!(g.dano<ng.dano))prob.push(`guarda não reduziu o dano do chicote (${g.dano} vs ${ng.dano})`);
  const iv=rodar('s0',1,110,{inv:3});out.inv=iv.dano;if(iv.dano>0)prob.push(`jogador invulnerável tomou ${iv.dano}`);
  // --- pilar bloqueia o raio ---
  const sem=rodar('s3',2,400,{}),com=rodar('s3',2,400,{pillar:true});out.pilar={sem:sem.dano,com:com.dano};
  if(!(sem.dano>0&&com.dano<sem.dano))prob.push(`pilar não bloqueou o raio (sem ${sem.dano}, com ${com.dano})`);
  // --- Supernova interrompida por muito dano ---
  {const r=rodar('s5',3,300,{seg:0.01});const H2=r.H,A2=r.A;H2.form=3;H2.shown=3;H2.act=null;H2.nova=null;H2.rest=-1;H2.next='s5';let inter=false;
   for(let i=0;i<60*8;i++){p.x=500;p.y=330;window.__sim+=1000/60;combatHitStop=0;step(1/60);if(H2.act&&H2.act.id==='s5'&&H2.act.t>1.2&&!inter){A2.hp-=430;inter=true}
    if(inter&&H2.exh>0){out.supernovaInterrompida=true;break}}
   if(!out.supernovaInterrompida)prob.push('Supernova NÃO foi interrompida com 430 de dano na carga');else if(!(H2.exh>2))prob.push('Supernova interrompida mas o chefe não ficou exausto')}
  // --- formas: 70% e 35% ---
  {HuntAPI.launch({team:'solo'});state='fight';count=0;const H3=modeRun.hunt,A3=H3.a;p.hp=p.max=100000;p.x=900;p.y=330;const t3=()=>{window.__sim+=1000/60;combatHitStop=0;step(1/60)};
   for(let i=0;i<30;i++)t3();A3.hp=A3.max*.69;for(let i=0;i<150;i++)t3();const f2=H3.form;A3.hp=A3.max*.34;for(let i=0;i<150;i++)t3();const f3=H3.form;A3.hp=A3.max*.01;for(let i=0;i<150;i++)t3();out.formas=[f2,f3,H3.form];
   if(f2!==2||f3!==3||H3.form>3)prob.push(`formas fora do esperado: ${f2},${f3},${H3.form}`)}
  // --- morte do chefe ---
  {HuntAPI.launch({team:'solo'});state='fight';count=0;const H4=modeRun.hunt,A4=H4.a;p.hp=p.max=100000;p.x=900;A4.hp=0;let acabou=false;for(let i=0;i<60*4;i++){window.__sim+=1000/60;combatHitStop=0;step(1/60);if(modeRun.settled){acabou=true;break}}out.mortePara=acabou;if(!acabou)prob.push('o chefe morreu mas a luta não terminou')}
  out.prob=prob;return out});
 for(const [k,o] of Object.entries(R.matriz)){console.log(k.padEnd(9),Object.entries(o).map(([d,r])=>`${d}:${r.dano}${r.dur!=null?'('+r.dur+'s)':'(!)'}`).join('  '))}
 console.log('guarda',JSON.stringify(R.guarda),'| invulnerável',R.inv,'| pilar',JSON.stringify(R.pilar),'| supernova interrompida',R.supernovaInterrompida,'| formas',JSON.stringify(R.formas),'| morte encerra',R.mortePara);
 console.log('PROBLEMAS',R.prob.length);R.prob.forEach(x=>console.log(' -',x));console.log('ERROS JS',errs.length,errs.slice(0,3));
 await br.close()})();
