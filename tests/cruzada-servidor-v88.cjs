// Cruzada no servidor (etapa A): senha, fila de dupla, a fase rodando no servidor, estado enviado aos jogadores, vitória e prêmio.
const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const WebSocket=require(path.join(__dirname,'..','servidor','node_modules','ws'));
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const { atravessar }=require('./cruzada-rota.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8799,B='http://localhost:'+PORT;
const post=async(r,b)=>{const x=await fetch(B+r,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});let j={};try{j=await x.json()}catch{}return{...j,status:x.status}};
const K='eldoria-champions-v1';
const acc=()=>JSON.stringify({version:8,profile:{name:'T',avatar:0,skin:0},owned:[1,2],build:[1,2],coins:0,crystals:0,heroLv:{},conta:{lv:1,xp:0,total:0}});
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'cz-'));
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,CRUZADA_PIN:'3108',PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS,ESPERA_COOP:'15000'},stdio:'ignore'});
 let aquecido=false;
 for(let i=0;i<160&&!aquecido;i++){
  try{const saude=await (await fetch(B+'/saude')).json();aquecido=saude.aquecidas>0}catch{}
  if(!aquecido)await sleep(250);
 }
 const cli=(nome,hero,conta,pin)=>new Promise(res=>{const ws=new WebSocket('ws://localhost:'+PORT);const c={ws,msgs:[],match:null,snap:null};
  ws.on('open',()=>{ws.send(JSON.stringify({t:'hello',v:3,p:{name:nome,hero,lv:3,tier:1,league:'Prata'},conta}));ws.send(JSON.stringify({t:'fila',modo:'cruzada',pin}))});
  ws.on('message',d=>{const m=JSON.parse(d);if(m.t==='snap')c.snap=m;else c.msgs.push(m);if(m.t==='match')c.match=m});res(c)});
 try{
  if(!aquecido)throw new Error('Nenhuma thread de partida ficou pronta a tempo');
  /* ---------- senha ---------- */
  ok((await post('/conta/cruzada_pin',{pin:'0000'})).status===403,'senha errada é recusada pelo servidor');
  ok((await post('/conta/cruzada_pin',{pin:'3108'})).ok===true,'senha 3108 é aceita');
  const Z=await cli('Zé',2,null,'errada');await sleep(800);
  ok(Z.msgs.some(m=>m.t==='erro'&&m.m==='pin')&&!Z.match,'sem a senha certa a fila da Cruzada recusa');Z.ws.close();
  /* ---------- fila com 2 contas ---------- */
  const A=await post('/conta/criar',{chaves:{[K]:acc()}}),Bc=await post('/conta/criar',{chaves:{[K]:acc()}});
  const X=await cli('Ana',2,A.codigo,'3108'),Y=await cli('Beto',4,Bc.codigo,'3108');
  for(let i=0;i<160&&!(X.match&&Y.match);i++)await sleep(150);
  ok(X.match&&Y.match&&X.match.modo==='cruzada','duas pessoas formam a dupla da Cruzada');
  for(let i=0;i<100&&!(X.snap?.cz&&Y.snap?.cz);i++)await sleep(100);
  if(!X.snap?.cz||!Y.snap?.cz)throw new Error('A dupla não recebeu o estado da Cruzada');
  ok(X.snap&&X.snap.cz&&Array.isArray(X.snap.a)&&X.snap.a.length===2,'o servidor manda o estado da fase (dois jogadores + dados da Cruzada)');
  ok(X.snap.tm>357&&X.snap.tm<=360&&Y.snap.tm>357&&Y.snap.tm<=360,'as duas vagas recebem o cronômetro de 6 minutos do servidor');
  ok(X.snap.cz&&X.snap.cz.pc&&X.snap.cz.sala==='galeria'&&X.snap.cz.pc.q.length===2,'o estado traz a Galeria e suas peças (raios e prismas)');
  /* ---------- pula para a 1ª onda e depois para o Capitão ---------- */
  for(let i=0;i<100&&X.snap.st!=='fight';i++)await sleep(100);
  X.ws.send(JSON.stringify({t:'in',vw:1420}));
  Y.ws.send(JSON.stringify({t:'in',vw:1700}));
  await sleep(150);
  X.ws.send(JSON.stringify({t:'teste',cz:{cam:900,nt:0,x:780}}));
  let fora;
  for(let i=0;i<75&&!fora;i++){
   fora=X.snap.cz.mo.find(m=>m[15]?.[2]===1&&m[8]==='walk'&&m[1]>m[15][0]);
   if(!fora)await sleep(40);
  }
  ok(fora?.[15][0]===1750,'o monstro começa fora da largura do aparelho maior');
  if(fora){
   const id=fora[0];
   let chegou;
   for(let i=0;i<80;i++){
    chegou=X.snap.cz.mo.find(m=>m[0]===id);
    if(chegou&&!chegou[15])break;
    await sleep(100);
   }
   ok(chegou&&!chegou[15]&&chegou[1]<fora[15][0],'o mesmo monstro atravessa a lateral até a área de combate');
  }
  ok(X.snap.cz.ph==='fight'&&X.snap.cz.mo.length>0,'ao chegar na 1ª onda, os monstros aparecem no estado ('+X.snap.cz.mo.length+')');
  const m0=X.snap.cz.mo[0];ok(m0.length>=14&&typeof m0[8]==='string','cada monstro traz posição, vida, tipo e pose');
  await atravessar({
   ordem:['arquivo','arsenal'],
   enviar:m=>X.ws.send(JSON.stringify({t:'teste',...m})),
   aguardar:async esperado=>{
    for(let i=0;i<75;i++){
     if([X,Y].every(c=>Object.entries(esperado).every(([k,v])=>c.snap?.cz?.[k]===v)))return;
     await sleep(100);
    }
    throw new Error('Sala não sincronizada: '+JSON.stringify(esperado)+' / '+JSON.stringify(X.snap?.cz));
   }
  });
  ok(X.snap.cz.selos===3&&X.snap.cz.visita===6,'só os dois selos liberam a antecâmara no servidor');
  ok(X.snap.cz.mo.some(m=>m[11]===1),'o Capitão Cristalino surge no estado ('+JSON.stringify(X.snap.cz.mo.map(m=>m[5]+(m[11]?'*':''))));
  X.ws.send(JSON.stringify({t:'teste',cz:{matar:true}}));await sleep(500);   // derruba o Capitão
  for(let i=0;i<60&&!X.msgs.some(m=>m.t==='over');i++)await sleep(250);
  const ov=X.msgs.find(m=>m.t==='over');
  ok(ov&&ov.w===1,'derrotado o Capitão e aberto o portão, o servidor declara vitória');
  for(let i=0;i<40&&!X.msgs.some(m=>m.t==='premio');i++)await sleep(250);
  const pr=X.msgs.find(m=>m.t==='premio'),pr2=Y.msgs.find(m=>m.t==='premio');
  console.log('PREMIO',JSON.stringify(pr&&{r:pr.r,modo:pr.modo,ganhou:pr.ganhou,moedas:pr.moedas}));
  ok(pr&&pr.modo==='cruzada'&&pr.ganhou&&pr.moedas>=160&&pr2&&pr2.ganhou,'os dois jogadores recebem o prêmio da Cruzada (1ª vitória do dia)');
  ok([pr,pr2].every(m=>m?.conta?.ganho===100&&m?.heroi?.ganho===160),'os dois recebem 100 XP de conta na primeira vitória elegível e 160 XP de campeão');
  X.ws.close();Y.ws.close();
 }finally{sv.kill()}
})();
