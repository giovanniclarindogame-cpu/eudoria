'use strict';
/*
 * Monstros, mini-chefes e chefes tratam os blocos e a muralha do Alquimista como inimigos:
 * quando um deles quer andar e fica preso encostado num bloco, passa a destruí-lo (dano periódico).
 * Os blocos mostram a barra de vida o tempo todo (js/alquimista_arte_v38.js).
 */
(function(){
if(typeof step!=='function'||typeof rwDamageConstruct!=='function')return;
const STALL=.28,HIT_EVERY=.65;
const memo=new WeakMap();
const prevStep=step;
step=function(dt){
 prevStep(dt);
 if(state!=='fight'||!dt)return;
 try{
  const blocks=objects.filter(o=>o.material&&o.hp>0&&o.life>0&&o.owner);
  if(!blocks.length)return;
  for(const a of actors){
   if(a.hp<=0||!(a.mob||a.hunt||a.gb)){continue}
   let m=memo.get(a);if(!m){m={x:a.x,y:a.y,stall:0,cd:0};memo.set(a,m)}
   const moved=Math.hypot(a.x-m.x,a.y-m.y);m.x=a.x;m.y=a.y;m.cd-=dt;
   const target=blocks.filter(o=>o.owner.team!==a.team&&Math.abs(a.x-o.x)<o.w/2+a.r+26&&Math.abs(a.y-o.y)<o.h/2+a.r+26).sort((u,v)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(a.x-v.x,a.y-v.y))[0];
   const foe=target&&opponents(a).filter(t=>t.hp>0).sort((u,v)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(a.x-v.x,a.y-v.y))[0];
   const between=foe&&Math.abs(Math.atan2(Math.sin(Math.atan2(target.y-a.y,target.x-a.x)-Math.atan2(foe.y-a.y,foe.x-a.x)),Math.cos(Math.atan2(target.y-a.y,target.x-a.x)-Math.atan2(foe.y-a.y,foe.x-a.x))))<1.1&&Math.hypot(foe.x-a.x,foe.y-a.y)>a.r+foe.r+30;   // o bloco está no caminho
   if(!target||!between||moved>25*dt){m.stall=Math.max(0,m.stall-dt*2);continue}
   m.stall+=dt;
   if(m.stall>=STALL&&m.cd<=0){
    m.cd=HIT_EVERY;
    const dmg=Math.max(18,(a.mob?.cfg?.dmg||a.gb?.def?.dmg||60)*.9);
    a.a=Math.atan2(target.y-a.y,target.x-a.x);
    if(rwDamageConstruct(target,dmg,a)){try{float(target.x,target.y-40,'-'+Math.round(dmg),'#ef9479')}catch{}}
   }
  }
 }catch(e){console.error('[Eldoria] blocos inimigos',e)}
};
})();
