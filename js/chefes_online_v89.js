'use strict';
/*
 * Caçada ONLINE com os chefes do motor genérico (Kuroen): o servidor roda o chefe (js/chefes_motor.js) e manda o estado visível a cada
 * quadro (HuntAPI.pack); cada tela só desenha o que chega (HuntAPI.applyServer), sem regras locais (R.guest). O Zorvath continua no
 * pack/apply próprio de js/cacada_dia.js; aqui só entra quando o chefe da luta é do motor genérico (modeRun.gb).
 */
(function(){
if(typeof HuntAPI==='undefined')return;
const rr=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const gb=()=>{try{return modeRun&&modeRun.gb}catch{return null}};
const prevPack=HuntAPI.pack,prevApply=HuntAPI.applyServer;
function mechPlano(m){const o={};for(const k of Object.keys(m||{})){const v=m[k];if(typeof v==='number')o[k]=r2(v);else if(typeof v==='string'||typeof v==='boolean')o[k]=v}return o}
HuntAPI.pack=function(){
 const R=gb();if(!R)return prevPack.apply(this,arguments);
 return{g:1,ph:R.phase,ex:r2(R.exh),gl:r2(R.glow),fc:r2(R.face),wk:r2(R.walk),dy:r2(R.dying||0),sh:r2(R.shield||0),
  ac:R.act?R.act.id:null,po:R.pose?{name:R.pose.name,i:R.pose.i,side:R.pose.side||0}:null,
  bf:R.buff?{t:r2(R.buff.t),spd:R.buff.spd,dmg:R.buff.dmg}:null,mech:mechPlano(R.mech),
  te:R.tele.map(t=>({x:rr(t.x),y:rr(t.y),r:Math.round(t.r),r0:t.r0?Math.round(t.r0):0,t:r2(t.t),dur:t.dur,color:t.color,kind:t.kind,a:t.a?r2(t.a):0,len:t.len?Math.round(t.len):0,w:t.w||0})),
  pr:R.proj.map(o=>({x:rr(o.x),y:rr(o.y),vx:Math.round(o.vx),vy:Math.round(o.vy),r:o.r,color:o.color,color2:o.color2,shape:o.shape,t:r2(o.t)})),
  zo:R.zones.map(z=>({x:rr(z.x),y:rr(z.y),r:z.r,t:r2(z.t),delay:z.delay,dur:z.dur,color:z.color,kind:z.kind})),
  be:R.beam?{x:rr(R.beam.x),y:rr(R.beam.y),a:r2(R.beam.a),ex:rr(R.beam.ex),ey:rr(R.beam.ey),w:R.beam.w,t:r2(R.beam.t),dur:R.beam.dur}:null,
  ca:R.cannon?{a:r2(R.cannon.a),k:r2(R.cannon.k||0),locked:!!R.cannon.locked,w:R.cannon.w}:null,
  no:R.nova?{x:rr(R.nova.x),y:rr(R.nova.y),r:Math.round(R.nova.r),k:r2(R.nova.k||0),locked:!!R.nova.locked,sphere:R.nova.sphere,fall:r2(R.nova.fall||0)}:null,
  gh:R.ghosts.map(g=>({x:rr(g.x),y:rr(g.y),life:r2(g.life),max:g.max,face:r2(g.face||0)})),
  dc:R.decoys.map(c=>({x:rr(c.x),y:rr(c.y),r:c.r,face:r2(c.face||0)}))};
};
HuntAPI.applyServer=function(h){
 const R=gb();if(!R||!h||!h.g)return prevApply.apply(this,arguments);
 R.guest=true;R.phase=h.ph;R.exh=h.ex;R.glow=Math.max(R.glow,h.gl);R.face=h.fc;R.walk=h.wk;R.dying=h.dy;R.shield=h.sh;
 R.act=h.ac?{id:h.ac,t:0}:null;R.pose=h.po;R.buff=h.bf;Object.assign(R.mech,h.mech);
 R.tele=h.te;R.proj=h.pr;R.zones=h.zo;R.beam=h.be;R.cannon=h.ca;R.nova=h.no;R.ghosts=h.gh;R.decoys=h.dc;
};
// quem só recebe: o chefe não decide nada localmente
const prevStep=stepArenaMode;
stepArenaMode=function(dt){
 const R=gb();
 if(R&&R.guest){modeRun.elapsed+=dt;R.glow=Math.max(0,R.glow-dt*2.2);return}
 return prevStep.apply(this,arguments);
};
const prevAI=guardianAI;
guardianAI=function(dt,a){if(a&&a.gb&&a.gb.guest)return;return prevAI.apply(this,arguments)};
})();
