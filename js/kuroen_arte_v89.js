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
const st={form:1,act:null};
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
 const fr=frame(st.form,name,i,o.side?1:0);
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
  const r=a.max?a.hp/a.max:1;st.form=r>.7?1:r>.35?2:3;st.act=a.gb.act?a.gb.act.id:null;
  a.gb.shown=st.form;
 }
 return prevGuardian.apply(this,arguments);
};
window.KuroenArte={st,frame,GEO};
})();
