/* Aviso de ponto de passiva: quando algum campeão tem ponto livre, aparece um "+" no avatar do perfil, no botão Campeões,
   flutuando em cima do herói da tela inicial, e na tela do campeão (apontando o botão "Passivas"). */
(function(){
 const P=()=>window.PassivaV87;
 if(!P()||!P().LIBERADA)return;
 const livre=h=>{try{return P().livres(h)>0}catch{return false}};
 const atual=()=>{try{return currentChampion().id}catch{return null}};
 const algum=()=>{try{return Object.keys(CHAMPIONS).some(h=>livre(+h))}catch{return false}};
 const abrirHeroi=h=>{try{openChampionDetails(h);setTimeout(()=>{const b=document.querySelector('#heroDetail .pv87-slot');if(b)b.click()},260)}catch(e){console.error(e)}};
 function poe(pai,cls,html,on){let e=pai.querySelector(':scope>.'+cls.split(' ')[0]);if(on){if(!e){e=document.createElement(cls.startsWith('pva-hero')?'button':'i');e.className=cls;e.innerHTML=html;if(e.tagName==='BUTTON')e.type='button';pai.appendChild(e)}}else if(e)e.remove()}
 let ocupado=false;
 function sync(){
  if(ocupado)return;ocupado=true;
  try{
   const h=atual(),meu=h!=null&&livre(h),tem=algum();
      const lib=document.querySelector('#homeScreen [data-nav="library"]');if(lib)poe(lib,'pva-plus','+',tem);
      document.querySelectorAll('.hero-card[data-hero-open]').forEach(c=>{const nm=c.querySelector('.hero-card-copy strong');if(!nm)return;const on=livre(+c.dataset.heroOpen);let e=nm.querySelector(':scope>.pva-card');if(on&&!e){e=document.createElement('i');e.className='pva-plus pva-card';e.textContent='+';nm.appendChild(e)}else if(!on&&e)e.remove()});
   const det=document.getElementById('heroDetail');
   if(det){const id=+(det.querySelector('.hero-detail-head b')?.textContent)-1;const on=livre(id),st=det.querySelector('.hero-stage'),sl=det.querySelector('.pv87-slot');
    if(sl)sl.classList.remove('pva-pulse')}
  }catch{}
  ocupado=false;
 }
 let raf=0;const agenda=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;sync()})};
 new MutationObserver(agenda).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('click',e=>{
  const b=e.target.closest('.pva-hero-plus');if(!b)return;e.preventDefault();e.stopPropagation();
  const det=b.closest('#heroDetail');if(det){det.querySelector('.pv87-slot')?.click();return}
  const h=atual();if(h!=null)abrirHeroi(h);
 },true);
 setInterval(agenda,1500);agenda();
 window.PassivaAviso={sync};
})();
