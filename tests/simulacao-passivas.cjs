// Equilíbrio de nível e passivas: duelos espelho (mesmo campeão nos dois lados, IA difícil nos dois) em que só o lado "p" recebe nível/passivas.
// Taxa de vitória 50% = sem vantagem. O lado com nível/passivas alterna entre p e b. Mede também a vida restante (com − sem). Os duelos usam sementes fixas (resultado repetível).
// uso: node tests/simulacao-passivas.cjs <modo> [lutas por herói] [heróis, ex. 0,3,5]
//   modos: base (controle) · nivel · opcoes · finais · combos
const {chromium}=require('playwright');
const MODO=process.argv[2]||'nivel',N=+process.argv[3]||4,HS=(process.argv[4]||'0,1,2,3,4,5,6,7,8,9').split(',').map(Number);
(async()=>{const br=await chromium.launch();const pg=await (await br.newContext({viewport:{width:844,height:390}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8000/index.html?allheroes=1&semcarga=1&semsala=1');await pg.waitForTimeout(800);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('input','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1400);
 const t0=Date.now();
 const res=await pg.evaluate(async({MODO,N,HS})=>{
  window.BOT_SIM_P=true;
  const P=PassivaV87;
  // lista de configurações: {nome, lvP, regP, lvB, regB}
  const vazio={f:'',m:'',x:''};
  const cfgs=[];
  if(MODO==='base')cfgs.push({nome:'controle (ninguém)',lvP:1,regP:vazio,lvB:1,regB:vazio});
  if(MODO==='nivel')for(const lv of [1,3,5,7,10])cfgs.push({nome:'nível '+lv+' × nível 1',lvP:lv,regP:vazio,lvB:1,regB:vazio});
  if(MODO==='opcoes'){
   cfgs.push({nome:'nível 10 sem passiva (controle)',lvP:10,regP:vazio,lvB:10,regB:vazio});
   for(const c of ['f','m','x'])for(let st=0;st<P.NP;st++)for(const L of 'abc'.slice(0,P.OPC[st])){
    let s='';for(let i=0;i<P.NP;i++)s+=(i===st?L:'a');   // o degrau st recebe a opção L; os outros ficam em 'a'
    cfgs.push({nome:`${c}: degrau ${st+1} opção ${L}  (${P.CAMINHOS[c].passos[st]['abc'.indexOf(L)][0]})`,lvP:10,regP:{...vazio,[c]:s},lvB:10,regB:vazio});
   }
  }
  if(MODO==='finais')for(const c of ['f','m','x']){
   cfgs.push({nome:'caminho completo de '+P.CAMINHOS[c].n+' (4 degraus + final = 6 pts)',lvP:10,regP:{...vazio,[c]:'aaaak'},lvB:10,regB:vazio});
   cfgs.push({nome:'só os 4 degraus de '+P.CAMINHOS[c].n+' (4 pts, sem final)',lvP:10,regP:{...vazio,[c]:'aaaa'},lvB:10,regB:vazio});
  }
  if(MODO==='combos')for(const [a,c] of [['f','m'],['f','x'],['m','x'],['m','f'],['x','f'],['x','m']])cfgs.push({nome:`10 pts: ${P.CAMINHOS[a].n} completo + 4 degraus de ${P.CAMINHOS[c].n}`,lvP:10,regP:{...vazio,[a]:'aaaak',[c]:'aaaa'},lvB:10,regB:vazio});
  const out=[];
  for(const cf of cfgs){
   const porHeroi={};let W=0,Ls=0,D=0,dif=0,n=0;
   for(const h of HS){
    let w=0,m=0;
    for(let k=0;k<N;k++){
     let seed=1000+h*131+k*7919;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
     matchMode='1v1';battleActivity='casual';account.heroLv={};account.passiva={};start();window.requestAnimationFrame=()=>0;
     V3Modes.swapHero(b,h,1000);V3Modes.swapHero(p,h,1000);b.skin=h;p.skin=h;
     p.v3stats=null;p.pv=null;b.v3stats=null;b.pv=null;
     const bufP=k%2===0;   // o lado com nível/passivas alterna a cada luta (cancela a vantagem de lado)
     P.aplicaEm(p,bufP?cf.lvP:cf.lvB,bufP?cf.regP:cf.regB,P.NIVEL_PVP);P.aplicaEm(b,bufP?cf.lvB:cf.lvP,bufP?cf.regB:cf.regP,P.NIVEL_PVP);
     state='fight';count=0;time=120;let steps=0;
     while(state==='fight'&&time>0&&p.hp>0&&b.hp>0&&steps<7300){ai(1/60,p);ai(1/60,b);step(1/60);steps++}
     const hp=(bufP?p:b).hp/(bufP?p:b).max,hb=(bufP?b:p).hp/(bufP?b:p).max;
     if(Math.abs(hp-hb)<1e-4){D++;m+=.5}else if(hp>hb){W++;w++;m++}else{Ls++}
     dif+=hp-hb;n++;
    }
    porHeroi[h]=w
   }
   out.push({nome:cf.nome,W,L:Ls,D,n,taxa:Math.round(1000*(W+D/2)/n)/10,dif:Math.round(1000*dif/n)/10,porHeroi});
  }
  return out},{MODO,N,HS});
 console.log('modo',MODO,'· heróis',HS.join(),'· lutas por herói',N);
 console.log('configuração'.padEnd(62),'vit  der emp   taxa   vida(com-sem)');
 for(const o of res)console.log(o.nome.padEnd(62),String(o.W).padStart(3),String(o.L).padStart(4),String(o.D).padStart(3),String(o.taxa).padStart(6)+'%',String(o.dif).padStart(8)+'%');
 console.log('tempo',Math.round((Date.now()-t0)/1000)+'s','erros:',errs.slice(0,2));await br.close()})();
