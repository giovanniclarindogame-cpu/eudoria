/* Aviso de dano (mobs e chefes): sombra avermelhada de borda suave, sem pontilhado nem contorno amarelo.
   A mancha cresce por dentro (k = 0..1) até o golpe cair. Desenha no ctx que for passado, na posição/rotação atuais. */
(function(){
 const TAU=Math.PI*2,pulso=()=>.5+.5*Math.sin(performance.now()/1000*14);
 const rgba=a=>'rgba(205,22,26,'+Math.max(0,Math.min(1,a)).toFixed(3)+')';
 function circ(c,x,y,r,k=1,r0=0,mult=1){
  if(!(r>1))return;const p=pulso(),s0=r0>0?Math.min(.95,r0/r):0;
  c.save();c.globalAlpha=1;
  let g=c.createRadialGradient(x,y,0,x,y,r);
  if(s0>0){g.addColorStop(0,rgba(0));g.addColorStop(s0,rgba(0))}
  g.addColorStop(Math.min(.99,s0+.0001),rgba((.16+.07*p)*mult));g.addColorStop(.8,rgba((.26+.08*p)*mult));g.addColorStop(1,rgba(0));
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  const rk=Math.max(0,r*k);
  if(rk>2){const h=Math.max(0,Math.min(1,r0/Math.max(1,rk)));g=c.createRadialGradient(x,y,0,x,y,rk);
   if(h>0){g.addColorStop(0,rgba(0));g.addColorStop(Math.min(.98,h),rgba(0))}
   g.addColorStop(Math.min(.99,h+.0001),rgba(.20*mult));g.addColorStop(.85,rgba(.34*mult));g.addColorStop(1,rgba(0));c.fillStyle=g;c.beginPath();c.arc(x,y,rk,0,TAU);c.fill()}
  c.restore();
 }
 // retângulo de x=0..len, y=-w/2..w/2 (use depois de translate/rotate): bordas laterais esmaecem; o preenchimento avança até a ponta
 function rect(c,len,w,k=1,mult=1){
  const p=pulso();c.save();c.globalAlpha=1;
  let g=c.createLinearGradient(0,-w/2,0,w/2);g.addColorStop(0,rgba(0));g.addColorStop(.22,rgba((.2+.06*p)*mult));g.addColorStop(.5,rgba((.28+.08*p)*mult));g.addColorStop(.78,rgba((.2+.06*p)*mult));g.addColorStop(1,rgba(0));
  c.fillStyle=g;c.fillRect(0,-w/2,len,w);
  const L=Math.max(0,len*k);if(L>2){g=c.createLinearGradient(0,-w/2,0,w/2);g.addColorStop(0,rgba(0));g.addColorStop(.25,rgba(.26*mult));g.addColorStop(.5,rgba(.4*mult));g.addColorStop(.75,rgba(.26*mult));g.addColorStop(1,rgba(0));c.fillStyle=g;c.fillRect(0,-w/2,L,w)}
  c.restore();
 }
 window.AvisoDano={circ,rect};
})();
