'use strict';
/*
 * Anti-farm (v86): impede ganhar XP, moedas e pontos de liga combinando vitórias com outro jogador.
 * Quem decide é o SERVIDOR (o celular só aplica):
 *  1) MESMO RIVAL MUITAS VEZES: contra a mesma pessoa nas últimas 24 h, 1ª–3ª partida = recompensa cheia, 4ª–5ª = metade,
 *     6ª em diante = nada (o servidor manda `rec:{f,n}` no início da partida).
 *  2) PARTIDA SEM DISPUTA: se um dos lados humanos quase não lutou (menos de 60 de dano e menos de 5 ações na partida inteira),
 *     ninguém ganha nada (o servidor manda o dano e as ações de cada vaga no fim de cada rodada).
 * Não vale contra bots nem na Caçada/Coroa (lá não há como um jogador "dar" a vitória ao outro).
 */
(function(){
 const MIN_DANO=60,MIN_ACOES=5;
 const st={on:false,f:1,n:0,ad:null,ac:null,slot:0,modo:'1v1',motivo:''};
 const O=window.OnlineV46;if(!O)return;
 const prevBegin=O.beginServer;
 O.beginServer=function(m){
  Object.assign(st,{on:!!(m&&m.rec),f:m&&m.rec?+m.rec.f:1,n:m&&m.rec?+m.rec.n:0,ad:null,ac:null,slot:m?m.slot|0:0,modo:(m&&m.modo)||'1v1',motivo:''});
  return prevBegin.apply(this,arguments);
 };
 const prevMsg=O.onMsg;
 O.onMsg=function(m){
  if(m&&m.t==='end'&&Array.isArray(m.ad)){st.ad=m.ad;st.ac=m.ac||[]}   // guarda ANTES de a rodada ser encerrada no jogo
  return prevMsg.apply(this,arguments);
 };
 const ativo=()=>{try{return st.on&&O.match&&O.match.on}catch{return false}};
 function fator(){
  if(!ativo())return 1;
  let f=st.f;st.motivo=f===0?`já foram ${st.n} partidas contra o mesmo jogador hoje`:f<1?`${st.n}ª partida contra o mesmo jogador hoje`:'';
  if(st.ad&&st.ac&&st.n>0){   // sem disputa: algum lado humano quase não lutou
   const lados=st.modo==='2v2'?[[0,1],[2,3]]:[[0],[1]];
   for(const l of lados){const d=l.reduce((s,i)=>s+(+st.ad[i]||0),0),a=l.reduce((s,i)=>s+(+st.ac[i]||0),0);if(d<MIN_DANO&&a<MIN_ACOES){f=0;st.motivo='um dos lados quase não lutou';break}}
  }
  return f;
 }
 // moedas da partida
 const prevCoins=awardMatchCoins;
 awardMatchCoins=function(base,...r){const f=fator();if(f>=1)return prevCoins.call(this,base,...r);if(f<=0)return 0;return prevCoins.call(this,Math.round(base*f),...r)};
 // pontos de liga: só partidas com recompensa cheia valem
 const prevLeague=settleLeague;
 settleLeague=function(win,draw){
  const f=fator();if(f>=1)return prevLeague.apply(this,arguments);
  return f<=0?` Partida sem recompensa (${st.motivo}): nada de XP, moedas ou pontos de liga.`:` Recompensa pela metade e sem pontos de liga (${st.motivo}).`;
 };
 window.AntiFarm={fator,estado:st,MIN_DANO,MIN_ACOES};
})();
