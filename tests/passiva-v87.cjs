// Árvore de passivas (v87): regras de pontos, efeitos na luta, exclusão da Ranqueada e botão escondido até liberar.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
async function abre(b,q){
 const p=await (await b.newContext({viewport:{width:915,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:1})).newPage();
 p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push('console: '+m.text())});
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
 await p.goto('http://localhost:8000/index.html?allheroes=1&semsala=1'+q);await p.waitForTimeout(900);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
 await p.evaluate(()=>{const b=document.querySelector('[data-tut-go]');if(b){let e=b;while(e.parentElement&&getComputedStyle(e).position!=='fixed')e=e.parentElement;e.style.display='none'}});
 return p;
}
(async()=>{
 const b=await chromium.launch();
 /* ---------- botão escondido sem a liberação ---------- */
 let p=await abre(b,'&passiva=0');
 await p.evaluate(()=>{showScreen('library')});await p.waitForTimeout(300);await p.evaluate(()=>openChampionDetails(3));await p.waitForTimeout(500);
 ok(await p.evaluate(()=>!document.querySelector('.pv87-slot')&&PassivaV87.LIBERADA===false),'com ?passiva=0 o botão de passivas NÃO existe');
 /* ---------- dados ---------- */
 const D=await p.evaluate(()=>{const P=PassivaV87;const nomes=[];let ok3=true;for(let h=0;h<10;h++)for(const c of P.ORDEM){const n=P.noFinal(h,c);if(!n){ok3=false;continue}nomes.push(n.n)}
  return{n:nomes.length,uni:new Set(nomes).size,ok3,opc:P.ORDEM.every(c=>P.CAMINHOS[c].passos.map(s=>s.length).join()==='1,2,3,3')}});
 ok(D.n===30&&D.uni===30&&D.ok3,'são 30 nós finais, um exclusivo por caminho de cada um dos 10 heróis');
 ok(D.opc,'3 caminhos × 4 degraus com 1, 2, 3 e 3 opções (9 por caminho) + final');
 /* ---------- regras de pontos ---------- */
 const R=await p.evaluate(()=>{const P=PassivaV87;const out={};account.heroLv={};account.passiva={};
  out.p1=P.pontos(3);
  out.nao=P.escolher(3,'f','a');                         // nível 1: 1 ponto
  out.sem=P.escolher(3,'f','a');                         // sem ponto
  account.heroLv[3]={lv:10,xp:0};
  out.liv10=P.livres(3);
  out.pula=P.escolher(3,'m','k');                        // não pode pular para o final
  P.escolher(3,'m','a');P.escolher(3,'m','b');P.escolher(3,'m','c');out.degrau4=P.escolher(3,'m','a');
  out.letraRuim=P.escolher(3,'f','c');                   // o 2º degrau só tem 2 opções
  out.finalOk=P.escolher(3,'m','k');                     // gasta 2
  out.gasto=P.gasto(3);out.liv=P.livres(3);
  out.f1=P.escolher(3,'f','a');P.escolher(3,'f','a');P.escolher(3,'f','a');   // f já tinha 1: 1+3 = 4 pontos em f
  out.finalF=P.escolher(3,'f','k');                      // sem pontos para o final (precisaria de 2)
  out.finalF2=P.escolher(3,'x','a');                     // sem pontos
  out.liv0=P.livres(3);
  P.desfazer(3,'f');out.livDes=P.livres(3);
  account.heroLv[3]={lv:4,xp:0};P.limpa(3);out.apos=P.gasto(3)<=4;   // nível menor tira o excesso
  P.restaurar(3);out.zero=P.gasto(3);return out});
 ok(R.p1===1&&R.nao===true&&R.sem===false,'nível 1 = 1 ponto; sem ponto não escolhe');
 ok(R.liv10===9&&R.pula===false&&R.degrau4===true&&R.letraRuim===false&&R.finalOk===true&&R.gasto===7&&R.liv===3,'nível 10 = 10 pontos (1 já gasto); o final só vem depois dos 4 degraus, custa 2, e o 2º degrau só tem 2 opções');
 ok(R.f1===true&&R.finalF===false&&R.finalF2===false&&R.liv0===0&&R.livDes===1,'gasta os 10 pontos, não passa disso, desfazer devolve');
 ok(R.apos&&R.zero===0,'baixar de nível tira o excesso; restaurar é grátis e zera tudo');
 /* ---------- na luta (casual) ---------- */
 const E=await p.evaluate(()=>{const P=PassivaV87;account.heroLv={3:{lv:10,xp:0}};account.passiva={3:{f:'aaa',m:'aba',x:''}};
  matchMode='1v1';battleActivity='casual';account.activeChampion=3;selected=[...CHAMPIONS[3].kit];start();
  const a=p,s=a.v3stats||{};return{pv:!!a.pv,hp:a.max,atk:s.atk,crit:s.crit,spd:s.spd,t:P.total(3)}});
 const baseHp=Math.round(1000*(1+.05*9*.4)),T=E.t;   // no PvP o nível pesa 0,4
 ok(E.pv&&Math.abs(E.hp-Math.round(baseHp*(1+T.hp)))<2&&E.hp>baseHp,'no Casual: nível 10 + passivas aumentam a vida ('+E.hp+' > '+baseHp+')');
 ok(Math.abs(E.atk-(1+.04*9*.4)*(1+T.atk))<1e-6&&E.atk>1.14,'ataque = nível × passiva');
 const troca=await p.evaluate(()=>{
  const stats=p.v3stats,passivas=p.pv;
  V3Modes.resetFighter(p,{keepHp:false});
  const round=p.v3stats===stats&&p.pv===passivas&&p.hp===stats.hp;
  V3Modes.special='kof';
  V3Modes.swapHero(p,0,1000);
  const semHeranca=!p.pv&&!p.v3stats&&p.max===1000&&reworkState(p).value===35;
  V3Modes.swapHero(p,3,1000);
  return {round,semHeranca,novas:!!p.pv&&p.max===stats.hp};
 });
 ok(troca.round,'rodadas preservam os atributos e as passivas do mesmo campeão');
 ok(troca.semHeranca&&troca.novas,'trocar de campeão no Trio inicializa o recurso e aplica apenas a progressão do campeão que entrou');
 /* ---------- Ranqueada não leva nada ---------- */
 const L=await p.evaluate(()=>{battleActivity='league';matchMode='1v1';start();const r={nulo:!p.v3stats&&!p.pv,max:p.max};battleActivity='casual';return r});
 ok(L.nulo&&L.max<=1000,'na Ranqueada (liga) nem nível nem passivas valem');
 /* ---------- efeitos ---------- */
 const F=await p.evaluate(()=>{
  const P=PassivaV87;account.heroLv={3:{lv:10,xp:0}};const out={};Math.random=()=>.5;   // sem sorteio (crítico, esquiva) nas comparações
  const prep=pas=>{account.passiva={3:pas};battleActivity='casual';matchMode='1v1';account.activeChampion=3;selected=[...CHAMPIONS[3].kit];start();state='fight';p.inv=0;b.inv=0;p.guard=false;b.guard=false;p.dodgeTime=0;b.dodgeTime=0;b.v3stats=null;b.pv=null;if(p.v3stats)p.v3stats.crit=0};   // sem crítico aleatório nas comparações
  const dano=(t,o,n)=>{const h=t.hp;hit(t,n,o,0,0);return h-t.hp};
  // dano base (sem passiva ofensiva) x com Caçador de Feridos
  prep({f:'',m:'',x:''});const base=dano(b,p,100);
  prep({f:'aab',m:'',x:''});b.hp=b.max*.2;   // 3º degrau, opção b = Caçador de Feridos
  const ex=dano(b,p,100);
  out.base=base;out.ex=ex;
  // roubo de vida (Sede)
  prep({f:'aaa',m:'',x:''});p.hp=p.max*.5;   // 3º degrau, opção a = Sede
  const h0=p.hp;dano(b,p,200);out.ls=p.hp-h0;
  // regen + recarga pelo step
  prep({f:'',m:'aac',x:'abaa'});p.hp=p.max*.5;p.cd[p.kit[0]]=5;const hp1=p.hp;for(let i=0;i<60;i++)step(1/60);out.reg=p.hp-hp1;out.cd=5-p.cd[p.kit[0]];
  // renasce (final Muralha do Guardião Solar, caminho m tem os 3 degraus + final)
  prep({f:'',m:'aaaak',x:''});const T=P.total(3);out.temRenasce=T.renasce;p.hp=50;hit(p,5000,b,0,0);out.vivo=p.hp>0;out.hpR=p.hp;out.dbg=[T.renasce,p.pv&&p.pv.renasce];out.max=p.max;p.inv=0;hit(p,5000,b,0,0);out.morreu2=p.hp<=0;
  return out});
 ok(F.ex>F.base*1.05,'Caçador de Feridos: mais dano em rival com pouca vida ('+F.base.toFixed(1)+' → '+F.ex.toFixed(1)+')');
 ok(F.ls>3,'Sede devolve vida pelo dano causado ('+F.ls.toFixed(1)+')');
 ok(F.reg>1.2&&F.cd>1.04,'regeneração e recarga rápida funcionam no passo ('+F.reg.toFixed(1)+' vida, recarga '+F.cd.toFixed(2)+' s por 1 s)');
 ok(F.temRenasce>0&&F.vivo&&F.hpR>=F.max*.19&&F.morreu2,'final Renasce: sobrevive ao golpe fatal UMA vez e morre no segundo');
 /* ---------- bots: nível, passivas distribuídas e item ---------- */
 const BT=await p.evaluate(()=>{
  const P=PassivaV87;let invalidas=0,sobra=0,tot=0;
  for(let lv=1;lv<=10;lv++)for(let k=0;k<100;k++){
   const r=P.buildBot(lv);const cp=JSON.stringify(r);account.heroLv={3:{lv:10,xp:0}};account.passiva={3:{...r}};
   const l=P.limpa(3);
   const gasto=[...'fmx'].reduce((t,c)=>t+[...r[c]].reduce((u,_,i)=>u+(i===P.NP?2:1),0),0);
   // limpa() corta o que excede os pontos do nível: aqui o nível é 10, então só testa estrutura; os pontos são conferidos abaixo
   if(JSON.stringify(l)!==cp)invalidas++;
   if(gasto>lv)invalidas++;if(gasto<lv&&lv-gasto>1)sobra++;tot++;
  }
  return{invalidas,sobra,tot}});
 ok(BT.invalidas===0,'as builds dos bots são sempre válidas e não passam dos pontos do nível ('+BT.tot+' builds)');
 ok(BT.sobra===0,'os bots gastam (quase) todos os pontos: no máximo 1 sobra');
 const BL=await p.evaluate(()=>{
  account.heroLv={3:{lv:7,xp:0}};account.passiva={3:{f:'aaaak',m:'',x:''}};matchMode='1v1';battleActivity='casual';account.activeChampion=3;selected=[...CHAMPIONS[3].kit];start();
  state='fight';for(let i=0;i<30;i++)step(1/60);
  return{pv:!!b.pv,hp:b.max,item:!!b.item,hpP:p.max}});
 ok(BL.pv&&BL.hp>1000&&BL.item,'rival bot (1×1 casual) joga com nível, passivas e item equipado ('+BL.hp+' de vida, item '+BL.item+')');
 const BS=await p.evaluate(()=>{
  const out={};account.heroLv={3:{lv:7,xp:0}};account.passiva={};ArcadeAPI.setSave({sel:'zorvath',team:'duo'});ArcadeAPI.startStage();
  state='fight';count=0;for(let i=0;i<30;i++)step(1/60);
  const ali=actors.find(a=>a!==p&&a.team===0);out.ali={tem:!!ali,pv:!!(ali&&ali.pv),hp:ali&&ali.max,item:!!(ali&&ali.item)};return out});
 ok(BS.ali.tem&&BS.ali.hp>1000&&BS.ali.item,'aliado bot da Cruzada também vem com nível, passivas e item ('+BS.ali.hp+' de vida)');
 ok(p.errs.length===0,'sem erro no console: '+p.errs.join(' | '));
 /* ---------- com a liberação aparece e funciona ---------- */
 const q=await abre(b,'');
 await q.evaluate(()=>{showScreen('library');account.heroLv={3:{lv:6,xp:0}};account.passiva={};saveAccount()});await q.waitForTimeout(300);
 await q.evaluate(()=>openChampionDetails(3));await q.waitForTimeout(600);
 ok(await q.evaluate(()=>!!document.querySelector('.pv87-slot')),'liberada: o botão aparece na tela do campeão');
 await q.click('.pv87-slot');await q.waitForTimeout(300);
 ok(await q.evaluate(()=>document.querySelectorAll('.pv87-no').length===30&&document.querySelector('.pv87-pts em').textContent==='6'),'a tela mostra 3 caminhos × (3 degraus de 3 + final) e 6 pontos');
 const aprende=async(c,i,l)=>{await q.click(`[data-pv-c="${c}"][data-pv-i="${i}"][data-pv-l="${l}"]`);await q.click('[data-pv="aprender"]')};
 for(const [i,l] of [[0,'a'],[1,'b'],[2,'c'],[3,'a']])await aprende('m',i,l);
 await q.waitForTimeout(100);
 ok(await q.evaluate(()=>PassivaV87.reg(3).m==='abca'&&document.querySelector('.pv87-pts em').textContent==='2'),'clicar nas opções gasta pontos (2 restantes)');
 await aprende('m',4,'k');
 ok(await q.evaluate(()=>PassivaV87.reg(3).m==='abcak'&&document.querySelector('.pv87-pts em').textContent==='0'),'o final custa 2 pontos');
 await q.screenshot({path:'/tmp/passiva.png'});
 await q.click('[data-pv="reset"]');
 ok(await q.evaluate(()=>PassivaV87.gasto(3)===0&&document.querySelector('.pv87-pts em').textContent==='6'),'Restaurar tudo devolve os pontos');
 await q.setViewportSize({width:480,height:270});
 ok(await q.evaluate(()=>{const grid=document.querySelector('.pv87-cols');return grid.scrollWidth<=grid.clientWidth}),'em 480 × 270, as três colunas cabem na tela');
 const e2=q.errs.filter(x=>!/404/.test(x));ok(e2.length===0,'tela sem erro (404 de ícone ainda sem arte é esperado): '+e2.join(' | '));
 await b.close();
})();
