'use strict';
/* Teclado numérico (lado direito) funciona como a fileira de números: Numpad1–6 viram Digit1–6.
 * Registrado antes dos outros ouvintes de teclado para repassar o evento já convertido. */
(function(){
 const MAPA={};for(let i=0;i<=9;i++)MAPA['Numpad'+i]='Digit'+i;
 function repassa(e){
  const d=MAPA[e.code];if(!d||e.isTrusted===false)return;
  e.stopImmediatePropagation();e.preventDefault();
  const alvo=e.target||document;
  alvo.dispatchEvent(new KeyboardEvent(e.type,{code:d,key:String(d.slice(5)),repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true}));
 }
 addEventListener('keydown',repassa,true);addEventListener('keyup',repassa,true);
})();
