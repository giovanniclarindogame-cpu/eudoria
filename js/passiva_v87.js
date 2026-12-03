'use strict';
/*
 * Árvore de passivas (v87).
 *  - Cada campeão tem 1 ponto por nível (nível 10 = 10 pontos). Três caminhos genéricos: Fúria (ataque), Muralha (defesa) e Fluxo (ritmo).
 *  - Cada caminho tem 4 degraus com 1, 2, 3 e 3 opções (escolhe uma por degrau, custa 1 ponto) e termina num nó FINAL exclusivo do campeão (custa 2 pontos).
 *  - Vale em todos os modos, menos Ranqueada (o servidor aplica a progressão nas partidas online).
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
const BIT={f:1,m:2,x:4};
// Nomes e ícones existentes. Cada bônus pertence à mecânica do campeão correspondente.
const FINAIS={
 0:{
  f:['Fúria das Estrelas','Uma soltura perfeita da Onda Concentrada alarga o feixe em 12 unidades.'],
  m:['Núcleo Estelar','Ao entrar no Modo Poder, o primeiro golpe que você receber nos próximos 2 s causa 25% menos dano.'],
  x:['Maré Cósmica','O primeiro soco que acertar em cada Combo Relâmpago dá 12 de Ki fora do Modo Poder.']
 },
 1:{
  f:['Lâmina Silenciosa','A Lâmina Rápida que acerta com Pelas Costas deixa o alvo lento por 1,2 s.'],
  m:['Véu das Brumas','A janela de contra-ataque do Olho Copiador passa de 0,45 s para 0,65 s.'],
  x:['Passo Fantasma','A primeira troca de lugar com cada clone reduz em 1,5 s a recarga do dash.']
 },
 2:{
  f:['Última Lâmina','O Saque do Corte Rápido avança 30 unidades a mais.'],
  m:['Honra Carmesim','Uma Esquiva Perfeita concede duas marcas de Ritmo da Lâmina.'],
  x:['Corte Fluido','A Onda Lunar devolve 10 de Pressão quando executada durante o Despertar Carmesim.']
 },
 3:{
  f:['Chama Voraz','Quando a Coluna Solar detona duas ou mais Brasas, uma Brasa volta a queimar no alvo.'],
  m:['Manto do Amanhecer','Em cima do seu próprio rastro do Passo do Amanhecer, você recebe 20% menos dano.'],
  x:['Brasa Viva','Depois de acertar um golpe de fogo, a Chama leva 4 s para começar a cair, em vez de 2,5 s.']
 },
 4:{
  f:['Horizonte Negro','Detonar a Esfera Rubra com um segundo toque aumenta o raio da explosão de 85 para 115.'],
  m:['Órbita Fechada','A Barreira Cósmica criada pelo teleporte fica ativa por 2,4 s em vez de 1,6 s.'],
  x:['Fluxo Violeta','Acertar a Atração devolve 35 de energia à Barreira Cósmica.']
 },
 5:{
  f:['Instinto de Presa','O Soco Carregado no nível máximo aplica as três marcas de Presa de uma vez.'],
  m:['Promessa Inquebrável','Durante o Soco Carregado, golpes que tiram menos de 65 de vida não interrompem a carga. O limite normal é 40.'],
  x:['Perseguição Infinita','A fisgada da Vara Giratória alcança 300 unidades em vez de 240.']
 },
 6:{
  f:['Força Acumulada','O impacto do Salto Ricochete ganha 65% de dano por quique, em vez de 40%.'],
  m:['Centelha Persistente','Acima de 85 de Sobrecarga, a queima contínua consome 5 de vida por segundo em vez de 10.'],
  x:['Passo Crescente','A fratura do braço causada pelo Limite Rompido dura 3,5 s em vez de 6 s.']
 },
 7:{
  f:['Fúria da Ressaca','O Quebra-Mar ativa a onda de volta com 30 de Elasticidade em vez de 50.'],
  m:['Casco de Aço','Ao se puxar pela fita do Arpão Fisgado, você ganha 0,35 s de invulnerabilidade em vez de 0,12 s.'],
  x:['Maré Eterna','Acertar com o Impulso da Âncora devolve mais 18 de Elasticidade além do ganho da habilidade.']
 },
 8:{
  f:['Rajada Máxima','O meteoro final da Constelação Radiante tem raio de impacto 122 em vez de 95.'],
  m:['Escudo do Firmamento','Enquanto prepara o Cometa Veloz, você recebe 25% menos dano.'],
  x:['Coração Aceso','Cada soco da Rajada Estelar mantém o combo por 2,4 s em vez de 1,4 s.']
 },
 9:{
  f:['Transmutação Letal','Quando um bloco de aço arremessado se estilhaça, a explosão tem raio 105 em vez de 70.'],
  m:['Aço Reativo','Cada Muralha Instantânea que você ergue tem mais 120 de vida.'],
  x:['Fluxo Alquímico','Um bloco de pedra próximo de você vira aço em 1,5 s em vez de 3 s.']
 }
};
function mascara(r){
 let mask=0;
 for(const c of ORDEM){
  const caminho=r[c];
  if(caminho.length===NP+1&&[...caminho].every((l,i)=>letraOk(i,l)))mask|=BIT[c];
 }
 return mask;
}
function temFinal(a,c){
 return !!(a&&!a.copySource&&a.pvHero===a.skin&&(a.pvFinal&BIT[c]));
}
function equiparFinais(a,mask){
 a.pvFinal=mask&7;
 a.pvHero=a.skin;
}

/* os números passaram por simulação de equilíbrio (tests/simulacao-passivas.cjs): FATOR ajusta cada caminho; os textos são gerados dos números */
const FATOR={f:.6,m:.45,x:1.6};
const pc=v=>Math.round(v*1000)/10,n1=v=>Math.round(v*10)/10;
const TXT={
 hp:v=>`+${pc(v)}% de vida`,atk:v=>`+${pc(v)}% de ataque`,def:v=>`+${pc(v)}% de defesa`,spd:v=>`+${pc(v)}% de velocidade`,
 crit:v=>`+${pc(v)}% de chance de crítico`,critDmg:v=>`crítico +${pc(v)}% mais forte`,cdr:v=>`+${pc(v)}% de recarga mais rápida`,
 ls:v=>`${pc(v)}% do dano vira vida`,exec:v=>`+${pc(v)}% de dano em rival abaixo de 35% de vida`,regen:v=>`${n1(v)} de vida por segundo`,
 mp:v=>`energia volta +${n1(v)} por segundo`,revide:v=>`devolve ${pc(v)}% do dano que recebe`
};
function escala(c,ef){const o={};for(const k of Object.keys(ef)){const v=ef[k]*FATOR[c];o[k]=(k==='regen'||k==='mp')?n1(v):Math.round(v*1000)/1000}return o}
function texto(ef){const t=Object.keys(ef).filter(k=>TXT[k]).map(k=>TXT[k](ef[k])).join(' · ');return t.charAt(0).toUpperCase()+t.slice(1)+'.'}
function noFinal(hero,c){
 const F=FINAIS[hero]?.[c];if(!F)return null;
 return{n:F[0],d:F[1],ef:{},final:true,custo:CUSTO_FINAL};
}
function no(hero,c,passo,letra){
 if(passo===NP)return letra==='k'?noFinal(hero,c):null;
 if(passo>NP||!letraOk(passo,letra))return null;
 const o=CAMINHOS[c]&&CAMINHOS[c].passos[passo]&&CAMINHOS[c].passos[passo]['abc'.indexOf(letra)];
 if(!o)return null;const ef=escala(c,o[2]);return{n:o[0],d:texto(ef),ef,final:false,custo:1};
}

/* ---------------- estado ---------------- */
const lvDe=h=>{try{const r=account.heroLv&&account.heroLv[h];return Math.max(1,Math.min(MAX_LV,Math.floor(+(r&&r.lv))||1))}catch{return 1}};
const pontos=h=>lvDe(h);
function reg(h){const A=account.passiva||(account.passiva={});const r=A[h]||(A[h]={f:'',m:'',x:''});for(const c of ORDEM)if(typeof r[c]!=='string')r[c]='';return r}
function custoDe(r){let t=0;for(const c of ORDEM)for(let i=0;i<(r?.[c]?.length||0);i++)t+=i===NP?CUSTO_FINAL:CUSTO_PASSO;return t}
const gasto=h=>custoDe(reg(h));
const livres=h=>pontos(h)-gasto(h);
function normalizar(r,limite){ // remove escolhas inválidas e pontos acima do nível
 for(const c of ORDEM){let s='';for(let i=0;i<r[c].length&&i<=NP;i++){const l=r[c][i];if(letraOk(i,l))s+=l;else break}r[c]=s}
 let g=custoDe(r);
 while(g>limite){ // tira primeiro dos nós finais, depois do caminho mais longo
  let melhor=null;for(const c of ORDEM)if(r[c].length&&(!melhor||(r[c].length===NP+1&&r[melhor].length!==NP+1)||(r[c].length>r[melhor].length&&r[melhor].length!==NP+1)))melhor=c;
  if(!melhor)break;r[melhor]=r[melhor].slice(0,-1);g=custoDe(r);
 }
 return r;
}
const limpa=h=>normalizar(reg(h),pontos(h));
function escolher(h,c,letra){
 h=+h;const r=limpa(h);if(!CAMINHOS[c])return false;
 const passo=r[c].length;if(passo>NP)return false;
 if(!no(h,c,passo,letra))return false;
 if(livres(h)<(passo===NP?CUSTO_FINAL:CUSTO_PASSO))return false;
 r[c]+=letra;try{saveAccount()}catch{}return true;
}
function desfazer(h,c){h=+h;const r=limpa(h);if(!r[c])return false;r[c]=r[c].slice(0,-1);try{saveAccount()}catch{}return true}
/* ---------- 2 slots de build por campeão ----------
 * account.passiva[h] é sempre a build ATIVA (é ela que o servidor confere e usa nas lutas online).
 * A outra build fica guardada em account.passivaReserva[h]; trocar de slot só troca as duas de lugar. */
const SLOT2_MOEDAS=0;   // futuramente: custo em moedas para destravar o 2º slot (0 = liberado para todos por enquanto)
const slotAtivo=h=>((account.passivaSlot||{})[h])===1?1:0;
const slot2Livre=h=>SLOT2_MOEDAS<=0||!!(account.passivaSlot2&&account.passivaSlot2[h]);
function trocarSlot(h,n){
 h=+h;n=n===1?1:0;if(n===slotAtivo(h))return true;
 if(n===1&&!slot2Livre(h))return false;
 const A=account.passiva||(account.passiva={}),R=account.passivaReserva||(account.passivaReserva={}),S=account.passivaSlot||(account.passivaSlot={});
 const atual=reg(h),outro=R[h]||{f:'',m:'',x:''};
 R[h]={f:atual.f,m:atual.m,x:atual.x};
 A[h]={f:String(outro.f||''),m:String(outro.m||''),x:String(outro.x||'')};
 S[h]=n;limpa(h);
 try{saveAccount()}catch{}return true;
}
function restaurar(h){h=+h;const r=reg(h);r.f=r.m=r.x='';try{saveAccount()}catch{}return true}   // grátis por enquanto

/* ---------------- soma dos efeitos ---------------- */
function total(h){return totalDe(limpa(+h),+h)}
function totalDe(r,h){
 const T={hp:0,atk:0,def:0,spd:0,crit:0,critDmg:0,cdr:0,ls:0,exec:0,regen:0,mp:0,revide:0};
 for(const c of ORDEM)for(let i=0;i<r[c].length;i++){const n=no(+h,c,i,r[c][i]);if(n)for(const k of Object.keys(n.ef))T[k]=(T[k]||0)+n.ef[k]}
 return T;
}
/* aplica nível + passivas num lutador (usado também pelo servidor nas partidas online) */
function aplicaEm(a,lv,reg,esc){
 esc=esc==null?1:esc;   // esc = 0,4 nas partidas entre pessoas (o nível pesa menos no PvP)
 if(!a)return;
 lv=Math.max(1,Math.min(MAX_LV,Math.floor(+lv)||1));
 const r={f:'',m:'',x:''};for(const c of ORDEM)r[c]=(reg&&typeof reg[c]==='string')?reg[c].slice(0,NP+1):'';
 normalizar(r,lv);
 equiparFinais(a,mascara(r));
 a.pv=null;a.v3lv=lv;
 const T=totalDe(r,a.skin),tem=Object.keys(T).some(k=>T[k]);
 if(lv<=1&&!tem)return;
 const k=(lv-1)*esc,st={hp:Math.round(1000*(1+.05*k)),atk:1+.04*k,def:1+.04*k,spd:1+.01*k,crit:.05+.007*k};
 if(tem){st.hp=Math.round(st.hp*(1+T.hp));st.atk*=1+T.atk;st.def*=1+T.def;st.spd*=1+T.spd;st.crit+=T.crit;if(T.critDmg)st.critDmg=1.5+T.critDmg;a.pv=T}
 a.v3stats=st;a.max=st.hp;a.hp=st.hp;
}


/* ---------- bots (rivais e aliados) também jogam com nível, passivas distribuídas e item ---------- */
// monta uma build válida dentro do orçamento de pontos, priorizando um caminho.
function buildBot(lv,rnd=Math.random,pontos=lv){
 let pts=Math.max(0,Math.min(MAX_LV,Math.floor(+lv)||1,Math.floor(+pontos)||0));
 const r={f:'',m:'',x:''},ord=['f','m','x'].sort(()=>rnd()-.5);
 const pode=c=>{const i=r[c].length;if(i>NP)return false;return pts>=(i===NP?CUSTO_FINAL:CUSTO_PASSO)};
 const poe=c=>{const i=r[c].length;r[c]+=i===NP?'k':'abc'[Math.floor(rnd()*OPC[i])];pts-=i===NP?CUSTO_FINAL:CUSTO_PASSO};
 let guarda=40;
 while(pts>0&&guarda--){const c=ord.find(pode);if(!c)break;poe(c)}
 return r;
}
function aplicaBot(a,lv,esc,pontos=lv,preservarVida=false){
 if(!a)return;
 const anterior=a.pvBot;
 if(preservarVida&&anterior?.lv===lv&&anterior.pontos===pontos&&anterior.hero===a.skin)return;
 const proporcao=a.hp/a.max;
 a.v3stats=null;
 a.max=a.hp=1000;
 aplicaEm(a,lv,buildBot(lv,Math.random,pontos),esc);
 a.pvBot={lv,pontos,hero:a.skin};
 if(preservarVida)a.hp=Math.max(0,Math.min(a.max,Math.ceil(a.max*proporcao)));
}
const botLocal=a=>a!==p&&isHero(a)&&!a.boss&&!a.trainingDummy;
function nivelarBotsLocais(lv,passivas,esc,preservar=false){
 for(const a of actors)if(botLocal(a))aplicaBot(a,lv,esc,custoDe(passivas),preservar);
}

/* ---------------- modos em que vale ---------------- */
function ranqueada(){
 try{if(battleActivity==='league')return true}catch{}
 try{if(window.V3Liga&&V3Liga.state&&V3Liga.state.ranked)return true}catch{}
 try{if(window.V3Liga&&V3Liga.state&&V3Liga.state.pending&&V3Liga.state.pending!=='1v1')return false}catch{}
 return false;
}
function online(){try{return !!(window.OnlineV46&&OnlineV46.match&&OnlineV46.match.on)}catch{return false}}
const vale=()=>!window.__SRV&&!ranqueada()&&!online();
const pesoNivel=()=>arenaModeId==='stage'||arenaModeId==='guardian'?1:NIVEL_PVP;

/* ---------------- na luta ---------------- */
const prevStart=start;
start=function(){
 const r=prevStart.apply(this,arguments);
 try{
  if(p){p.pv=null;p.pvRenasceUsado=false}
  if(p&&isHero(p)&&vale()){
   const reg=limpa(p.skin),lv=lvDe(p.skin),esc=pesoNivel();
   aplicaEm(p,lv,reg,esc);
   if(battleActivity!=='training')nivelarBotsLocais(lv,reg,esc);
  }
 }catch(e){console.error('[Eldoria] passivas',e)}
 return r;
};
// Nestes modos a escolha do campeão também pode ocorrer depois de start().
const prevSwapHero=V3Modes.swapHero;
V3Modes.swapHero=function(a,id){
 const r=prevSwapHero.apply(this,arguments);
 if(!p||!vale()||battleActivity==='training')return r;
 const esc=pesoNivel();
 if(a===p&&['kof','tour','crown'].includes(V3Modes.special)){
  const lv=lvDe(id), reg=limpa(id);
  aplicaEm(a,lv,reg,esc);
  nivelarBotsLocais(lv,reg,esc,true);
 }else if(botLocal(a)){
  aplicaBot(a,lvDe(p.skin),esc,custoDe(limpa(p.skin)));
 }
 return r;
};
// Nós comuns de dano, revide e roubo de vida.
let emRevide=false;
const prevHit=hit;
hit=function(t,n,o,k,an,id){
 const rival=o&&t&&o!==t&&o.team!==t.team;
 if(!emRevide&&rival&&n>0&&o.pv?.exec&&t.hp<t.max*.35)n*=1+o.pv.exec;
 const hp0=t?.hp,r=prevHit.call(this,t,n,o,k,an,id);
 const dealt=hp0-t?.hp;
 if(!emRevide&&rival&&dealt>0){
  if(t.pv?.revide&&o.hp>0){
   emRevide=true;
   try{prevHit.call(this,o,dealt*t.pv.revide,t,0,0)}finally{emRevide=false}
  }
  if(o.pv?.ls)heal(o,dealt*o.pv.ls);
 }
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
 return `<div class="pv87-box"><header><b>PASSIVAS · ${esc(nomeH(h))}</b><span class="pv87-slots" role="tablist" aria-label="Build">${[0,1].map(n=>{const lk=n===1&&!slot2Livre(h);return `<button type="button" class="pv87-sl ${slotAtivo(h)===n?'on':''}" data-pv-slot="${n}" role="tab" aria-selected="${slotAtivo(h)===n}" ${lk?'data-lock="1"':''}>${lk?'🔒 ':''}Build ${n+1}</button>`}).join('')}</span><span class="pv87-pts">Pontos livres: <em>${liv}</em> / ${pontos(h)}</span><button type="button" class="pv87-x" data-pv="fechar" aria-label="Fechar">✕</button></header>
  <div class="pv87-cols">${ORDEM.map(col).join('')}</div>${info}
  <footer><button type="button" class="pv87-rs" data-pv="reset">Restaurar esta build (grátis)</button><small>Cada build tem os seus pontos · a build ativa vale em todos os modos, menos Ranqueada.</small></footer></div>`;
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
 const sl=e.target.closest('[data-pv-slot]');
 if(sl){if(sl.dataset.lock){try{toast(SLOT2_MOEDAS>0?`Build 2 se desbloqueia com ${SLOT2_MOEDAS} moedas.`:'Build 2 ainda bloqueada.')}catch{}}else{trocarSlot(heroSel,+sl.dataset.pvSlot);selNo=null;desenha(M,true)}return}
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

window.PassivaV87={trocarSlot,slotAtivo,slot2Livre,buildBot,aplicaBot,custoDe,NP,OPC,NIVEL_PVP,aplicaEm,totalDe,LIBERADA,CAMINHOS,FINAIS,temFinal,equiparFinais,ORDEM,no,noFinal,pontos,gasto,livres,escolher,desfazer,restaurar,total,limpa,vale,ranqueada,abrir,fechar,reg};
})();
