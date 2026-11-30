'use strict';
/*
 * Árvore de passivas (v87).
 *  - Cada campeão tem 1 ponto por nível (nível 10 = 10 pontos). Três caminhos genéricos: Fúria (ataque), Muralha (defesa) e Fluxo (ritmo).
 *  - Cada caminho tem 3 degraus com 3 opções (escolhe uma por degrau, custa 1 ponto) e termina num nó FINAL exclusivo do campeão (custa 2 pontos).
 *  - Vale em todos os modos, menos Ranqueada (e menos online, até o servidor guardar a progressão — etapa 2).
 *  - A tela da árvore está liberada (botão "Passivas" na tela do campeão); window.PASSIVA_LIBERADA=false ou ?passiva=0 esconde. Restaurar é grátis por enquanto.
 *  - account.passiva[heroi] = {f:'ac',m:'',x:'bk'}  (letras = opção escolhida em cada degrau; 'k' = nó final)
 */
(function(){
if(!window.COMBAT_V3||!window.V3API||typeof account==='undefined')return;
const LIBERADA=window.PASSIVA_LIBERADA!==false&&!/[?&]passiva=0/.test(location.search);   // liberada para todos; ?passiva=0 esconde (testes)
const {isHero}=V3API;
const MAX_LV=10,CUSTO_FINAL=2;
const NIVEL_PVP=.4;   // peso do nível quando o rival é outro jogador/bot nos modos que não são de campanha (simulação: nível 10 × nível 1 fazia 91% de vitórias)

/* ---------------- dados ---------------- */
// ef: hp,atk,def,spd (fração) · crit (soma) · critDmg (soma) · cdr (fração) · ls (roubo de vida) · exec (dano extra em rival <35% de vida) · regen (vida/s) · mp (energia/s)
const CAM0={
 f:{n:'Fúria',cor:'#ff7a5a',ic:'🔥',d:'Mais dano e ritmo de ataque.',passos:[
  [['Golpe Firme','+4% de ataque',{atk:.04}],['Olho Afiado','+3% de crítico',{crit:.03}],['Ímpeto','+3% de velocidade',{spd:.03}]],
  [['Sede','4% do dano vira vida',{ls:.04}],['Caçador de Feridos','+10% de dano em rival abaixo de 35% de vida',{exec:.10}],['Ritmo','+5% de recarga mais rápida',{cdr:.05}]],
  [['Ferocidade','+6% de ataque',{atk:.06}],['Golpe Brutal','Crítico +25% mais forte e +2% de chance',{critDmg:.25,crit:.02}],['Fôlego Vivo','3% do dano vira vida e +2% de velocidade',{ls:.03,spd:.02}]]]},
 m:{n:'Muralha',cor:'#6fb7ff',ic:'🛡️',d:'Mais vida e resistência.',passos:[
  [['Pele Dura','+5% de vida',{hp:.05}],['Guarda Firme','+4% de defesa',{def:.04}],['Vigor','Recupera 2 de vida por segundo',{regen:2}]],
  [['Couraça','+5% de defesa',{def:.05}],['Coração Forte','+7% de vida',{hp:.07}],['Cura Contínua','Recupera 3 de vida por segundo',{regen:3}]],
  [['Bastião','+5% de vida e +4% de defesa',{hp:.05,def:.04}],['Espinhos','Devolve 8% do dano que recebe',{revide:.08}],['Resistir','+3% de defesa e 2 de vida por segundo',{def:.03,regen:2}]]]},
 x:{n:'Fluxo',cor:'#7dffb0',ic:'🌀',d:'Habilidades mais frequentes e movimento.',passos:[
  [['Mente Clara','Energia volta 3 por segundo mais rápido',{mp:3}],['Passo Leve','+4% de velocidade',{spd:.04}],['Foco','+4% de recarga mais rápida',{cdr:.04}]],
  [['Corrente','+5% de recarga mais rápida',{cdr:.05}],['Reservas','Energia volta 4 por segundo mais rápido',{mp:4}],['Reflexo','+3% de velocidade e +2% de recarga',{spd:.03,cdr:.02}]],
  [['Maré Alta','+6% de recarga mais rápida',{cdr:.06}],['Torrente','Energia +3 por segundo e +3% de ataque',{mp:3,atk:.03}],['Vento Favorável','+4% de velocidade e +2% de crítico',{spd:.04,crit:.02}]]]}
};

/* Estrutura: 4 degraus com 1, 2, 3 e 3 opções (9 por caminho) e o nó final no 5º degrau. Escolhe-se uma opção por degrau. */
const OPC=[1,2,3,3],NP=OPC.length,CUSTO_PASSO=1;
const CAMINHOS={};
for(const c of Object.keys(CAM0)){
 const o=CAM0[c].passos,ic=(i,j)=>c+(i+1)+'abc'[j];   // arte dos ícones: c1a … c3c (a mesma dos 9 ícones de cada caminho)
 const mk=(i,j)=>[...o[i][j],ic(i,j)];
 CAMINHOS[c]={...CAM0[c],passos:[[mk(0,0)],[mk(0,1),mk(0,2)],[mk(1,0),mk(1,1),mk(1,2)],[mk(2,0),mk(2,1),mk(2,2)]]};
}
const letraOk=(i,l)=>i<NP?'abc'.slice(0,OPC[i]).includes(l)&&l!=='':l==='k';
const ORDEM=['f','m','x'];
const KEY={ // palavras-chave dos nós finais
 frenesi:{d:'Abaixo de 40% de vida causa +20% de dano.',ef:{frenesi:.2}},
 executor:{d:'+25% de dano em rival abaixo de 30% de vida.',ef:{exec2:.25}},
 renasce:{d:'Uma vez por luta, ao receber um golpe fatal fica com 20% de vida.',ef:{renasce:.2}},
 revide:{d:'Devolve 15% do dano que recebe.',ef:{revide:.15}},
 fluxo:{d:'Recarga das habilidades muito mais rápida e energia sobrando.',ef:{}}
};
// finais exclusivos: [nome do nó, palavra-chave, bônus fixo]
const BASE_F={atk:.08,crit:.04},BASE_M={hp:.10,def:.06},BASE_X={cdr:.10,spd:.03,mp:4};
const FINAIS={
 0:{f:['Fúria das Estrelas','frenesi'],m:['Núcleo Estelar','renasce'],x:['Maré Cósmica','fluxo']},
 1:{f:['Lâmina Silenciosa','executor'],m:['Véu das Brumas','revide'],x:['Passo Fantasma','fluxo']},
 2:{f:['Última Lâmina','executor'],m:['Honra Carmesim','renasce'],x:['Corte Fluido','fluxo']},
 3:{f:['Chama Voraz','frenesi'],m:['Manto do Amanhecer','renasce'],x:['Brasa Viva','fluxo']},
 4:{f:['Horizonte Negro','executor'],m:['Órbita Fechada','revide'],x:['Fluxo Violeta','fluxo']},
 5:{f:['Instinto de Presa','executor'],m:['Promessa Inquebrável','renasce'],x:['Perseguição Infinita','fluxo']},
 6:{f:['Força Acumulada','frenesi'],m:['Centelha Persistente','renasce'],x:['Passo Crescente','fluxo']},
 7:{f:['Fúria da Ressaca','frenesi'],m:['Casco de Aço','revide'],x:['Maré Eterna','fluxo']},
 8:{f:['Rajada Máxima','executor'],m:['Escudo do Firmamento','renasce'],x:['Coração Aceso','fluxo']},
 9:{f:['Transmutação Letal','executor'],m:['Aço Reativo','revide'],x:['Fluxo Alquímico','fluxo']}
};

/* os números passaram por simulação de equilíbrio (tests/simulacao-passivas.cjs): FATOR ajusta cada caminho; os textos são gerados dos números */
const FATOR={f:.6,m:.45,x:1.6};
const pc=v=>Math.round(v*1000)/10,n1=v=>Math.round(v*10)/10;
const TXT={
 hp:v=>`+${pc(v)}% de vida`,atk:v=>`+${pc(v)}% de ataque`,def:v=>`+${pc(v)}% de defesa`,spd:v=>`+${pc(v)}% de velocidade`,
 crit:v=>`+${pc(v)}% de chance de crítico`,critDmg:v=>`crítico +${pc(v)}% mais forte`,cdr:v=>`+${pc(v)}% de recarga mais rápida`,
 ls:v=>`${pc(v)}% do dano vira vida`,exec:v=>`+${pc(v)}% de dano em rival abaixo de 35% de vida`,regen:v=>`${n1(v)} de vida por segundo`,
 mp:v=>`energia volta +${n1(v)} por segundo`,revide:v=>`devolve ${pc(v)}% do dano que recebe`,
 frenesi:v=>`abaixo de 40% de vida causa +${pc(v)}% de dano`,exec2:v=>`+${pc(v)}% de dano em rival abaixo de 30% de vida`,
 renasce:v=>`uma vez por luta, ao receber um golpe fatal fica com ${pc(v)}% de vida`
};
function escala(c,ef){const o={};for(const k of Object.keys(ef)){const v=ef[k]*(k==='renasce'?1:FATOR[c]);o[k]=(k==='regen'||k==='mp')?n1(v):Math.round(v*1000)/1000}return o}
function texto(ef){const t=Object.keys(ef).filter(k=>TXT[k]).map(k=>TXT[k](ef[k])).join(' · ');return t.charAt(0).toUpperCase()+t.slice(1)+'.'}
const BASE={f:BASE_F,m:BASE_M,x:BASE_X};
function noFinal(hero,c){
 const F=FINAIS[hero]&&FINAIS[hero][c];if(!F)return null;
 const k=KEY[F[1]];
 const ef=escala(c,{...BASE[c],...k.ef});
 return{n:F[0],d:texto(ef),ef,final:true,custo:CUSTO_FINAL};
}
function no(hero,c,passo,letra){
 if(passo===NP)return letra==='k'?noFinal(hero,c):null;
 if(passo>NP||!letraOk(passo,letra))return null;
 const o=CAMINHOS[c]&&CAMINHOS[c].passos[passo]&&CAMINHOS[c].passos[passo]['abc'.indexOf(letra)];
 if(!o)return null;const ef=escala(c,o[2]);return{n:o[0],d:texto(ef),ef,final:false,custo:1};
}

/* ---------------- estado ---------------- */
const MAXN=()=>MAX_LV;
const lvDe=h=>{try{const r=account.heroLv&&account.heroLv[h];return Math.max(1,Math.min(MAX_LV,Math.floor(+(r&&r.lv))||1))}catch{return 1}};
const pontos=h=>lvDe(h);
function reg(h){const A=account.passiva||(account.passiva={});const r=A[h]||(A[h]={f:'',m:'',x:''});for(const c of ORDEM)if(typeof r[c]!=='string')r[c]='';return r}
function custoDe(r){let t=0;for(const c of ORDEM)for(let i=0;i<r[c].length;i++)t+=i===NP?CUSTO_FINAL:CUSTO_PASSO;return t}
const gasto=h=>custoDe(reg(h));
const livres=h=>pontos(h)-gasto(h);
function limpa(h){ // remove escolhas inválidas (letra errada, ordem quebrada, pontos acima do nível)
 const r=reg(h);
 for(const c of ORDEM){let s='';for(let i=0;i<r[c].length&&i<=NP;i++){const l=r[c][i];if(letraOk(i,l))s+=l;else break}r[c]=s}
 let g=custoDe(r);
 while(g>pontos(h)){ // tira primeiro dos nós finais, depois do caminho mais longo
  let melhor=null;for(const c of ORDEM)if(r[c].length&&(!melhor||(r[c].length===NP+1&&r[melhor].length!==NP+1)||(r[c].length>r[melhor].length&&r[melhor].length!==NP+1)))melhor=c;
  if(!melhor)break;r[melhor]=r[melhor].slice(0,-1);g=custoDe(r);
 }
 return r;
}
function escolher(h,c,letra){
 h=+h;const r=limpa(h);if(!CAMINHOS[c])return false;
 const passo=r[c].length;if(passo>NP)return false;
 if(!no(h,c,passo,letra))return false;
 if(livres(h)<(passo===NP?CUSTO_FINAL:CUSTO_PASSO))return false;
 r[c]+=letra;try{saveAccount()}catch{}return true;
}
function desfazer(h,c){h=+h;const r=limpa(h);if(!r[c])return false;r[c]=r[c].slice(0,-1);try{saveAccount()}catch{}return true}
function restaurar(h){h=+h;const r=reg(h);r.f=r.m=r.x='';try{saveAccount()}catch{}return true}   // grátis por enquanto

/* ---------------- soma dos efeitos ---------------- */
function total(h){return totalDe(limpa(+h),+h)}
function totalDe(r,h){
 const T={hp:0,atk:0,def:0,spd:0,crit:0,critDmg:0,cdr:0,ls:0,exec:0,exec2:0,regen:0,mp:0,frenesi:0,renasce:0,revide:0};
 for(const c of ORDEM)for(let i=0;i<r[c].length;i++){const n=no(+h,c,i,r[c][i]);if(n)for(const k of Object.keys(n.ef))T[k]=(T[k]||0)+n.ef[k]}
 return T;
}
/* aplica nível + passivas num lutador (usado também pelo servidor nas partidas online) */
function aplicaEm(a,lv,reg,esc){
 esc=esc==null?1:esc;   // esc = 0,4 nas partidas entre pessoas (o nível pesa menos no PvP)
 if(!a)return;
 lv=Math.max(1,Math.min(MAX_LV,Math.floor(+lv)||1));
 const r={f:'',m:'',x:''};for(const c of ORDEM)r[c]=(reg&&typeof reg[c]==='string')?reg[c].slice(0,NP+1):'';
 const T=totalDe(r,a.skin),tem=Object.keys(T).some(k=>T[k]);
 if(lv<=1&&!tem)return;
 const k=(lv-1)*esc,st={hp:Math.round(1000*(1+.05*k)),atk:1+.04*k,def:1+.04*k,spd:1+.01*k,crit:.05+.007*k};
 if(tem){st.hp=Math.round(st.hp*(1+T.hp));st.atk*=1+T.atk;st.def*=1+T.def;st.spd*=1+T.spd;st.crit+=T.crit;if(T.critDmg)st.critDmg=1.5+T.critDmg;a.pv=T}
 a.v3stats=st;a.v3lv=lv;a.max=st.hp;a.hp=st.hp;a.pvRenasceUsado=false;
}


/* ---------- bots (rivais e aliados) também jogam com nível, passivas distribuídas e item ---------- */
// monta uma build válida gastando todos os pontos: um caminho principal até onde der, o resto no secundário
function buildBot(lv,rnd){
 rnd=rnd||Math.random;
 let pts=Math.max(1,Math.min(MAX_LV,Math.floor(+lv)||1));
 const r={f:'',m:'',x:''},ord=['f','m','x'].sort(()=>rnd()-.5);
 const pode=c=>{const i=r[c].length;if(i>NP)return false;return pts>=(i===NP?CUSTO_FINAL:CUSTO_PASSO)};
 const poe=c=>{const i=r[c].length;r[c]+=i===NP?'k':'abc'[Math.floor(rnd()*OPC[i])];pts-=i===NP?CUSTO_FINAL:CUSTO_PASSO};
 let guarda=40;
 while(pts>0&&guarda--){const c=ord.find(pode);if(!c)break;poe(c)}
 return r;
}
function aplicaBot(a,lv,esc){if(!a)return;try{aplicaEm(a,lv,buildBot(lv),esc)}catch(e){console.error('[Eldoria] passivas do bot',e)}}

/* ---------------- modos em que vale ---------------- */
function ranqueada(){
 try{if(battleActivity==='league')return true}catch{}
 try{if(window.V3Liga&&V3Liga.state&&V3Liga.state.ranked)return true}catch{}
 try{if(window.V3Liga&&V3Liga.state&&V3Liga.state.pending&&V3Liga.state.pending!=='1v1')return false}catch{}
 return false;
}
function online(){try{return !!(window.OnlineV46&&OnlineV46.match&&OnlineV46.match.on)}catch{return false}}
const vale=()=>!ranqueada()&&!online();

/* ---------------- na luta ---------------- */
const prevStart=start;
start=function(){
 const r=prevStart.apply(this,arguments);
 try{
  if(p){p.pv=null;p.pvRenasceUsado=false}
  if(p&&isHero(p)&&vale()){
   const T=total(p.skin);
   const tem=Object.keys(T).some(k=>T[k]);
   if(!p.v3stats&&lvDe(p.skin)<=1&&!tem)return r;   // nível 1 sem passivas: luta como antes (sem crítico aleatório)
   const novo=!p.v3stats,st=p.v3stats||{hp:1000,atk:1,def:1,spd:1,crit:.05};
   if(novo){const lv=lvDe(p.skin),k=(lv-1)*NIVEL_PVP;st.hp=Math.round(1000*(1+.05*k));st.atk=1+.04*k;st.def=1+.04*k;st.spd=1+.01*k;st.crit=.05+.007*k;p.v3lv=lv;p.v3stats=st}
   if(tem){
    st.hp=Math.round(st.hp*(1+T.hp));st.atk*=1+T.atk;st.def*=1+T.def;st.spd*=1+T.spd;st.crit+=T.crit;if(T.critDmg)st.critDmg=(st.critDmg||1.5)+T.critDmg;
    p.pv=T;
   }
   p.max=st.hp;p.hp=st.hp;
   // os outros campeões controlados pelo jogo (rivais e aliados) ganham o mesmo nível e uma build
   const esc=novo?NIVEL_PVP:1,lvP=lvDe(p.skin);
   for(const a of actors)if(a!==p&&isHero(a)&&!a.boss&&!a.trainingDummy)aplicaBot(a,lvP,esc);
  }
 }catch(e){console.error('[Eldoria] passivas',e)}
 return r;
};
// Trio, Torneio e Coroa podem escolher ou trocar o campeão depois de start().
const prevSwap=V3Modes.swapHero;
V3Modes.swapHero=function(a,id,hp){
 const r=prevSwap.apply(this,arguments);
 if(a===p&&vale()&&(['kof','tour','crown'].includes(V3Modes.special))){
  aplicaEm(a,lvDe(id),limpa(id),NIVEL_PVP);
 }
 return r;
};
let emHit=false;
const prevHit=hit;
hit=function(t,n,o,k,an,id){
 let arm=false;
 try{
  if(!emHit&&n>0){
   const A=o&&o.pv,B=t&&t.pv;
   if(A&&t&&t!==o&&t.team!==o.team){
    let m=1;
    if(A.exec&&t.hp<t.max*.35)m+=A.exec;
    if(A.exec2&&t.hp<t.max*.30)m+=A.exec2;
    if(A.frenesi&&o.hp<o.max*.4)m+=A.frenesi;
    n*=m;
   }
   // Renasce: ganha uma vida extra "de mentira" enquanto o golpe é calculado; se ela acabar, o golpe era fatal
   if(B&&B.renasce&&!t.pvRenasceUsado&&state==='fight'&&t.hp>0&&o&&o!==t&&o.team!==t.team){arm=true;t.hp+=1e6}
  }
 }catch{}
 const hp0=t&&t.hp-(arm?1e6:0);
 let r;
 try{r=prevHit.call(this,t,n,o,k,an,id)}
 finally{if(arm)t.hp-=1e6}
 try{
  if(arm&&t.hp<=0){
   t.pvRenasceUsado=true;t.hp=Math.max(1,t.max*t.pv.renasce);t.inv=Math.max(t.inv||0,.8);t.root=0;t.hitReact=0;
   try{float(t.x,t.y-60,'RENASCE!','#ffd45a');ring(t.x,t.y,90,'#ffd45a',.4)}catch{}
   if(t===p)try{toast('Passiva final: você renasceu!')}catch{}
  }
  if(!emHit&&t&&t.pv&&o&&o!==t&&o.team!==t.team&&t.pv.revide){
   const dealt=Math.max(0,hp0-t.hp);
   if(dealt>0&&o.hp>0){emHit=true;try{prevHit.call(this,o,dealt*t.pv.revide,t,0,0)}finally{emHit=false}}
  }
  if(o&&o.pv&&o.pv.ls&&t&&t!==o&&t.team!==o.team&&!emHit){const dealt=Math.max(0,hp0-t.hp);if(dealt>0)heal(o,dealt*o.pv.ls)}
 }catch{}
 return r;
};
// recarga, regeneração de vida e de energia
const prevStep=step;
step=function(dt){
 const r=prevStep.apply(this,arguments);
 try{
  if(state==='fight')for(const a of actors){
   if(!a||!a.pv||a.hp<=0)continue;
   const T=a.pv;
   if(T.cdr){for(const k of a.kit||[])if(a.cd[k]>0)a.cd[k]=Math.max(0,a.cd[k]-dt*T.cdr);if(a.v3dashCD>0)a.v3dashCD=Math.max(0,a.v3dashCD-dt*T.cdr)}
   if(T.regen&&a.hp<a.max)a.hp=Math.min(a.max,a.hp+T.regen*dt);
   if(T.mp&&typeof a.mp==='number')a.mp=Math.min(120,a.mp+T.mp*dt);
  }
 }catch{}
 return r;
};

/* ---------------- tela (escondida até o dono liberar) ---------------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let heroSel=null,ultimoNo=null;
function nomeH(h){try{return CHAMPIONS[h].name}catch{return 'Campeão'}}
const EMO={f:['⚔️','🎯','💨','🩸','🗡️','⏱️','🔥','💥','🫁'],m:['🧱','🛡️','💗','🪖','❤️','✨','🏰','🌵','🪨'],x:['🔷','👟','🎯','🌊','🔋','⚡','🌀','🌩️','🍃']};
const emo=(c,i,j)=>(EMO[c]||[])[i*3+j]||'✦';
function ico(h,c,i,j){ // arte do ChatGPT em assets/passiva_v87/ (cai para o emoji enquanto a arte não existir)
 const op=i===NP?null:CAMINHOS[c].passos[i][j];
 const src=i===NP?`assets/passiva_v87/final_${h}_${c}.webp`:`assets/passiva_v87/${op[3]}.webp`;
 const fb=i===NP?'★':emo(c,+op[3][1]-1,'abc'.indexOf(op[3][2]));
 return `<img src="${src}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'${fb}'}))">`;
}
let selNo=null;
function html(){
 const h=heroSel,r=limpa(h),liv=livres(h);
 const col=c=>{
  const C=CAMINHOS[c],s=r[c];
  const rows=[];
  for(let i=0;i<=NP;i++){
   const feito=i<s.length,atual=i===s.length;
   let row='';
   if(i<NP){
    row+=`<div class="pv87-linha ${feito?'feito':''}">`;
    for(let j=0;j<OPC[i];j++){
     const L='abc'[j],esc1=feito&&s[i]===L,pode=atual&&liv>=1,sel=selNo&&selNo.c===c&&selNo.i===i&&selNo.l===L;
     row+=`<button type="button" class="pv87-no ${esc1?'on':''} ${feito&&!esc1?'off':''} ${pode?'pode':''} ${sel?'sel':''}" data-pv-c="${c}" data-pv-i="${i}" data-pv-l="${L}">${ico(h,c,i,j)}</button>`;
    }
    row+='</div>';
   }else{
    const pode=atual&&liv>=CUSTO_FINAL,sel=selNo&&selNo.c===c&&selNo.i===NP;
    row+=`<div class="pv87-linha final"><button type="button" class="pv87-no fin ${feito?'on':''} ${pode?'pode':''} ${sel?'sel':''}" data-pv-c="${c}" data-pv-i="${NP}" data-pv-l="k">${ico(h,c,NP,0)}</button></div>`;
   }
   rows.push({row,feito});
  }
  // de baixo para cima: o começo fica embaixo e o nó final no topo (rola para cima)
  let g=`<div class="pv87-col" style="--c:${C.cor}">`;
  for(let i=NP;i>=0;i--){g+=rows[i].row+`<div class="pv87-lig ${rows[i].feito?'on':''}"></div>`}
  return g+`<h4>${C.ic} ${C.n}</h4><button type="button" class="pv87-un" data-pv-un="${c}" ${s?'':'disabled'}>↶ Desfazer</button></div>`;
 };
 let info='<p class="pv87-hint">Toque num ícone para ver o que ele faz.</p>';
 if(selNo){
  const n=selNo.i===NP?noFinal(h,selNo.c):no(h,selNo.c,selNo.i,selNo.l);
  if(n){
   const r2=r[selNo.c],feito=r2.length>selNo.i,atual=r2.length===selNo.i,custo=selNo.i===NP?CUSTO_FINAL:1;
   const acao=feito?(r2[selNo.i]===selNo.l?'<em class="ok">Aprendida</em>':'<em>Outra opção já escolhida</em>'):atual?(liv>=custo?`<button type="button" class="pv87-ok" data-pv="aprender">Aprender · ${custo} ponto${custo>1?'s':''}</button>`:'<em>Faltam pontos</em>'):'<em>Escolha os degraus de baixo primeiro</em>';
   info=`<div class="pv87-info" style="--c:${CAMINHOS[selNo.c].cor}"><div><b>${selNo.i===NP?'★ ':''}${esc(n.n)}</b><span>${esc(n.d)}</span></div>${acao}</div>`;
  }
 }
 return `<div class="pv87-box"><header><b>PASSIVAS · ${esc(nomeH(h))}</b><span class="pv87-pts">Pontos livres: <em>${liv}</em> / ${pontos(h)}</span><button type="button" class="pv87-x" data-pv="fechar" aria-label="Fechar">✕</button></header>
  <div class="pv87-cols">${ORDEM.map(col).join('')}</div>${info}
  <footer><button type="button" class="pv87-rs" data-pv="reset">Restaurar tudo (grátis)</button><small>1 ponto por nível · vale em todos os modos, menos Ranqueada.</small></footer></div>`;
}
const slotHtml=h=>{const l=livres(h);return `Passivas${l>0?`<em class="pv87-badge">${l}</em>`:''}`};
function atualizaSlot(){const b=document.querySelector('#heroDetail .pv87-slot');if(b&&heroSel!=null)b.innerHTML=slotHtml(heroSel)}
function desenha(M,inicio){
 const antes=M.querySelector('.pv87-cols');const st=antes?antes.scrollTop:0;
 M.innerHTML=html();atualizaSlot();
 const c=M.querySelector('.pv87-cols');if(c)c.scrollTop=inicio?c.scrollHeight:st;   // abre olhando o começo (embaixo); depois mantém a posição
}
function abrir(h){
 heroSel=+h;selNo=null;limpa(heroSel);
 let M=document.getElementById('passiva87');if(!M){M=document.createElement('div');M.id='passiva87';M.className='pv87';M.setAttribute('role','dialog');M.setAttribute('aria-modal','true');document.body.appendChild(M)}
 desenha(M,true);
}
function fechar(){const M=document.getElementById('passiva87');if(M)M.remove();atualizaSlot()}
document.addEventListener('click',e=>{
 const M=document.getElementById('passiva87');
 const bt=e.target.closest&&e.target.closest('.pv87-slot');
 if(bt){e.preventDefault();e.stopPropagation();abrir(heroSel);return}
 if(!M||!M.contains(e.target))return;
 const no_=e.target.closest('[data-pv-l]');
 if(no_){selNo={c:no_.dataset.pvC,i:+no_.dataset.pvI,l:no_.dataset.pvL};desenha(M);return}
 const un=e.target.closest('[data-pv-un]');
 if(un&&!un.disabled){desfazer(heroSel,un.dataset.pvUn);desenha(M);return}
 const a=e.target.closest('[data-pv]');
 if(a&&a.dataset.pv==='fechar'||e.target===M){fechar();return}
 if(a&&a.dataset.pv==='reset'){restaurar(heroSel);selNo=null;desenha(M)}
 if(a&&a.dataset.pv==='aprender'&&selNo){escolher(heroSel,selNo.c,selNo.l);desenha(M)}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('passiva87'))fechar()});
if(LIBERADA){
 const prevDet=openChampionDetails;
 openChampionDetails=function(id){
  const r=prevDet.apply(this,arguments);
  try{
   heroSel=Number(id);
   const el=document.getElementById('heroDetail'),acts=el&&el.querySelector('.hero-detail-actions');
   if(acts&&!el.querySelector('.pv87-slot')){
    const b=document.createElement('button');b.type='button';b.className='pv87-slot';b.innerHTML=slotHtml(heroSel);
    const conf=acts.querySelector('[data-hero-confirm]');
    acts.insertBefore(b,conf||null);   // entre "Treinar" e "Selecionar"
   }else atualizaSlot();
  }catch(e){console.error('[Eldoria] botão de passivas',e)}
  return r;
 };
}

window.PassivaV87={buildBot,aplicaBot,NP,OPC,NIVEL_PVP,aplicaEm,totalDe,LIBERADA,CAMINHOS,FINAIS,KEY,ORDEM,no,noFinal,pontos,gasto,livres,escolher,desfazer,restaurar,total,limpa,vale,ranqueada,abrir,fechar,reg};
})();
