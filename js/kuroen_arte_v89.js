'use strict';
/*
 * Kuroen, o Incandescente — arte pintada (ChatGPT) no motor genérico de chefes da Caçada, no lugar do pixel art.
 * Folhas em assets/chefes_v78/kuroen/: formaN_A (movimento, 6x3), formaN_B (golpes, 6x3), formaN_C (poderes, 4x6).
 * Forma 1: células de 256 (pés em y≈238, centro em x≈119). Formas 2 e 3: células de 320 (pés y≈299/300, centro x≈145/150).
 * A forma vem da vida: 100–70% forma 1, 70–35% forma 2, abaixo disso forma 3 (só visual; a fúria do motor continua aos 50%).
 * Os poderes do motor usam poses genéricas (s0..s5) que variam por tipo de ataque; por isso o quadro sai do PODER ativo (R.act.id).
 */
(function(){
if(typeof BossSprite==='undefined'||typeof BOSS_LOOKS==='undefined')return;
const LOOK=BOSS_LOOKS.kuroen,DIR='assets/chefes_v78/kuroen/';
const GEO={1:{cel:256,ax:119,ay:238,k:.86},2:{cel:320,ax:145,ay:299,k:.78},3:{cel:320,ax:150,ay:300,k:.76}};
const imgs={},cache=new Map();
const carregar=(f,s)=>{const k=f+s;return imgs[k]||(imgs[k]=window.lazyImage?window.lazyImage(DIR+'forma'+f+'_'+s+'.webp'):Object.assign(new Image(),{src:DIR+'forma'+f+'_'+s+'.webp'}))};
const st={form:1,act:null,tf:null,vis:1};
const TF=1.4;   // duração da transformação (s)
// [folha, linha, coluna inicial, nº de quadros]
const BASE={idle:['A',0,0,4],walk:['A',1,0,4],guard:['A',0,4,2],hit:['A',1,4,2],dodge:['A',2,0,1],tired:['A',2,1,2],dead:['A',2,3,1]};
const PODER={ // poder → [folha, linha, quadros, mapa pose.i→quadro]
 s0:['B',2,4,[0,1,2,3]],
 s1:['C',0,4,[0,1,2,3]],
 s2:['C',1,3,[0,1,2,2]],
 s3:['C',2,4,[0,1,2,3,3]],
 s4:['C',3,3,[0,1,2,2]],
 s5:['C',4,4,[0,1,2,3,3]],
 fury:['C',5,4,[0,1,2,3]]
};
function onde(name,i,side){
 if(st.tf&&name!=='dead'){const e=(typeof clock==='number'?clock:0)-st.tf.t0;return['C',5,0,4,Math.max(0,Math.min(3,Math.floor(e/TF*4)))]}
 if(name==='punch')return['B',side?1:0,0,6,Math.max(0,Math.min(5,i))];
 if(BASE[name]){const[f,r,c,n]=BASE[name];return[f,r,c,n,i%n]}
 if(/^s\d$/.test(name)||name==='power'){
  const p=PODER[st.act]||PODER.fury,m=p[3];
  return[p[0],p[1],0,p[2],m[Math.max(0,Math.min(m.length-1,i))]];
 }
 return null;
}
function frame(form,name,i,side){
 const w=onde(name,i,side)||['A',0,0,4,i%4];
 const[folha,row,c0,n,k]=w;
 let f=form;const im0=carregar(f,folha);
 if(!im0.complete||!im0.naturalWidth){f=1}
 const im=carregar(f,folha);if(!im.complete||!im.naturalWidth)return null;
 const g=GEO[f],col=c0+Math.min(n-1,k),key=f+folha+row+'|'+col;
 let c=cache.get(key);
 if(!c){c=document.createElement('canvas');c.width=c.height=g.cel;
  const x=c.getContext('2d');if(f!==form)try{x.filter=form===2?'saturate(1.2) brightness(1.1)':'saturate(1.3) brightness(1.25) hue-rotate(10deg)'}catch{}
  x.drawImage(im,col*g.cel,row*g.cel,g.cel,g.cel,0,0,g.cel,g.cel);cache.set(key,c)}
 return{c,g};
}
const prevPaint=BossSprite.paint;
BossSprite.paint=function(g,look,name,i,o={}){
 if(look!==LOOK)return prevPaint.apply(this,arguments);
 const fr=frame(st.vis,name,i,o.side?1:0);
 if(!fr)return prevPaint.apply(this,arguments);
 const{x=0,y=0,scale=2.3,flip=false,alpha=1}=o,s=fr.g.k*(scale/2.3);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.globalAlpha*=alpha;g.translate(x,y);if(flip)g.scale(-1,1);
 if(o.filter)g.filter=o.filter;
 g.drawImage(fr.c,-fr.g.ax*s,-fr.g.ay*s,fr.g.cel*s,fr.g.cel*s);g.restore();
};
// forma e poder ativo, atualizados a cada desenho do chefe
const prevGuardian=drawGuardian;
drawGuardian=function(a){
 if(a&&a.gb&&a.gb.def&&a.gb.def.look===LOOK){
  const R=a.gb,r=a.max?a.hp/a.max:1,f=r>.7?1:r>.35?2:3,agora=typeof clock==='number'?clock:0;
  st.act=R.act?R.act.id:null;
  if(st.tf&&agora-st.tf.t0>=TF)st.tf=null;
  if(!st.tf&&f>st.form&&a.hp>0&&!R.dying){
   // virou de forma: grita cercado de chamas (pose "liberar poder"), fica imune e parado por ~1,4s; a forma nova aparece no pico do clarão
   st.tf={t0:agora,from:st.form,to:f,x:a.x,y:a.y};st.form=f;
   R.act=null;R.tele=[];R.beam=null;R.cannon=null;R.nova=null;R.rest=Math.max(R.rest||0,TF+.2);a.inv=Math.max(a.inv||0,TF);R.glow=1;
   try{toast(f===2?'Kuroen está incandescente!':'Kuroen liberou a Forma Final!')}catch{}
   try{combatImpact(2);combatSound('crit',1.4)}catch{}
  }else if(!st.tf)st.form=f;
  st.vis=st.tf&&agora-st.tf.t0<TF*.45?st.tf.from:st.form;
  R.shown=st.form;
 }
 return prevGuardian.apply(this,arguments);
};

/* ---------- efeitos pintados (efeitos/*.webp, 6 colunas x quadros de 320) no lugar dos desenhos por código ---------- */
const EFX={},C=320;
const efx=n=>EFX[n]||(EFX[n]=Object.assign(new Image(),{src:DIR+'efeitos/'+n+'.webp?v=1'}));
for(const n of ['disco','raio','supernova','poder'])efx(n);
const okEfx=n=>{const i=efx(n);return i.complete&&i.naturalWidth>0};
function q(g,n,row,col,cx,cy,lado,ax=.5,ay=.5){if(!okEfx(n))return false;g.drawImage(efx(n),col*C,row*C,C,C,cx-lado*ax,cy-lado*ay,lado,lado);return true}
const rd=()=>{try{return modeRun&&(modeRun.gb||modeRun.hunt)}catch{return null}};
let ultNova=null,boom=null;
const prevDepth=integratedDepth;
integratedDepth=function(){
 const list=prevDepth.apply(this,arguments),R=rd();
 if(!R||!R.def||R.def.look!==LOOK||!okEfx('disco')||!okEfx('raio')||!okEfx('supernova')||!okEfx('poder'))return list;
 const out=list.filter(e=>e.kind!=='boss-proj'&&e.kind!=='boss-beam'&&e.kind!=='boss-nova');
 // projéteis: o kit do Kuroen só tem lâminas, então todas viram o disco de brasa girando com rastro
 for(const o of R.proj)out.push({kind:'boss-proj',y:o.y,priority:3,paint(){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.translate(o.x,o.y);ctx.rotate(Math.atan2(o.vy,o.vx));
  q(ctx,'disco',1,Math.floor(clock*18)%6,0,0,o.r*8.5,.78,.5);ctx.restore()}});
 // Lança de Magma: orbe de carga + feixe em tiles + impacto
 const A=R.a;
 if(R.cannon){const c=R.cannon;out.push({kind:'boss-cannon',y:A.y+30,priority:4,paint(){ctx.save();ctx.globalCompositeOperation='lighter';
  q(ctx,'raio',0,Math.floor(clock*14)%6,A.x+Math.cos(c.a)*52,A.y-34+Math.sin(c.a)*20,50+Math.min(1,c.k||0)*100);ctx.restore()}})}
 if(R.beam){const B=R.beam;out.push({kind:'boss-beam',y:99999,priority:6,paint(){
  const k=B.t/B.dur,fade=k>.6?1-(k-.6)/.4:1,len=Math.hypot(B.ex-B.x,B.ey-B.y),H=B.w*3,fr=Math.floor(clock*16)%6;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;ctx.translate(B.x,B.y);ctx.rotate(B.a);
  ctx.save();ctx.beginPath();ctx.rect(0,-H,len,H*2);ctx.clip();const off=(clock*600)%H;
  for(let x=-off;x<len;x+=H)q(ctx,'raio',1,fr,x,0,H,0,.5);ctx.restore();ctx.restore();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;q(ctx,'raio',2,Math.min(5,Math.floor(k*6)),B.ex,B.ey,B.w*8);ctx.restore()}})}
 // Meteoro da Forja: esfera de carga, queda em cometa e explosão
 const N=R.nova;
 if(N){ultNova={x:N.x,y:N.y,r:R.def.skills.find(s=>s.k.kind==='nova').k.r,fall:N.fall};if(N.fall>=.9)ultNova.cai=true;
  out.push({kind:'boss-nova',y:99997,priority:5,paint(){
   const sx=A.x,sy=A.y-78,x=sx+(N.x-sx)*N.fall,y=sy+(N.y-sy)*N.fall,rr=N.sphere*(1+.04*Math.sin(clock*30));
   ctx.save();ctx.globalCompositeOperation='lighter';
   if(N.fall>0){const an=Math.atan2(N.y-sy,N.x-sx);ctx.translate(x,y);ctx.rotate(an);q(ctx,'supernova',1,Math.floor(clock*16)%6,0,0,Math.max(150,rr*5),.76,.5)}
   else q(ctx,'supernova',0,Math.floor(clock*12)%6,x,y,Math.max(30,rr*4.6));
   ctx.restore()}});
 }else if(ultNova){if(ultNova.cai)boom={x:ultNova.x,y:ultNova.y,r:ultNova.r,t0:clock};ultNova=null}
 if(boom){const e=clock-boom.t0;if(e>.7)boom=null;else{const b=boom;out.push({kind:'boss-boom',y:99996,priority:5,paint(){ctx.save();ctx.globalCompositeOperation='lighter';
  q(ctx,'supernova',2,Math.min(5,Math.floor(e/.7*6)),b.x,b.y,b.r*1.9);ctx.restore()}})}}
 // marcas no chão: Marca de Brasa (selo) e onda da Explosão Incandescente
 for(const t of R.tele){
  if(t.kind==='meteor'){const k=Math.min(1,t.t/t.dur);out.push({kind:'boss-seal',y:t.y-1,priority:0,paint(){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.55*k;
   q(ctx,'poder',2,Math.floor(clock*10)%6,t.x,t.y,t.r*2.5);ctx.restore()}})}
  if(t.kind==='ring'){const k=Math.min(1,t.t/t.dur);out.push({kind:'boss-wave',y:99994,priority:4,paint(){ctx.save();ctx.globalCompositeOperation='lighter';
   q(ctx,'poder',0,Math.min(5,Math.floor(k*6)),t.x,t.y,t.r*2.3);ctx.restore()}})}
 }
 if(st.tf){const T=st.tf,e=clock-T.t0,k=Math.min(1,e/TF);out.push({kind:'boss-transform',y:99993,priority:5,paint(){
  const x=R.a.x,y=R.a.y;ctx.save();ctx.globalCompositeOperation='lighter';
  q(ctx,'poder',0,Math.min(5,Math.floor(k*6)),x,y-20,120+k*420);
  q(ctx,'poder',1,Math.floor(clock*14)%6,x,y-30,200+60*Math.sin(clock*12));
  const fl=Math.max(0,1-Math.abs(k-.45)/.25);if(fl>0){ctx.globalAlpha=fl*.55;ctx.fillStyle='#fff3d0';ctx.fillRect(x-900,y-700,1800,1400)}
  ctx.restore()}})}
 for(const z of R.zones){const on=z.t>=z.delay,k=Math.min(1,z.t/Math.max(.1,z.delay));out.push({kind:'boss-seal',y:z.y-1,priority:0,paint(){ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=on?Math.min(1,(z.delay+z.dur-z.t)/.6):.3+.5*k;q(ctx,'poder',2,Math.floor(clock*10)%6,z.x,z.y,z.r*2.6);ctx.restore()}})}
 return out.sort((a,b)=>a.y-b.y||(a.priority||0)-(b.priority||0)||(a.serial||0)-(b.serial||0));
};
window.KuroenArte={st,frame,GEO,efx:{q,ok:okEfx}};
})();
