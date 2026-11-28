// Simulação da Caçada: cada herói (IA difícil) contra o Zorvath, solo e dupla. Mede: erros de JS, travamentos do chefe, skills que nunca saem,
// dano impossível, vida inválida (NaN), estados presos (ação que não termina), chefe parado, vitórias/derrotas.
const {chromium}=require('playwright');
const NH=+process.argv[2]||10,SEEDS=+process.argv[3]||2;
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:844,height:390}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,150))});
 await pg.goto('http://localhost:8000/index.html?allheroes=1&semcarga=1&semsala=1');await pg.waitForTimeout(900);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('input','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1500);
 const t0=Date.now();
 const res=await pg.evaluate(async({NH,SEEDS})=>{
  window.BOT_SIM_P=true;window.__sim=1000;performance.now=()=>window.__sim;   // relógio da simulação: avança com os passos (a pausa da transformação usa tempo real)
  const out={lutas:[],skills:{},problemas:[],acoes:{}};
  let seed0=5;
  for(const equipe of ['solo','duo'])for(let h=0;h<NH;h++)for(let s=0;s<SEEDS;s++){
   let sd=1000+h*37+s*911+(equipe==='duo'?7:0);Math.random=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296};
   window.__huntTeam=equipe;
   account.activeChampion=h;selected=[...CHAMPIONS[h].kit];
   HuntAPI.launch({team:equipe});window.requestAnimationFrame=()=>0;
   state='fight';count=0;
   const R=modeRun&&modeRun.hunt;if(!R){out.problemas.push(`h${h} ${equipe}: caçada não iniciou`);continue}
   const usadas={},ult={};let passos=0,parado=0,ultPos=null,presoAct=0,lastAct=null,maxAct=0,nan=false,dmgTot=0,hp0=p.hp;
   const A=R.a;const seen=new Set();
   const oh=hit;hit=function(t,n,o){const h0=t&&t.hp;const r=oh.apply(this,arguments);if(o===A&&t&&h0>t.hp){const d=h0-t.hp;dmgTot+=d;if(d>900)out.problemas.push(`h${h} ${equipe}: golpe do chefe tirou ${Math.round(d)} de uma vez (${R.act&&R.act.id})`)}return r};
   const ctx0=R.act;
   // força o chefe a usar TODAS as skills da forma em ciclo, além da IA normal
   const forms=[1,2,3];const MAX=60*150;   // 150 s de luta
   while(passos<MAX&&state==='fight'&&modeRun&&!modeRun.settled){
    // a cada ~9 s empurra a forma para testar as 3 formas em cada luta
    if(passos===60*20&&R.form<2)A.hp=Math.min(A.hp,A.max*.66);
    if(passos===60*50&&R.form<3)A.hp=Math.min(A.hp,A.max*.33);
    // a cada 4 s força uma skill diferente do repertório da forma
    if(passos%240===120&&!R.act&&!R.dying){const pool=['s0','s1','s2'].concat(R.form>=2?['s3','s4']:[]).concat(R.form>=3?['s5']:[]);R.next=pool[(passos/240|0)%pool.length];R.cd=0}
    ai(1/60,p);for(const a of actors)if(a!==p&&a!==A&&a.team===0&&a.hp>0)ai(1/60,a);
    window.__sim+=1000/60;combatHitStop=0;combatShake=0;   // o laço de desenho (desligado aqui) é quem desfaz o hit-stop
    step(1/60);passos++;
    if(R.act){usadas[R.act.id]=(usadas[R.act.id]||0)+1;
     if(R.act.id===lastAct){presoAct++;if(presoAct>maxAct)maxAct=presoAct}else{presoAct=0;lastAct=R.act.id}
    }else{presoAct=0;lastAct=null}
    if(!Number.isFinite(A.hp)||!Number.isFinite(p.hp)||!Number.isFinite(A.x)||!Number.isFinite(A.y))nan=true;
    if(A.x<-50||A.x>W+50||A.y<-50||A.y>H+50)out.problemas.push(`h${h} ${equipe}: chefe fora da arena (${Math.round(A.x)},${Math.round(A.y)})`);
    if(!R.act&&!R.dying&&A.hp>0&&Math.hypot(A.x-(ultPos?ultPos.x:0),A.y-(ultPos?ultPos.y:0))<1)parado++;else parado=0;ultPos={x:A.x,y:A.y};
    if(parado>60*8){out.problemas.push(`h${h} ${equipe}: chefe PARADO por 8 s sem agir (forma ${R.form})`);parado=0}
    if(nan)break;
   }
   hit=oh;
   const aconts=Object.keys(usadas);
   out.lutas.push({h,equipe,form:R.form,venceu:!!(modeRun&&modeRun.settled&&A.hp<=0),tempo:Math.round(passos/60),hpBoss:Math.round(100*A.hp/A.max),hpHeroi:Math.round(100*p.hp/p.max),dano:Math.round(dmgTot),acts:aconts.join(','),maxAct:Math.round(maxAct/60*10)/10,nan});
   for(const k of aconts)out.acoes[k]=(out.acoes[k]||0)+1;
   if(nan)out.problemas.push(`h${h} ${equipe}: NaN em vida/posição`);
   if(maxAct>60*9)out.problemas.push(`h${h} ${equipe}: ação ${lastAct} durou ${Math.round(maxAct/60)} s (presa?)`);
   // sai da caçada
   try{if(modeRun)modeRun.settled=true;state='select'}catch{}
  }
  return out},{NH,SEEDS});
 console.log('tempo',Math.round((Date.now()-t0)/1000)+'s');
 console.log('LUTAS',res.lutas.length);
 for(const l of res.lutas)console.log(`h${l.h} ${l.equipe.padEnd(4)} forma ${l.form} ${l.venceu?'VENCEU ':'perdeu '} ${String(l.tempo).padStart(3)}s boss ${String(l.hpBoss).padStart(3)}% heroi ${String(l.hpHeroi).padStart(3)}% dano ${String(l.dano).padStart(5)} maxAct ${l.maxAct}s [${l.acts}]`);
 console.log('SKILLS usadas (nº de lutas):',JSON.stringify(res.acoes));
 console.log('PROBLEMAS',res.problemas.length);[...new Set(res.problemas)].slice(0,30).forEach(x=>console.log(' -',x));
 console.log('ERROS JS',errs.length);[...new Set(errs)].slice(0,8).forEach(x=>console.log(' -',x));
 await br.close()})();
