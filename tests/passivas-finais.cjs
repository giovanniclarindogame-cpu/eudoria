// Compara cada final com a mesma rota de quatro nós comuns. Sem itens, bots ou críticos.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async()=>{
 const br=await chromium.launch();
 try{
  const pg=await br.newPage({viewport:{width:915,height:412}});
  const erros=[];
  pg.on('pageerror',e=>erros.push(e.message));
  const base=process.env.ELDORIA_TEST_BASE||'http://localhost:8000';
  await pg.goto(base+'/index.html?allheroes=1&semcarga=1&semsala=1');
  await pg.getByText('ENTRAR',{exact:true}).click();
  await pg.fill('#profileName','Finais');
  await pg.getByText('Continuar',{exact:true}).click();
  const casos=await pg.evaluate(()=>{
   const P=PassivaV87,saida=[];
   requestAnimationFrame=()=>0;
   Math.random=()=>.99;
   const criar=(h,c,ativo)=>{
    V3Modes.special=null;
    matchMode='1v1';battleActivity='training';arenaModeId=null;modeRun=null;
    account.heroLv={};account.passiva={};account.activeChampion=h;selected=[...CHAMPIONS[h].kit];
    start();state='fight';count=0;clock=10;
    V3Modes.swapHero(b,(h+1)%10,1e4);b.max=1e4;
    P.aplicaEm(p,10,{[c]:ativo?'aaaak':'aaaa'},P.NIVEL_PVP);
    ItensV85.equip(p,null);ItensV85.equip(b,null);
    p.x=340;p.y=300;b.x=410;b.y=300;p.a=0;b.a=Math.PI;
    p.inv=b.inv=0;b.root=999;objects=[];pillars=[];
    return p.kit;
   };
   const andar=n=>{for(let i=0;i<n;i++){combatHitStop=0;step(1/60)}};
   const golpe=(a,i,extra={})=>{
    const id=a.kit[i],s=skills[id];
    const q={id,slot:i,angle:0,age:0,snapshot:0,duration:s.duration,release:s.release,target:{x:b.x,y:b.y},...extra};
    rwRelease(a,q);
   };
   const dano=(t,fn)=>{const hp=t.hp;fn();return hp-t.hp};
   const caso=(h,c,fn,ver=(base,final)=>final>base)=>{
    const nome=P.noFinal(h,c).n,base=fn(criar(h,c,false)),final=fn(criar(h,c,true));
    saida.push({nome,base,final,ok:ver(base,final)});
   };
   const perto=(a,b)=>Math.abs(a-b)<.02;

   caso(0,'f',()=>{golpe(p,2,{v3perfect:true});return Reforged.effects.find(e=>e.kind==='concentrated-wave')?.width},(a,b)=>b-a===12);
   caso(0,'m',()=>{p.v3burst={t:clock};return [dano(p,()=>hit(p,60,b)),dano(p,()=>hit(p,60,b))]},(a,b)=>b[0]<a[0]&&b[1]===a[1]);
   caso(0,'x',K=>{p.rwCast={id:K[1],slot:1};const ki=reworkState(p);ki.value=20;hit(b,25,p,0,0,K[1]);hit(b,25,p,0,0,K[1]);return ki.value},(a,b)=>perto(b-a,12));

   caso(1,'f',K=>{p.v3back=clock+1;return hit(b,40,p,0,0,K[0])&&b.slow},(a,b)=>perto(b,1.2)&&a<b);
   caso(1,'m',K=>{cast(p,K[4],0);return p.v3readUntil-clock},(a,b)=>perto(a,.45)&&perto(b,.65));
   caso(1,'x',()=>{golpe(p,1);p.v3dashCD=3;V3API.kakashiSwap(p);V3API.kakashiSwap(p);return p.v3dashCD},(a,b)=>perto(a,3)&&perto(b,1.5));

   caso(2,'f',()=>{b.x=700;const x=p.x;golpe(p,0,{v3draw:true});return p.x-x},(a,b)=>perto(b-a,30));
   caso(2,'m',()=>{p.inv=.25;p.v3ronDash=clock;hit(p,45,b);return p.v3m||0},(a,b)=>a===0&&b===2);
   caso(2,'x',K=>{const s=reworkState(p);s.value=40;s.spiritForm=3;cast(p,K[2],0);return s.value},(a,b)=>b-a===10);

   caso(3,'f',K=>{originalBurn(b,p,2);hit(b,70,p,0,0,K[2]);return SolarV3.burnOf(b,p)?.stacks||0},(a,b)=>a===0&&b===1);
   caso(3,'m',()=>{golpe(p,3);andar(29);const r=SolarV3.TRAILS.at(-1);p.x=r.pts[0].x;p.y=r.pts[0].y;p.inv=0;return dano(p,()=>hit(p,60,b))},(a,b)=>b<a&&b>0);
   caso(3,'x',()=>{const s=reworkState(p);s.value=60;s.lastGain=clock-3;andar(2);return s.value},(a,b)=>a<60&&b===60);

   caso(4,'f',()=>{const proj=rwLaunch(p,2,0,430,210,80);proj.travel=50;b.x=proj.x+106;return dano(b,()=>EclipseV3.detonate(p))},(a,b)=>a===0&&b>0);
   caso(4,'m',()=>{V3API.doDash(p);return reworkState(p).v3BarrierT},(a,b)=>a===1.6&&b===2.4);
   caso(4,'x',()=>{const s=reworkState(p);s.barrierEnergy=100;golpe(p,1);return s.barrierEnergy},(a,b)=>b-a===35);

   caso(5,'f',K=>{p.rwCast={slot:0,v3level:3};hit(b,40,p,0,0,K[0]);return p.v3f?.n},(a,b)=>a===1&&b===3);
   caso(5,'m',()=>{rwBeginCharge(p,0,0);hit(p,72,b);return !!p.rwCast?.holding},(a,b)=>!a&&b);
   caso(5,'x',()=>{b.x=p.x+268;golpe(p,2);return p.v3hook!=null},(a,b)=>!a&&b);

   caso(6,'f',K=>{p.v3ric={b:1,t:clock};return dano(b,()=>hit(b,70,p,0,0,K[2]))});
   caso(6,'m',()=>{reworkState(p).value=100;const hp=p.hp;andar(6);return hp-p.hp},(a,b)=>b<a&&b>0);
   caso(6,'x',K=>{const s=reworkState(p);s.value=100;cast(p,K[5],0);return s.arm},(a,b)=>a===6&&b===3.5);

   caso(7,'f',()=>{golpe(p,2,{snapshot:40,spent:20});andar(25);return !!b.v3undertowFx},(a,b)=>!a&&b);
   caso(7,'m',()=>{p.v3reel={t:b,until:clock+.7};CorsarioV3.reel(p);return p.inv},(a,b)=>a===.12&&b===.35);
   caso(7,'x',K=>{hit(b,55,p,0,0,K[3]);return reworkState(p).value},(a,b)=>b-a===18);

   caso(8,'f',()=>{golpe(p,5,{snapshot:65});return CavaleiroV3.ULTS.at(-1).radius},(a,b)=>a===95&&b===122);
   caso(8,'m',K=>{reworkState(p).value=30;cast(p,K[1],0);return dano(p,()=>hit(p,60,b))},(a,b)=>b>0&&b<a);
   caso(8,'x',()=>{golpe(p,0);andar(1);return reworkState(p).comboTime},(a,b)=>b-a>.9);

   caso(9,'f',()=>{
    b.x=600;
    const bloco=rwCreateBlock(p,p.x+78,p.y);
    bloco.v3steel=true;b.x=530;b.y=p.y+98;
    golpe(p,0);const e=Reforged.projectiles.find(e=>e.owner===p&&e.slot===0);
    e.life=0;e.travel=30;
    b.x=e.x;b.y=e.y+105;
    return dano(b,()=>andar(1));
   },(a,b)=>a===0&&b>0);
   caso(9,'m',()=>{b.x=650;return rwCreateBlock(p,p.x+110,p.y,true,0)?.max},(a,b)=>b-a===120);
   caso(9,'x',()=>{b.x=650;const bloco=rwCreateBlock(p,p.x+78,p.y);andar(96);return !!bloco.v3steel},(a,b)=>!a&&b);

   const K=criar(4,'m',true),stats=p.v3stats;
   V3Modes.resetFighter(p,{keepHp:false});
   saida.push({nome:'Troca de round preserva o final',ok:P.temFinal(p,'m')&&p.v3stats===stats});
   V3Modes.swapHero(p,2,1000);
   saida.push({nome:'Troca de campeão limpa o final antigo',ok:!P.temFinal(p,'m')&&!p.pv});
   P.aplicaEm(p,5,{m:'aaaak'});
   saida.push({nome:'Final exige seis pontos',ok:!P.temFinal(p,'m')});
   const comuns=P.ORDEM.every(c=>P.CAMINHOS[c].passos.flat().length===9);
   saida.push({nome:'Os três caminhos preservam os nove nós comuns',ok:comuns&&K.length===6});
   return saida;
  });
  for(const c of casos)console.log(c.ok?'ok':'FALHOU',c.nome,JSON.stringify([c.base,c.final]));
  assert.deepEqual(casos.filter(c=>!c.ok),[]);
  assert.deepEqual(erros,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
