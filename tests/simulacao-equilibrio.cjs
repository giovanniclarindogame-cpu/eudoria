// Todos contra todos sem itens, com IA difícil e lados alternados.
// uso: node tests/simulacao-equilibrio.cjs [lutas por lado] [query extra, ex.: equilibrio=0] [semente]
const {chromium}=require('playwright');
const N=+process.argv[2]||1,Q=process.argv[3]||'',SEED=+process.argv[4]||11;
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:844,height:390}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8000/index.html?allheroes=1&semcarga=1'+(Q?'&'+Q:''));await pg.waitForTimeout(800);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('#profileName','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1400);
 const res=await pg.evaluate(({N,SEED})=>{
  window.BOT_SIM_P=true;
  // O placar não participa da simulação de dano, movimento ou decisões dos bots.
  updateUI=()=>{};
  window.requestAnimationFrame=()=>0;
  const ids=CHAMPIONS.map(c=>c.id), hardAI=ai;
  // step já chama a IA do rival. Simula o jogador nesse mesmo ponto, uma vez por passo.
  ai=function(dt,actor=b){if(actor===b)hardAI(dt,p);return hardAI(dt,actor)};
  const W={},L={},D={},ult1={};for(const h of ids){W[h]=L[h]=D[h]=0;ult1[h]=[]}
  for(const a of ids)for(const c of ids)if(a<c)for(let side=0;side<2;side++)for(let m=0;m<N;m++){
   let seed=(SEED+Math.imul(16777619,1+m+N*(side+2*(c+ids.length*a))))>>>0;
   Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   matchMode='1v1';battleActivity='casual';start();
   const A=side?b:p,B=side?p:b;
   for(const [actor,id] of [[A,a],[B,c]]){
    // resetFighter aplica regras de largada ao kit atual.
    actor.skin=id;actor.kit=[...CHAMPIONS[id].kit];V3Modes.swapHero(actor,id);
    ItensV85.equip(actor,null);
   }
   // Define o tempo, mas deixa o motor decidir o fim da luta.
   state='fight';count=0;time=120;let steps=0;const first={};
   const oc=cast,ob=rwBeginCharge;cast=function(x,id,mn){const r=oc(x,id,mn);if(r&&skills[id]?.ultimate&&first[x.skin]===undefined)first[x.skin]=steps/60;return r};
   rwBeginCharge=function(x,an,slot){const r=ob(x,an,slot);if(r&&slot===5&&first[x.skin]===undefined)first[x.skin]=steps/60;return r};
   while(state==='fight'&&time>0&&p.hp>0&&b.hp>0&&steps<7300){step(1/60);steps++}
   if(A.item||B.item)throw new Error('Item ativo durante a simulação');
   cast=oc;rwBeginCharge=ob;
   const ha=A.hp/A.max,hb=B.hp/B.max;
   if(Math.abs(ha-hb)<1e-4){D[a]++;D[c]++}else if(ha>hb){W[a]++;L[c]++}else{W[c]++;L[a]++}
   for(const h of [a,c])if(first[h]!==undefined)ult1[h].push(first[h]);
  }
  const out={};for(const h of ids){const n=W[h]+L[h]+D[h];out[h]={nome:CHAMPIONS[h].name,v:W[h],d:L[h],e:D[h],taxa:Math.round(100*W[h]/Math.max(1,n)),ult1:ult1[h].length?+(ult1[h].reduce((x,y)=>x+y,0)/ult1[h].length).toFixed(1):null,ultsLuta:+(ult1[h].length/Math.max(1,n)).toFixed(2)}}
  return out},{N,SEED});
 for(const h of Object.keys(res)){const o=res[h];console.log(String(h).padEnd(2),o.nome.padEnd(26),`vit ${String(o.v).padStart(2)} der ${String(o.d).padStart(2)} emp ${o.e} · taxa ${String(o.taxa).padStart(3)}% · 1ª ult aos ${o.ult1===null?'—':o.ult1+' s'} (soltou em ${Math.round(100*o.ultsLuta)}% das lutas)`)}
 await br.close();if(errs.length)throw new Error(errs.slice(0,3).join('\n'))})().catch(e=>{console.error(e);process.exit(1)});
