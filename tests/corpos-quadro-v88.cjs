// Desenho dos corpos pintados não quebra quando o quadro da animação vem inválido (NaN/fora da folha), como acontece em celular lento.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:844,height:390}})).newPage();
 await p.goto('http://localhost:8000/index.html?allheroes=1&semcarga=1');await p.waitForTimeout(800);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('input','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1500);
 const R=await p.evaluate(async()=>{
  matchMode='1v1';battleActivity='casual';start();window.requestAnimationFrame=()=>0;
  const cv=document.createElement('canvas');cv.width=cv.height=300;const g=cv.getContext('2d');const out={};
  const koAntes=window.v3KoFrame;
  for(let skin=0;skin<10;skin++){
   V3Modes.swapHero(p,skin,1000);let erros=0;
   const casos=[a=>{a.rwStride=NaN},a=>{a.gait=NaN;a.rwStride=undefined},a=>{a.hp=0;window.v3KoFrame=()=>NaN},a=>{a.hp=0;window.v3KoFrame=()=>999},a=>{a.moving=true;a.rwStride=-7},a=>{a.hitReact=NaN}];
   for(const caso of casos){
    const a={...p};caso(a);
    try{g.clearRect(0,0,300,300);rwPaintBody(g,a,72,NaN)}catch(e){erros++}
    try{g.clearRect(0,0,300,300);rwPaintBody(g,a,72,12345.6)}catch(e){erros++}
    window.v3KoFrame=koAntes;
   }
   out[skin]=erros;
  }
  return out});
 const ruins=Object.entries(R).filter(([k,v])=>v>0);
 ok(ruins.length===0,'nenhum dos 10 campeões quebra o desenho com quadro inválido '+(ruins.length?JSON.stringify(ruins):''));
 await b.close();
})();
