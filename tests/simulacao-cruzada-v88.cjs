// Equilíbrio da Cruzada do Zorvath: bot jogando a fase inteira (ondas, raios, prismas, piso rachado, Capitão).
// uso: node tests/simulacao-cruzada-v88.cjs <solo|duo> <nível 1-10> <atento|descuidado> [partidas por herói] [heróis, ex. 0,3,5]
// atento = desvia de raios e lajes marcadas; descuidado = anda reto sem olhar as armadilhas. Em ambos o puzzle é resolvido.
const {chromium}=require('playwright');
const TEAM=process.argv[2]||'solo',LV=+process.argv[3]||1,MODO=process.argv[4]||'atento',N=+process.argv[5]||2,HS=(process.argv[6]||'0,1,2,3,4,5,6,7,8,9').split(',').map(Number);
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:844,height:390},reducedMotion:'reduce'})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8000/index.html?allheroes=1&semsala=1&progoff=1'+(process.env.SEMPECAS?'&sempecas=1':''));await pg.waitForTimeout(800);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('input','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1500);
 const t0=Date.now();
 const res=await pg.evaluate(async({TEAM,LV,MODO,N,HS})=>{
  let seed=11;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  ArcadeAPI.setSave({team:TEAM,sel:'zorvath',cleared:{}});
  const out=[];
  for(const skin of HS)for(let n=0;n<N;n++){
   ArcadeAPI.startStage();window.requestAnimationFrame=()=>0;
   account.heroLv={};
   p.skin=skin;p.kit=[...CHAMPIONS[skin].kit];p.v3stats=null;p.pv=null;PassivaV87.aplicaEm(p,LV,{f:'',m:'',x:''},1);if(!p.v3stats){p.hp=p.max=1000}
   state='fight';count=0;
   const S=ArcadeAPI.S;let steps=0,minHp=1e9,dmg={ondas:0,armadilha:0,capitao:0,outro:0},capT=null,capHp0=null;
   const hp0=p.hp;
   const prevHit=hit;
   hit=function(t,n,o,k,an,id){const h=t.hp;const r=prevHit.apply(this,arguments);if(t===p){const d=Math.max(0,h-t.hp);const k2=(S.pecas&&o===S.pecas.dono)?'armadilha':o&&o.mob&&o.mob.chefe?'capitao':o&&o.mob?'ondas':'outro';dmg[k2]+=d;if(k2==='armadilha'&&d>0)(window.__dbg=window.__dbg||[]).push([Math.round(p.x),Math.round(p.y),Math.round(d),S.phase,Math.round(performance.now?0:0)])}return r};
   const pecas=()=>S.pecas&&S.pecas.pecas;
   const mover=(tx,ty,dt,sp=150)=>{const a=Math.atan2(ty-p.y,tx-p.x);move(p,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);p.a=a};
   const aliados=dt=>{for(const al of actors)if(al!==p&&al.team===0){const aa=Math.atan2(p.y-al.y,p.x-al.x);if(Math.hypot(p.x-al.x,p.y-al.y)>80)move(al,Math.cos(aa)*150*dt,Math.sin(aa)*150*dt)}};
   while(state==='fight'&&steps<60*ARENA_MODES.stage.seconds){
    const dt=1/60,ph=S.phase;
    if(TEAM==='duo')for(const al of actors)if(al!==p&&al.team===0)ai(dt,al);
    if(ph==='walk'){
     const sala=CruzadaPecas.SALAS[S.sala];
     const portas=CruzadaPecas.portais(S).filter(q=>q.aberta&&!q.feito);
     const porta=portas.find(q=>q.destino==='trono')||portas[0];
     const combate=sala.ondas[S.nextTrig];
     const cap=pecas()?.find(q=>q.tipo==='capitao');
     const puzzle=pecas()?.find(q=>q.tipo==='prismas');
     const nx=porta?.x??(combate?combate[0]+25:cap?cap.x+20:puzzle?puzzle.x-400:sala.altar);
     const ny=porta?CruzadaPecas.ENTRADA_Y:combate||cap||puzzle?p.y:CruzadaPecas.ALTAR_Y;
     const fd=p.hp<p.max*.9&&S.food.find(f=>f.x>p.x-60&&f.x<nx&&f.x>S.camX-S.viewW/2+40);
     let tx=fd&&fd.x<nx?fd.x:nx,ty=fd&&fd.x<nx?fd.y:ny;
     let bloqueia=false,fx=0,fy=0;
     if(MODO==='atento'&&pecas()){
      for(const q of pecas()){
       if(q.tipo==='lasers')for(const pl of q.pil){const e=pl.estado;if(e!=='ocioso'&&Math.abs(pl.x-(p.x+22))<38&&p.x<pl.x+10)bloqueia=true;if(e!=='ocioso'&&Math.abs(pl.x-p.x)<30&&p.x>pl.x-30){fx+=(p.x<pl.x?-1:1)}}
       if(q.tipo==='rachaduras')for(const l of q.lajes){if(!l.boom&&Math.hypot(l.x-p.x,(l.y-p.y)*1.4)<80){const dx=p.x-l.x,dy=p.y-l.y,d=Math.hypot(dx,dy)||1;fx+=dx/d*2;fy+=dy/d*2}}
      }
     }
     if(bloqueia&&!fx&&!fy){/* espera o pulso passar */}
     else if(fx||fy){move(p,fx*170*dt,fy*170*dt)}
     else mover(tx,ty,dt);
     aliados(dt);
    }else if(ph==='puzzle'){
     const q=pecas().find(x=>x.tipo==='prismas');
     if(q.estado==='entrada'&&q.idx<q.seq.length){const pl=q.pos[q.seq[q.idx]];mover(pl.x,pl.y,dt,170)}
     else mover(q.x-120,294,dt,120);
    }else if(S.food.length&&p.hp<p.max*.55&&ph!=='capitao'){const f=S.food[0];mover(f.x,f.y,dt)}
    else if(ph==='capitao'&&MODO==='atento'&&S.bombs.length){
     // desvia das marcas da chuva de cristais
     let fx=0,fy=0;for(const bm of S.bombs){const dx=p.x-bm.x,dy=p.y-bm.y,d=Math.hypot(dx,dy)||1;if(d<bm.r+30){fx+=dx/d;fy+=dy/d}}
     if(fx||fy)move(p,fx*170*dt,fy*170*dt);else ai(dt,p)
    }else if(ph==='fim'){/* aguardando o portão */}
    else ai(dt,p);
    step(dt);steps++;minHp=Math.min(minHp,p.hp);
    const cap=pecas()?.find(q=>q.tipo==='capitao');if(cap&&cap.estado==='luta'&&capT===null){capT=steps/60;capHp0=p.hp}
   }
   hit=prevHit;
   const venceu=/Fase conclu/.test((document.querySelector('#resultTitle')||{}).textContent||'');
   out.push({skin,venceu,t:Math.round(steps/60),minHp:Math.max(0,Math.round(100*minHp/hp0)),dmg:{ondas:Math.round(100*dmg.ondas/hp0),armadilha:Math.round(100*dmg.armadilha/hp0),capitao:Math.round(100*dmg.capitao/hp0)},capIn:capT===null?null:Math.round(capT),capHp:capHp0===null?null:Math.round(100*capHp0/hp0),fim:S.phase,titulo:((document.querySelector('#resultTitle')||{}).textContent||'').slice(0,20),px:Math.round(p.x),puz:S.sala+' '+S.selos});
   try{leave()}catch(e){}
  }
  return out},{TEAM,LV,MODO,N,HS});
 const v=res.filter(r=>r.venceu).length,med=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
 console.log(`${TEAM} · nível ${LV} · ${MODO} · ${res.length} partidas`);
 console.log(`vitórias ${v}/${res.length} (${Math.round(100*v/res.length)}%) · tempo médio ${med(res.map(r=>r.t))}s · vida mínima média ${med(res.map(r=>r.minHp))}%`);
 console.log(`dano médio sofrido (% da vida): ondas ${med(res.map(r=>r.dmg.ondas))} · armadilhas ${med(res.map(r=>r.dmg.armadilha))} · capitão ${med(res.map(r=>r.dmg.capitao))} · chegou ao capitão com ${med(res.filter(r=>r.capHp!=null).map(r=>r.capHp))}% da vida`);
 const porH={};for(const r of res){(porH[r.skin]=porH[r.skin]||[]).push(r.venceu?1:0)}
 if(process.env.FALHAS)console.log('FALHAS',JSON.stringify(res.filter(r=>!r.venceu).map(r=>[r.skin,r.t,r.fim,r.titulo,r.px,r.puz,r.minHp])));
 console.log('vitórias por herói:',Object.entries(porH).map(([k,a])=>k+':'+a.reduce((x,y)=>x+y,0)+'/'+a.length).join(' '));
 try{console.log('DBG',JSON.stringify(await pg.evaluate(()=>(window.__dbg||[]).slice(0,40))))}catch{}
 console.log('tempo real',Math.round((Date.now()-t0)/1000)+'s','erros:',errs.slice(0,2));await br.close()})();
