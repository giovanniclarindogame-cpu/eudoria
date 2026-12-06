/* Anti-explosão: nenhum golpe (nem soma de golpes numa janela curta) tira mais que uma fração da vida do chefe.
   Corta o exploit da ult do Gon (solo/dupla) e qualquer combo que "derrete" o chefe em 1–2 segundos. Vale p/ Zorvath e todos os chefes. */
(function(){
 const PER_HIT=.06,WIN_T=2.5,WIN_MAX=.12;
 const prev=hit;
 const now=()=>{try{if(modeRun&&typeof modeRun.elapsed==='number')return modeRun.elapsed}catch(e){}return Date.now()/1000};
 hit=function(t,n,owner,knock=0,angle=0,id){
  if(!t||!t.huntBoss||!(t.max>0)||!(n>0))return prev(t,n,owner,knock,angle,id);
  const mx=t.max,T=now(),L=t.__burst=(t.__burst||[]).filter(e=>T-e.t<WIN_T&&T>=e.t);
  let cap=mx*PER_HIT;
  const used=L.reduce((s,e)=>s+e.d,0);
  cap=Math.min(cap,Math.max(1,mx*WIN_MAX-used));
  cap/=Math.max(1,t.__burstR||1);   // multiplicadores internos (exaustão, domínio…) já entram na conta
  const n2=Math.min(n,cap),before=t.hp,ok=prev(t,n2,owner,knock,angle,id);
  const d=Math.max(0,before-t.hp);if(d>0){L.push({t:T,d});if(n2>1)t.__burstR=Math.min(2,d/n2)}
  if(n2<n&&ok&&typeof float==='function'&&(!t.__burstMsg||T-t.__burstMsg>1)){t.__burstMsg=T;try{float(t.x,t.y-70,'RESISTIU','#cfe0ff')}catch(e){}}
  return ok;
 };
})();
