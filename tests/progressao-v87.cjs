// Etapa 1 da progressão no servidor: o cliente não consegue subir nível/XP/moedas; só o servidor concede (fim de partida online).
const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const WebSocket=require(path.join(__dirname,'..','servidor','node_modules','ws'));
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8797,B='http://localhost:'+PORT;
const post=async(r,b)=>{const x=await fetch(B+r,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});let j={};try{j=await x.json()}catch{}return{...j,status:x.status}};
const K='eldoria-champions-v1';
const acc=o=>JSON.stringify({version:8,profile:{name:'T',avatar:0,skin:0},owned:[1,2],build:[1,2],coins:500,crystals:10,heroLv:{3:{lv:2,xp:10},2:{lv:10,xp:0}},conta:{lv:1,xp:0,total:0},...o});
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'pg-'));
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS,ESPERA_BOT:'1500'},stdio:'ignore'});
 for(let i=0;i<80;i++){
  try{const saude=await (await fetch(B+'/saude')).json();if(saude.aquecidas>0)break}catch{}
  await sleep(250);
 }
 try{
  /* ---------- conferência do pacote ---------- */
  const A=await post('/conta/criar',{chaves:{[K]:acc({})}});
  ok(A.codigo&&A.prog&&A.prog.coins===500&&A.prog.heroLv[3].lv===2,'a conta adota o que já existia (500 moedas, campeão 3 no nível 2)');
  // trapaça: sobe nível, XP, moedas, cristais, passivas além dos pontos e item inexistente
  let r=await post('/conta/salvar',{codigo:A.codigo,base:A.versao,pv:A.prog.v,chaves:{[K]:acc({coins:99999,crystals:999,heroLv:{3:{lv:10,xp:0}},conta:{lv:50,xp:0,total:9e9},passiva:{3:{f:'aaak',m:'abc',x:'abc'}},itens:{tem:{pilula:true,fake:true},eq:{3:'fake'}},owned:[1,2,7],ownedHeroes:[4]})}});
  ok(r.status===200&&r.prog.coins===500&&r.prog.crystals===10+200,'moedas: o cliente não ganha nada; cristais só até a franquia diária (200)');
  ok(r.prog.heroLv[3].lv===2&&r.prog.conta.lv===1,'nível do campeão e da conta: o servidor ignora o que o cliente mandou');
  const pas=r.prog.passiva[3];const gasto=[...pas.f].reduce((t,_,i)=>t+(i===3?2:1),0)+pas.m.length+pas.x.length;
  ok(gasto<=2,'passivas cortadas para os 2 pontos do nível 2 (gastou '+gasto+')');
  let ent=await post('/conta/entrar',{codigo:A.codigo});const sv1=JSON.parse(ent.chaves[K]);
  ok(!('fake' in (sv1.itens.tem||{}))&&sv1.itens.tem.pilula&&!sv1.itens.eq[3],'item inexistente é removido; o conhecido fica');
  ok(!sv1.owned.includes(7)&&!sv1.ownedHeroes.includes(4),'campeão/habilidade nova sem pagar nada é recusada');
  // gastar pode
  const v2=ent.versao;
  r=await post('/conta/salvar',{codigo:A.codigo,base:v2,pv:ent.prog.v,chaves:{[K]:acc({coins:300,crystals:70,owned:[1,2,7],heroLv:{3:{lv:2,xp:10}},itens:{tem:{pilula:true},eq:{3:'pilula'}}})}});
  ok(r.prog.coins===300&&r.prog.crystals===70,'gastar é aceito (moedas 500 → 300)');
  r=await post('/conta/salvar',{codigo:A.codigo,base:r.versao,pv:r.prog.v,chaves:{[K]:acc({coins:200,crystals:70,owned:[1,2,7],heroLv:{3:{lv:2,xp:10}},itens:{tem:{pilula:true},eq:{3:'pilula'}}})}});
  ent=await post('/conta/entrar',{codigo:A.codigo});const s2=JSON.parse(ent.chaves[K]);
  ok(s2.owned.includes(7)&&s2.itens.eq[3]==='pilula'&&s2.coins===200,'com gasto no mesmo envio, o campeão novo entra e o item equipado fica');
  const I=await post('/conta/criar',{chaves:{[K]:acc({itens:{tem:{pilula:true},eq:{0:'escudo',2:'chakra',3:'escudo',4:'fake'}}})}});
  const lerItens=r=>JSON.parse(r.chaves[K]).itens;
  let armario=lerItens(await post('/conta/entrar',{codigo:I.codigo}));
  ok(JSON.stringify(armario.eq)===JSON.stringify({0:'escudo',2:'chakra'})&&!armario.tem.escudo,'servidor guarda os itens grátis equipados sem registrar compras, com um campeão por item');
  let iSave=await post('/conta/salvar',{codigo:I.codigo,base:I.versao,pv:I.prog.v,chaves:{[K]:acc({})}});
  armario=lerItens(await post('/conta/entrar',{codigo:I.codigo}));
  ok(iSave.ok&&armario.eq[0]==='escudo'&&armario.eq[2]==='chakra','pacote antigo sem armário preserva os itens da conta');
  iSave=await post('/conta/salvar',{codigo:I.codigo,base:iSave.versao,pv:I.prog.v,chaves:{[K]:acc({itens:{tem:{pilula:true},eq:{2:'chakra'}}})}});
  armario=lerItens(await post('/conta/entrar',{codigo:I.codigo}));
  ok(iSave.ok&&!armario.eq[0]&&armario.eq[2]==='chakra','remoção explícita fica salva e mantém o item de outro campeão');
  /* ---------- concessão no fim da partida online ---------- */
  const B2=await post('/conta/criar',{chaves:{[K]:acc({coins:0,crystals:0,heroLv:{},owned:[2,4]})}});
  const cli=(nome,hero,conta,modo)=>new Promise(res=>{const ws=new WebSocket('ws://localhost:'+PORT);const c={ws,msgs:[],match:null};
   ws.on('open',()=>{ws.send(JSON.stringify({t:'hello',v:3,p:{name:nome,hero,lv:3,tier:1,league:'Prata'},conta}));ws.send(JSON.stringify({t:'fila',modo}))});
   ws.on('message',d=>{const m=JSON.parse(d);if(m.t!=='snap')c.msgs.push(m);else c.snap=m;if(m.t==='match')c.match=m});res(c)});
  const X=await cli('Ana',2,A.codigo),Y=await cli('Beto',4,B2.codigo);
  for(let i=0;i<60&&!(X.match&&Y.match);i++)await sleep(150);
  ok(X.match&&Y.match,'partida montada com duas contas');
  for(let i=0;i<50&&!X.snap?.g;i++)await sleep(100);
  ok(X.snap&&X.snap.g.mx>1150,'online: o campeão nível 10 da conta entra com mais vida ('+(X.snap&&X.snap.g.mx)+' > 1000)');
  ok(X.snap&&X.snap.h.mx===1000,'o rival sem nível fica com 1000');
  await sleep(3500);
  X.ws.send(JSON.stringify({t:'act',f:'dash',a:0,x:0,y:0,args:[]}));await sleep(300);
  X.ws.send(JSON.stringify({t:'teste',tp:[X.match.slot,500,300]}));await sleep(100);
  for(let k=0;k<5&&!X.msgs.find(m=>m.t==='over');k++){X.ws.send(JSON.stringify({t:'teste',kill:Y.match.slot,by:X.match.slot}));await sleep(6500)}
  for(let i=0;i<40&&!(X.msgs.find(m=>m.t==='premio')&&Y.msgs.find(m=>m.t==='premio'));i++)await sleep(250);
  const pX=X.msgs.find(m=>m.t==='premio'),pY=Y.msgs.find(m=>m.t==='premio');
  console.log('MSGS',[...new Set(X.msgs.map(m=>m.t))].join());console.log('PREMIOS',JSON.stringify(pX),JSON.stringify(pY));
  ok(pX&&pY,'o servidor manda o prêmio para os dois jogadores no fim');
  if(pX&&pY){
   ok(pX.r===0&&pY.r===2,'vencedor e perdedor corretos');
   ok(pX.moedas>pY.moedas&&(pX.heroi.maxed||pX.heroi.ganho>pY.heroi.ganho)&&pX.conta.ganho>pY.conta.ganho,'vitória rende mais que derrota (moedas, XP do campeão, XP da conta)');
   ok(pX.prog.coins>200,'o prêmio entra na conta do servidor');
   const e2=await post('/conta/entrar',{codigo:B2.codigo});ok(e2.prog.coins===pY.prog.coins&&e2.prog.heroLv[4]&&e2.prog.heroLv[4].xp>0,'o progresso fica salvo na conta (reentrar traz o mesmo)');
   // o aparelho com valor antigo não apaga o prêmio
   const old=await post('/conta/salvar',{codigo:B2.codigo,base:e2.versao,pv:0,chaves:{[K]:acc({coins:0,crystals:0,heroLv:{},owned:[2,4]})}});
   ok(old.prog.coins===pY.prog.coins,'envio com versão antiga não apaga o prêmio');
  }
  /* ---------- presente, metas e baú: só o servidor decide ---------- */
  const e3=await post('/conta/entrar',{codigo:B2.codigo});
  ok(e3.prog.hoje.matches===1&&e3.prog.hoje.wins===0,'o servidor contou 1 partida (e 0 vitórias) para a conta que perdeu');
  let g1=await post('/conta/acao',{codigo:B2.codigo,acao:'presente'});const c0=g1.prog&&g1.prog.coins;
  ok(g1.ok&&g1.premio.c===50&&g1.prog.pres.streak===1&&g1.prog.pres.hoje,'presente do dia 1: 50 moedas, sequência 1');
  g1=await post('/conta/acao',{codigo:B2.codigo,acao:'presente'});ok(!g1.ok&&g1.erro==='ja','o mesmo presente não sai duas vezes no dia');
  let m1=await post('/conta/acao',{codigo:B2.codigo,acao:'meta',id:'wins'});ok(!m1.ok&&m1.erro==='falta','meta "ganhe 2 duelos" sem vitórias: recusada');
  m1=await post('/conta/acao',{codigo:B2.codigo,acao:'meta',id:'inventada'});ok(!m1.ok,'meta inexistente: recusada');
  m1=await post('/conta/acao',{codigo:B2.codigo,acao:'bau'});ok(!m1.ok&&m1.erro==='falta','baú sem 3 metas: recusado');
  const P=require(path.join(__dirname,'..','servidor','progressao.cjs'));const cc={chaves:{}},d0=Date.UTC(2026,5,10,15);
  const a1=P.acao(cc,'presente','',d0),a2=P.acao(cc,'presente','',d0+864e5),a3=P.acao(cc,'presente','',d0+3*864e5);
  ok(a1.premio.c===50&&a2.premio.c===60&&a3.premio.c===50,'sequência: dia seguinte sobe (60), pular um dia volta ao dia 1 (50)');
  cc.prog.hoje.wins=2;cc.prog.hoje.matches=4;cc.prog.hoje.dano=3000;const dd=cc.prog.hoje.d;
  const t1=['wins','matches','damage'].map(id=>P.acao(cc,'meta',id,d0+3*864e5));ok(t1.every(x=>x.ok),'com os contadores do servidor, as 3 metas são pagas');
  ok(!P.acao(cc,'meta','wins',d0+3*864e5).ok,'meta já resgatada não paga de novo');
  const b1=P.acao(cc,'bau','',d0+3*864e5);ok(b1.ok&&b1.premio.g===20&&!P.acao(cc,'bau','',d0+3*864e5).ok,'baú: 20 cristais uma vez só');
  /* ---------- Caçada e Cruzada: só a 1ª vitória do dia paga ---------- */
  const cz={chaves:{}},t0=Date.UTC(2026,5,10,15);
  const k1=P.conceder(cz,{modo:'cacada',r:2,hero:3,f:1},t0);ok(k1.ganhou===false&&k1.motivo==='derrota','Caçada: derrota não paga');
  const k2=P.conceder(cz,{modo:'cacada',r:0,hero:3,f:1},t0);ok(k2.ganhou&&k2.moedas>=160&&k2.heroi.ganho===160,'Caçada: 1ª vitória do dia paga 160 moedas e 160 XP');
  const k3=P.conceder(cz,{modo:'cacada',r:0,hero:3,f:1},t0+3600e3);ok(k3.ganhou===false&&k3.motivo==='limite','Caçada: a 2ª vitória no mesmo dia não paga');
  const k4=P.conceder(cz,{modo:'cruzada',r:0,hero:3,f:1},t0);ok(k4.ganhou,'Cruzada tem o próprio limite diário (a 1ª vitória dela paga)');
  const k5=P.conceder(cz,{modo:'cacada',r:0,hero:3,f:1},t0+864e5);ok(k5.ganhou,'no dia seguinte volta a pagar');
  /* ---------- bots também jogam com nível e passivas ---------- */
  const SO=await cli('Solo',2,A.codigo);
  for(let i=0;i<80&&!SO.match;i++)await sleep(200);
  await sleep(1500);
  ok(SO.match&&SO.snap?.g.mx===1180&&SO.snap?.h.mx===1180,'duelo: bot e campeão humano de nível 10 têm a mesma vida base, sem pontos extras');
  SO.ws.close();
  X.ws.close();Y.ws.close();
  const T1=await cli('Nível 10',2,A.codigo,'2v2'),T2=await cli('Nível 1',4,B2.codigo,'2v2');
  for(let i=0;i<120&&!(T1.snap?.a&&T2.snap?.a);i++)await sleep(100);
  const vida=T1.snap?.a?.map(a=>a.mx);
  const esperada=T1.match?.slot===0?'1180,1000,1180,1000':'1000,1180,1000,1180';
  ok(T1.match&&T2.match&&vida?.join(',')===esperada,'equipes: cada bot acompanha o rival da vaga espelhada ('+vida+')');
  T1.ws.close();T2.ws.close();
 }finally{sv.kill()}
})();
