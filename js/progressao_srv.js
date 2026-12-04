'use strict';
/*
 * Progressão guardada pelo servidor (cliente). Ver servidor/progressao.cjs.
 *  - Com conta no servidor, quem concede XP, moedas e pontos é o servidor (no fim de cada partida online). Partidas offline não dão progresso.
 *  - O servidor devolve o estado ("prog"): moedas, cristais, nível/XP dos campeões, nível da conta e passivas. Este módulo o copia para o aparelho.
 *  - Antes do servidor confirmar, o que o aparelho ganha sozinho é desligado (award local) para não aparecer ganho que depois some.
 */
(function(){
if(typeof account==='undefined')return;
// o servidor é o único que concede XP, moedas e pontos: o ganho offline fica desligado para todos (menos nos testes automáticos)
const ativo=()=>!/[?&]allheroes=1/.test(location.search)&&!/[?&]progoff=1/.test(location.search);
const temConta=()=>{try{return !!(window.ContaSrv&&ContaSrv.tem())}catch{return false}};
let hojeSrv=null;
let ultimo=null;
let primeiraVitoria;
function primeiraVitoriaDisponivel(){
 const hojeBrasilia=Number(new Date(Date.now()-3*3600e3).toISOString().slice(0,10).replace(/-/g,''));
 return primeiraVitoria!==undefined&&primeiraVitoria!==hojeBrasilia;
}
function aplicar(p,enviado){
 if(!p||typeof p!=='object')return;
 if(Object.hasOwn(p,'primeiraVitoria'))primeiraVitoria=p.primeiraVitoria;
 hojeSrv={hoje:p.hoje||null,pres:p.pres||null};
 try{
  if(Number.isFinite(p.coins))account.coins=p.coins;
  if(Number.isFinite(p.crystals))account.crystals=p.crystals;
  if(p.heroLv&&typeof p.heroLv==='object')account.heroLv=JSON.parse(JSON.stringify(p.heroLv));
  if(p.conta&&typeof p.conta==='object')account.conta={...account.conta,...p.conta};
  // Prêmios e resgates podem chegar com uma cópia anterior ao último salvamento.
  if(enviado!==undefined&&p.passiva&&typeof p.passiva==='object'){
   const remotas=JSON.parse(JSON.stringify(p.passiva));
   account.passiva=window.ContaSrv?.aplicarPassivas(remotas,account.passiva,enviado)??remotas;
  }
  try{saveAccount()}catch{}
  try{refreshWallet&&refreshWallet()}catch{}
  try{window.RetencaoSync&&RetencaoSync(hojeSrv)}catch{}
 }catch(e){console.error('[Eldoria] progressão',e)}
}
function premio(m){
 if(!m||!m.prog)return;
 ultimo=m;
 aplicar(m.prog);
 try{if(window.ContaSrv&&ContaSrv.versaoProg)ContaSrv.versaoProg(m.prog.v)}catch{}
 const nome=h=>{try{return CHAMPIONS[h].name}catch{return 'Campeão'}};
 const partes=[];
 if(!m.ganhou){partes.push(m.motivo==='limite'?'Você já recebeu a recompensa de hoje neste modo (só a 1ª vitória do dia paga).':m.motivo==='derrota'?'Sem recompensa: neste modo só a 1ª vitória do dia paga.':'Sem recompensa nesta partida (repetida contra a mesma pessoa).')}
 else{
  if(m.moedas>0)partes.push(`+${m.moedas} moedas`);
  const herois=m.herois||(m.heroi?[m.heroi]:[]);
  for(const h of herois){
   partes.push(h.maxed&&!h.ups?`${nome(h.id)} no nível máximo`:`${nome(h.id)} +${h.ganho} XP${h.ups?` · NÍVEL ${h.lv}!`:''}`);
  }
  if(m.conta)partes.push(`conta +${m.conta.ganho} XP${m.primeira?' (1ª vitória do dia: em dobro)':''}${m.conta.ups?` · NÍVEL ${m.conta.lv}!`:''}`);
 }
 const txt='Servidor: '+partes.join(' · ');
 try{const el=document.getElementById('resultText');if(el&&!/Servidor:/.test(el.textContent))el.textContent=el.textContent+' '+txt}catch{}
 try{toast(txt)}catch{}
}
// ganhos feitos no aparelho ficam desligados enquanto a conta do servidor existe
if(typeof awardMatchCoins==='function'){const prev=awardMatchCoins;awardMatchCoins=function(){if(ativo())return 0;return prev.apply(this,arguments)}}
// resgates (presente, metas, baú): o servidor confere e paga
async function acao(nome,id){
 if(!temConta())return{ok:false,erro:'sem-conta'};
 try{
  const r=await ContaSrv.post('/conta/acao',{codigo:ContaSrv.codigo(),acao:nome,id});
  if(r&&r.prog){aplicar(r.prog);try{ContaSrv.versaoProg(r.prog.v)}catch{}}
  return r||{ok:false};
 }catch{return{ok:false,erro:'offline'}}
}
window.ProgSrv={ativo,temConta,aplicar,premio,acao,primeiraVitoriaDisponivel,hoje:()=>hojeSrv,ultimo:()=>ultimo};
})();
