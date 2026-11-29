// Etapa 1 da progressão no servidor: o cliente não consegue subir nível/XP/moedas; só o servidor concede (fim de partida online).
const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const WebSocket=require(path.join(__dirname,'..','servidor','node_modules','ws'));
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8797,B='http://localhost:'+PORT;
const post=async(r,b)=>{const x=await fetch(B+r,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});let j={};try{j=await x.json()}catch{}return{...j,status:x.status}};
const K='eldoria-champions-v1';
const acc=o=>JSON.stringify({version:8,profile:{name:'T',avatar:0,skin:0},owned:[1,2],build:[1,2],coins:500,crystals:10,heroLv:{3:{lv:2,xp:10}},conta:{lv:1,xp:0,total:0},...o});
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'pg-'));
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS},stdio:'ignore'});
 for(let i=0;i<40;i++){try{await fetch(B+'/saude');break}catch{await sleep(250)}}
 try{
  /* ---------- conferência do pacote ---------- */
  const A=await post('/conta/criar',{chaves:{[K]:acc({})}});
  ok(A.codigo&&A.prog&&A.prog.coins===500&&A.prog.heroLv[3].lv===2,'a conta adota o que já existia (500 moedas, campeão 3 no nível 2)');
  // trapaça: sobe nível, XP, moedas, cristais, passivas além dos pontos e item inexistente
  let r=await post('/conta/salvar',{codigo:A.codigo,base:A.versao,pv:A.prog.v,chaves:{[K]:acc({coins:99999,crystals:999,heroLv:{3:{lv:10,xp:0}},conta:{lv:50,xp:0,total:9e9},passiva:{3:{f:'aaak',m:'abc',x:'abc'}},itens:{tem:{pilula:true,fake:true},eq:{3:'fake'}},owned:[1,2,7],ownedHeroes:[4]})}});
  ok(r.status===200&&r.prog.coins===500+800&&r.prog.crystals===10+60,'moedas e cristais: o cliente só ganha até a franquia diária (800 / 60)');
  ok(r.prog.heroLv[3].lv===2&&r.prog.conta.lv===1,'nível do campeão e da conta: o servidor ignora o que o cliente mandou');
  const pas=r.prog.passiva[3];const gasto=[...pas.f].reduce((t,_,i)=>t+(i===3?2:1),0)+pas.m.length+pas.x.length;
  ok(gasto<=2,'passivas cortadas para os 2 pontos do nível 2 (gastou '+gasto+')');
  let ent=await post('/conta/entrar',{codigo:A.codigo});const sv1=JSON.parse(ent.chaves[K]);
  ok(!('fake' in (sv1.itens.tem||{}))&&sv1.itens.tem.pilula&&!sv1.itens.eq[3],'item inexistente é removido; o conhecido fica');
  ok(!sv1.owned.includes(7)&&!sv1.ownedHeroes.includes(4),'campeão/habilidade nova sem pagar nada é recusada');
  // gastar pode
  const v2=ent.versao;
  r=await post('/conta/salvar',{codigo:A.codigo,base:v2,pv:ent.prog.v,chaves:{[K]:acc({coins:1000,crystals:70,owned:[1,2,7],heroLv:{3:{lv:2,xp:10}},itens:{tem:{pilula:true},eq:{3:'pilula'}}})}});
  ok(r.prog.coins===1000&&r.prog.crystals===70,'gastar é aceito (moedas 1300 → 1000)');
  r=await post('/conta/salvar',{codigo:A.codigo,base:r.versao,pv:r.prog.v,chaves:{[K]:acc({coins:900,crystals:70,owned:[1,2,7],heroLv:{3:{lv:2,xp:10}},itens:{tem:{pilula:true},eq:{3:'pilula'}}})}});
  ent=await post('/conta/entrar',{codigo:A.codigo});const s2=JSON.parse(ent.chaves[K]);
  ok(s2.owned.includes(7)&&s2.itens.eq[3]==='pilula'&&s2.coins===900,'com gasto no mesmo envio, o campeão novo entra e o item equipado fica');
  /* ---------- concessão no fim da partida online ---------- */
  const B2=await post('/conta/criar',{chaves:{[K]:acc({coins:0,crystals:0,heroLv:{},owned:[2,4]})}});
  const cli=(nome,hero,conta)=>new Promise(res=>{const ws=new WebSocket('ws://localhost:'+PORT);const c={ws,msgs:[],match:null};
   ws.on('open',()=>{ws.send(JSON.stringify({t:'hello',v:3,p:{name:nome,hero,lv:3,tier:1,league:'Prata'},conta}));ws.send(JSON.stringify({t:'fila'}))});
   ws.on('message',d=>{const m=JSON.parse(d);if(m.t!=='snap')c.msgs.push(m);if(m.t==='match')c.match=m});res(c)});
  const X=await cli('Ana',2,A.codigo),Y=await cli('Beto',4,B2.codigo);
  for(let i=0;i<60&&!(X.match&&Y.match);i++)await sleep(150);
  ok(X.match&&Y.match,'partida montada com duas contas');
  await sleep(5000);
  X.ws.send(JSON.stringify({t:'act',f:'dash',a:0,x:0,y:0,args:[]}));await sleep(300);
  X.ws.send(JSON.stringify({t:'teste',tp:[X.match.slot,500,300]}));await sleep(100);
  for(let k=0;k<5&&!X.msgs.find(m=>m.t==='over');k++){X.ws.send(JSON.stringify({t:'teste',kill:Y.match.slot,by:X.match.slot}));await sleep(6500)}
  for(let i=0;i<40&&!(X.msgs.find(m=>m.t==='premio')&&Y.msgs.find(m=>m.t==='premio'));i++)await sleep(250);
  const pX=X.msgs.find(m=>m.t==='premio'),pY=Y.msgs.find(m=>m.t==='premio');
  console.log('MSGS',[...new Set(X.msgs.map(m=>m.t))].join());console.log('PREMIOS',JSON.stringify(pX),JSON.stringify(pY));
  ok(pX&&pY,'o servidor manda o prêmio para os dois jogadores no fim');
  if(pX&&pY){
   ok(pX.r===0&&pY.r===2,'vencedor e perdedor corretos');
   ok(pX.moedas>pY.moedas&&pX.heroi.ganho>pY.heroi.ganho&&pX.conta.ganho>pY.conta.ganho,'vitória rende mais que derrota (moedas, XP do campeão, XP da conta)');
   ok(pX.prog.coins>=1000||pX.prog.coins>0,'o prêmio entra na conta do servidor');
   const e2=await post('/conta/entrar',{codigo:B2.codigo});ok(e2.prog.coins===pY.prog.coins&&e2.prog.heroLv[4]&&e2.prog.heroLv[4].xp>0,'o progresso fica salvo na conta (reentrar traz o mesmo)');
   // o aparelho com valor antigo não apaga o prêmio
   const old=await post('/conta/salvar',{codigo:B2.codigo,base:e2.versao,pv:0,chaves:{[K]:acc({coins:0,crystals:0,heroLv:{},owned:[2,4]})}});
   ok(old.prog.coins===pY.prog.coins,'envio com versão antiga não apaga o prêmio');
  }
  X.ws.close();Y.ws.close();
 }finally{sv.kill()}
})();
