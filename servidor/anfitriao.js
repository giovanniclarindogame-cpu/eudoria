'use strict';
/*
 * Anfitrião do servidor — roda DENTRO do jogo sem tela (uma janela jsdom por partida), no mesmo lugar onde, na sala entre amigos,
 * rodava o jogo de quem criou a sala. Aqui os DOIS jogadores são remotos: o campeão do jogador 0 é o "p" e o do jogador 1 é o "b".
 *  - comandos (andar, mirar, defender) chegam por SRV.input e movem os campeões a cada passo;
 *  - ações (golpe, habilidade, carga, esquiva, dash) chegam por SRV.act, são conferidas, executadas aqui e repetidas no outro jogador;
 *  - o estado (posição, velocidade, vida, MP, stamina, recargas) sai 30 vezes por segundo para cada jogador, do ponto de vista dele;
 *  - cada nocaute ou fim de tempo vira uma mensagem "end" (o duelo é melhor de 3 rodadas); no fim da última rodada sai "over".
 * Fala com o Node por window.__net(slot, textoJSON); slot -1 = os dois.
 * Mesmas mensagens e mesmo formato da sala entre amigos (js/online_luta_v46.js), então o navegador trata o servidor como o anfitrião.
 */
(function(){
const SRV=window.__SRV={on:false,over:false,n:2,bot:[false,false,false,false],inp:[0,1,2,3].map(()=>({x:0,y:0,l:0,a:0,g:0})),snapT:0,roundDone:false,acts:0,rejected:0};
// SL[slot] = campeão de cada jogador. 1×1: slot 0 = p, slot 1 = b. 2×2: slots 0 e 1 são a equipe 0 (p e o aliado), slots 2 e 3 a equipe 1 (b e o rival 2)
let SL=[];
const r3=v=>Math.round(v*1000)/1000,r1=v=>Math.round(v*10)/10,num=(v,lo,hi,d=0)=>Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):d;
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const net=(slot,msg)=>window.__net(slot,JSON.stringify(msg));
const actor=s=>SL[s];

// interface desligada: o servidor não desenha nada
for(const f of ['updateUI','announce','toast','hydrateSkillIcons','refreshModeKit','drawStrips'])window[f]=function(){};
const botAI=ai;                         // IA difícil do jogo: só controla as vagas de bot
ai=function(){};                       // as vagas de jogador são pessoas (a IA do jogo não mexe nelas)
window.BOT_SIM_P=true;                 // a IA difícil também pode controlar o "p" (vaga 0)
togglePause=function(){};              // sem pausa no online

const SRV_isBot=(o,i)=>!!(o.bots&&o.bots[i]);
// Cada vaga guarda a progressão dos campeões escolhidos para esta partida.
function progressoDaVaga(i){
 return SRV.progressao?.[i]?.find(c=>c?.hero===SL[i]?.skin);
}
function referenciaBot(i){
 const ler=j=>{
  const g=progressoDaVaga(j);
  return {lv:g?.lv||1,pontos:PassivaV87.custoDe(g?.pas)};
 };
 if(SRV.coroa){
  const humanos=SL.map((_,j)=>j).filter(j=>!SRV.botSlots[j]);
  const n=humanos.length||1;
  const soma=humanos.map(ler).reduce((s,g)=>({lv:s.lv+g.lv,pontos:s.pontos+g.pontos}),{lv:0,pontos:0});
  return {lv:Math.max(1,Math.round(soma.lv/n)),pontos:Math.floor(soma.pontos/n)};
 }
 // Nas equipes, prefere o rival da vaga espelhada. Se for um bot, usa o aliado ou o outro rival humano.
 const pares=SRV.n===4?[i^2,i^1,i^3]:[i^1];
 const j=pares.find(j=>SL[j]&&!SRV.botSlots[j]);
 return ler(j);
}
function nivelarBot(a,i,preservarVida=false){
 const {lv,pontos}=referenciaBot(i);
 PassivaV87.aplicaBot(a,lv,SRV.escalaProgressao,pontos,preservarVida);
}
function aplicarProgressao(a,i){
 if(i<0)return;
 if(SRV.botSlots[i]){nivelarBot(a,i);return}
 const g=progressoDaVaga(i);
 PassivaV87.aplicaEm(a,g?.lv||1,g?.pas,SRV.escalaProgressao);
}
const srvSwapHero=V3Modes.swapHero;
V3Modes.swapHero=function(a){
 const r=srvSwapHero.apply(this,arguments);
 if(SRV.progressao){
  const i=SL.indexOf(a);
  aplicarProgressao(a,i);
  if(SRV.trio&&i>=0&&!SRV.botSlots[i]){
   SL.forEach((b,j)=>{if(SRV.botSlots[j])nivelarBot(b,j,true)});
  }
 }
 return r;
};
SRV.start=function(o){
 SRV.progressao=null;SRV.botSlots=o.bots||[];
 const cac=o.modo==='cacada',cru=o.modo==='cruzada';
 const mode=o.modo==='2v2'?'2v2':'1v1',trio=o.modo==='trio'&&Array.isArray(o.teams),coroa=o.modo==='coroa'&&Array.isArray(o.h);
 SRV.trio=trio;SRV.coroa=coroa;
 const R=Math.random;Math.random=rng(o.seed);
 if(trio)V3Modes.pending='kof';   // série de 3 lutas: o duelo em rounds não entra junto
 if(coroa)V3Modes.pending='crown';   // disputa da coroa: sem rounds
 try{if(cac){window.__huntTeam='duo';window.__huntBossOverride=o.boss==='kuroen'?'kuroen':null;HuntAPI.launch()}else if(cru){ArcadeAPI.setSave({sel:o.boss==='kuroen'?'kuroen':'zorvath',team:o.solo?'solo':'duo',cleared:{}});ArcadeAPI.startStage()}else{lobbyPrefs.mode=mode;queueMatch(mode)}}finally{Math.random=R}
 const hs=Array.isArray(o.h)?o.h:[o.h0,o.h1],ns=Array.isArray(o.n)?o.n:[o.n0,o.n1];
 if(cac){   // Caçada do Dia: vaga 0 = p, vaga 1 = aliado; o chefe é o b e a IA dele roda aqui
  SL=[actors[0],actors[2]];SRV.n=2;SRV.caca=true;
  SL.forEach((a,i)=>{V3Modes.swapHero(a,hs[i],1000);a.label=String(ns[i]||'Jogador '+(i+1))});
 }
 else if(cru){   // Cruzada: vaga 0 = p, vaga 1 = aliado; os monstros e as peças da fase rodam aqui
  const ally=o.solo?null:actors.find(a=>a!==p&&a.team===0&&!a.mob);SL=ally?[p,ally]:[p];SRV.n=SL.length;SRV.cruz=true;ArcadeAPI.S.servidor=true;
  SL.forEach((a,i)=>{V3Modes.swapHero(a,hs[i],1000);a.label=String(ns[i]||'Jogador '+(i+1))});
  watchBanner();
 }
 else if(coroa){V3Modes.special='crown';SL=V3Crown.setup(hs,ns,[0,1,2,3]);SRV.n=4;SRV.coroa=true}   // vaga i = i-ésimo lutador (p, b, c, d); a regra da coroa roda aqui
 else{
 SL=mode==='2v2'?[actors[0],actors[2],actors[1],actors[3]]:[actors[0],actors[1]];SRV.n=SL.length;
 SL.forEach((a,i)=>{V3Modes.swapHero(a,hs[i],1000);a.label=String(ns[i]||'Jogador '+(i+1))});
 }
 if(trio)V3Kof.setup(o.teams[0],o.teams[1]);   // slot 0 = time "meu" do servidor, slot 1 = time do rival
// nível e passivas da conta de cada jogador (o servidor guarda; vale em todos os modos online)
 SRV.escalaProgressao=cac||cru?1:window.PassivaV87?.NIVEL_PVP;
 SRV.progressao=SL.map((a,i)=>{
  const g=o.pg?.[i];
  return !g||SRV_isBot(o,i)?[]:Array.isArray(g)?g:[g];
 });
 SL.forEach(aplicarProgressao);
 if(window.ItensV85)SL.forEach((a,i)=>ItensV85.equip(a,(o.it&&o.it[i])||null));   // acessório de cada vaga (vem do perfil; o servidor confere o id)
 SRV.bot=SL.map((_,i)=>!!(o.bots&&o.bots[i]));SL.forEach((a,i)=>{a.cwBot=SRV.bot[i]&&!!coroa;a.srvBot=SRV.bot[i];if(SRV.bot[i])a.oldBot=false});   // srvBot: o jogo decide quando o bot usa o item
 SRV.on=true;SRV.over=false;SRV.pveWin=false;SRV.roundDone=false;SRV.snapT=0;SRV.dmg=SL.map(()=>0);SRV.ac=SL.map(()=>0);   // anti-farm: dano causado e ações de cada vaga na partida
 return state;
};
// vaga que vira bot (jogador saiu) ou volta a ser jogador (voltou)
SRV.setBot=function(slot,on){
 if(!(slot>=0&&slot<SRV.n))return;
 SRV.bot[slot]=!!on;const a=SL[slot];if(a){a.srvBot=!!on;if(!on)a.pecaAlvo=null;a.cwBot=!!on&&!!SRV.coroa;if(on){a.bot=null;a.guard=false}}
 if(!on){const i=SRV.inp[slot];i.x=i.y=i.l=i.g=0}
};
// o que um jogador que volta precisa saber (placar dos rounds, time do Trio...)
SRV.estado=function(){return{tm:time,serie:window.V3Modes?.serieEstado?.()||null,kof:window.V3Kof?.exportar?.()||null}};

/* ---------- comandos ---------- */
SRV.input=function(slot,m){
 if(!(slot>=0&&slot<SRV.n))return;
 const i=SRV.inp[slot];if(!i||!m)return;
 i.x=num(m.x,-1,1);i.y=num(m.y,-1,1);i.l=num(m.l,0,1);i.a=num(m.a,-7,7);i.g=m.g?1:0;
 if(SRV.cruz&&Number.isFinite(m.vw)){
  const largura=num(m.vw,900,2400);
  if(i.vw!==largura){
   i.vw=largura;
   const S=ArcadeAPI.S;
   S.entradaViewW=Math.max(S.viewW,...SRV.inp.slice(0,SRV.n).map(z=>z.vw||0));
  }
 }
};
function drive(a,i,dt){
 if(!a||state!=='fight'||a.hp<=0)return;
 try{setGuard(a,!!i.g)}catch{}
 a.moving=i.l>.06&&!a.guard;
 if(a.moving&&a.cast<=0&&a.root<=0&&a.dodgeTime<=0&&a.dash<=0){
  const B=a.buff||{};
  const speed=150*(typeof identitySpeed==='function'?identitySpeed(a):1)*(B.storm>0?1.25:1)*(B.astralPower>0?1.25:1)*(B.rpMask>0?.8:1)*(B.rpBreath>0?1.35:1)*(B.armor>0?.8:1)*(a.slow>0?.55:1)*(B.wings>0?1.35:1);
  move(a,i.x*speed*dt,i.y*speed*dt);
 }
 a.a=i.a;
}

/* ---------- ações ---------- */
const OK={basic:1,cast:1,rwBeginCharge:1,rwReleaseCharge:1,dodge:1,dash:1,itemUse:1};
const cleanArg=v=>{
 if(typeof v==='number')return Number.isFinite(v)?v:0;
 if(v&&typeof v==='object'){const o={};for(const k of ['pointAim','angle','x','y','charge']){if(k in v)o[k]=k==='pointAim'?!!v[k]:num(v[k],-10000,10000)}return o}
 return v==null?undefined:(typeof v==='boolean'?v:0);
};
SRV.act=function(slot,m){
 if(!SRV.on||state!=='fight'||(SRV.cruz&&ArcadeAPI.S?.transicao)||!m||!OK[m.f]){SRV.rejected++;return}
 const a=actor(slot);if(!a||a.hp<=0)return;
 const args=(Array.isArray(m.args)?m.args:[]).slice(0,3).map(cleanArg);
 if(Number.isFinite(m.a))a.a=num(m.a,-7,7);
 const outros=SL.map((_,i)=>i).filter(i=>i!==slot);
 if(Number.isFinite(m.x)&&Number.isFinite(m.y)&&Math.hypot(a.x-m.x,a.y-m.y)<70){a.x=m.x;a.y=m.y}   // a posição do cliente só vale perto da do servidor
 let ok=true;
 try{
  if(m.f==='dash')ok=window.v3Dash?window.v3Dash(a):false;
  else if(m.f==='cast'){if(!a.kit.includes(args[0])){SRV.rejected++;return}ok=window.cast(a,...args)}
  else ok=window[m.f](a,...args);
 }catch(e){return}
 if(ok!==false){SRV.acts++;if(SRV.ac)SRV.ac[slot]++;const msg={t:'act',s:slot,f:m.f,a:r3(a.a||0),x:r1(a.x),y:r1(a.y),args};for(const i of outros)net(i,msg)}
};

/* ---------- ações dos bots: repetidas nos navegadores (como as dos jogadores) ----------
 * A IA do jogo chama cast/rwBeginCharge/rwReleaseCharge e V3API.doDash direto; sem isto os navegadores veriam o bot andar e perder vida,
 * mas sem golpes nem efeitos. "depth" evita repetir as chamadas internas que uma habilidade faz. */
let depthBot=0;
const botSlot=a=>{const i=SL.indexOf(a);return i>=0&&SRV.bot[i]?i:-1};
for(const f of ['cast','rwBeginCharge','rwReleaseCharge','itemUse']){
 const prev=window[f];if(typeof prev!=='function')continue;
 window[f]=function(a,...args){
  const i=depthBot===0?botSlot(a):-1;
  depthBot++;let r;try{r=prev.apply(this,arguments)}finally{depthBot--}
  if(i>=0&&r!==false&&SRV.on)net(-1,{t:'act',s:i,f,a:r3(a.a||0),x:r1(a.x),y:r1(a.y),args:args.slice(0,3).map(cleanArg)});
  return r;
 };
}
if(window.V3API&&typeof V3API.doDash==='function'){
 const prevDash=V3API.doDash;
 V3API.doDash=function(a){const i=depthBot===0?botSlot(a):-1;depthBot++;let r;try{r=prevDash.apply(this,arguments)}finally{depthBot--}if(i>=0&&r!==false&&SRV.on)net(-1,{t:'act',s:i,f:'dash',a:r3(a.a||0),x:r1(a.x),y:r1(a.y),args:[]});return r};
}

/* ---------- estado ---------- */
function trackVel(a,dt){
 if(!a||!(dt>0))return;const v=a.v47||(a.v47={x:a.x,y:a.y,vx:0,vy:0});
 let vx=(a.x-v.x)/dt,vy=(a.y-v.y)/dt;if(Math.hypot(vx,vy)>900)vx=vy=0;
 v.vx=v.vx*.5+vx*.5;v.vy=v.vy*.5+vy*.5;v.x=a.x;v.y=a.y;
}
const pack=a=>({vx:Math.round(a.v47?.vx||0),vy:Math.round(a.v47?.vy||0),x:r1(a.x),y:r1(a.y),a:r3(a.a||0),hp:Math.round(a.hp),mx:a.max,pf:a.pvHero===a.skin?(a.pvFinal||undefined):undefined,mp:Math.round(a.mp),st:Math.round(a.st),g:a.guard?1:0,mv:a.moving?1:0,cd:a.kit.map(id=>Math.round((a.cd[id]||0)*100)/100)});

/* ---------- Cruzada: estado da fase para os navegadores (monstros, tiros, bombas, comida, câmera e peças) ---------- */
let czId=1,czBan=[];
function watchBanner(){   // cartazes da fase ("ONDA 1/4", "PRISMAS DO TRONO"…) viram eventos para os jogadores
 try{const mo=new window.MutationObserver(registros=>{const el=document.getElementById('arcBanner');if(el&&registros.some(r=>r.target===el||[...r.addedNodes].includes(el))&&/\bshow\b/.test(el.className)&&el.innerHTML)czBan.push(el.innerHTML)});
  const alvo=document.getElementById('battle')||document.body;mo.observe(alvo,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})}catch(e){}
}
function packCruz(){
 const S=window.ArcadeAPI&&ArcadeAPI.S;if(!S)return null;
 const mobs=S.mobs.map(a=>{
  if(!a._cid)a._cid=czId++;
  const m=a.mob,pz=ArcadeAPI.mobPose(a);
  const dados=[a._cid,r1(a.x),r1(a.y),Math.round(a.hp),a.max,m.type,m.small?1:0,Math.cos(m.face)<0?1:0,pz.name,pz.i,m.kind||'',m.chefe?1:0,Math.round(m.shield||0),(a.flash>0||m.flash>0)?1:0,r3(m.t||0)];
  if(m.entrada){const {inicio,fim,borda,posicaoDireta}=m.entrada;dados.push([r1(borda),r3((a.x-inicio)/(fim-inicio)),posicaoDireta?1:0]);}
  return dados;
 });
 const out={ph:S.phase,w:S.wave,sala:S.sala,visita:S.visita,selos:S.selos,fade:S.transicao?r3(S.transicao.t):null,restam:S.mobs.length+S.queue.length,fx:S.pecas?.fx||[],cam:Math.round(S.camX),lk:S.lockCx==null?null:Math.round(S.lockCx),nt:S.nextTrig,bo:S.bossOn?1:0,k:S.kills,
  mo:mobs,pr:S.proj.map(o=>[r1(o.x),r1(o.y),Math.round(o.vx),Math.round(o.vy),o.r,r3(o.t),o.homing?1:0]),
  bm:S.bombs.map(bm=>[r1(bm.x),r1(bm.y),r3(bm.t),bm.dur,bm.r,bm.owner&&bm.owner.mob&&bm.owner.mob.chefe?1:0]),
  fd:S.food.map(f=>[f.kind,r1(f.x),r1(f.y)]),pc:window.CruzadaPecas?CruzadaPecas.pack():null};
 if(czBan.length){out.ba=czBan.splice(0).slice(-2)}
 return out;
}
// cada jogador recebe "h" = o rival e "g" = ele mesmo (é o mesmo formato que o convidado da sala recebe do anfitrião)
function snap(){
 const c=r3(count),tm=r1(time);
 if(SRV.cruz){const m={t:'snap',st:state,c,tm,a:SL.map(a=>({...pack(a),hr:r3(a.hitReact||0),ha:r3(a.hitReactA||0),gd:a.blockFlash>0?1:0})),cz:packCruz()};net(-1,m);return}
 if(SRV.n>2||SRV.caca){const m={t:'snap',st:state,c,tm,a:SL.map(pack)};if(SRV.coroa)m.cw=V3Crown.pack();if(SRV.caca){m.bo=pack(b);m.hu=HuntAPI.pack()}net(-1,m);return}   // 2×2: a lista dos quatro (na ordem dos slots) vai igual para todos
 const P=pack(p),B=pack(b);
 net(0,{t:'snap',st:state,c,tm,h:B,g:P});
 net(1,{t:'snap',st:state,c,tm,h:P,g:B});
}
function winner(){
 const el=document.getElementById('resultTitle'),t=el?el.textContent:'';
 if(/é sua/.test(t))return 0;if(/aprendizado/.test(t))return 1;return -1;
}

// anti-farm: soma o dano que cada vaga causa (golpes, habilidades e clones/objetos do dono)
{const prevHit=hit;hit=function(t,n,owner){const hp0=t&&t.hp;const r=prevHit.apply(this,arguments);try{if(SRV.on&&SRV.dmg&&t&&hp0>t.hp){let o=owner;while(o&&o.owner&&SL.indexOf(o)<0)o=o.owner;const i=SL.indexOf(o);if(i>=0)SRV.dmg[i]+=hp0-t.hp}}catch{}return r}}
/* ---------- passo, fim de rodada ---------- */
const prevStep=step;
step=function(dt){
 prevStep(dt);
 if(!SRV.on)return;
 if(state==='count')SRV.roundDone=false;
 SL.forEach((a,i)=>{if(SRV.bot[i]){if(state==='fight'&&a.hp>0){try{botAI(dt,a)}catch(e){}}}else drive(a,SRV.inp[i],dt);trackVel(a,dt)});
 if(SRV.cruz&&state==='fight'){for(const a of actors.slice())if(a.mob&&a.hp>0){try{botAI(dt,a)}catch(e){}}}   // monstros da fase pensam aqui
 if(SRV.caca&&state==='fight'&&b&&b.hp>0){try{botAI(dt,b)}catch(e){}trackVel(b,dt)}   // o chefe da Caçada pensa aqui (a IA do jogo está desligada para os jogadores, mas o chefe precisa dela)
 SRV.snapT-=dt;if(SRV.snapT<=0){SRV.snapT=1/30;snap()}
 if(state==='end'&&!SRV.over){
  SRV.over=true;
  // O navegador espera w=0 na vitória da Caçada e w=1 na vitória da Cruzada.
  const w=SRV.coroa?-1:SRV.cruz?Number(SRV.pveWin):SRV.caca?Number(!SRV.pveWin):winner();
  const m={t:'over',w};
  if(SRV.coroa){const cw=V3Crown.pack();m.rk=V3Crown.rankSlots();m.hs=cw.hs;m.ks=cw.ks}
  SRV.w=SRV.coroa?m.rk[0]:w;
  net(-1,m);
 }
};
const prevEndArenaMode=endArenaMode;
endArenaMode=function(win,draw){
 const emCurso=SRV.on&&(SRV.caca||SRV.cruz)&&modeRun&&!modeRun.settled;
 const r=prevEndArenaMode.apply(this,arguments);
 if(emCurso&&modeRun.settled)SRV.pveWin=!!win&&!draw;
 return r;
};
const prevFinish=finish;
finish=function(){
 const tell=SRV.on&&!SRV.coroa&&!SRV.roundDone&&state!=='end';   // na coroa não há fim de rodada: quem cai volta sozinho
 const r=prevFinish.apply(this,arguments);
 if(tell){
  SRV.roundDone=true;const tm=r1(time);
  const af={ad:(SRV.dmg||[]).map(Math.round),ac:SRV.ac||[]};   // anti-farm: dano e ações por vaga até aqui
  if(SRV.n>2){net(-1,{t:'end',a:SL.map(pack),tm,...af})}
  else{const P=pack(p),B=pack(b);net(0,{t:'end',h:B,g:P,tm,...af});net(1,{t:'end',h:P,g:B,tm,...af})}
 }
 return r;
};
SRV.tick=function(dt){step(dt)};
// só nos testes (TESTE=1 no servidor): ajusta a vida para acabar a rodada rápido
SRV.debug=function(m){
 if(m.item&&SL[m.item[0]]&&window.ItensV85)ItensV85.equip(SL[m.item[0]],m.item[1]||null);   // (testes) define o item de uma vaga
 if(m.cz&&SRV.cruz&&window.ArcadeAPI){const S=ArcadeAPI.S;if(S){if(m.cz.cam!=null)S.camX=m.cz.cam;if(m.cz.nt!=null)S.nextTrig=m.cz.nt;if(m.cz.phase)S.phase=m.cz.phase;if(m.cz.x!=null)SL.forEach(a=>{a.x=m.cz.x});if(m.cz.prismas&&window.CruzadaPecas&&CruzadaPecas.P){for(const q of CruzadaPecas.P.pecas)if(q.tipo==='prismas'){q.estado='ok';q.aberta=true}}if(m.cz.matar)for(const a of S.mobs)a.hp=0}}   // (testes) pula etapas da Cruzada
 if(m.tp){const a=SL[m.tp[0]];if(a){a.x=m.tp[1];a.y=m.tp[2]}}   // teleporta uma vaga (testes)
 if(m.kill!=null&&SL[m.kill]){const v=SL[m.kill];v.lastHitBy=m.by!=null?SL[m.by]:null;v.hp=0}
 if(m.time!=null)time=+m.time;if(m.hp0!=null)p.hp=+m.hp0;if(m.hp1!=null)b.hp=+m.hp1;if(m.hps)SL.forEach((a,i)=>{if(m.hps[i]!=null)a.hp=+m.hps[i]})};
})();
