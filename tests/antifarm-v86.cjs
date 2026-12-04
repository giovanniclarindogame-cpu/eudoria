// Anti-farm: partidas repetidas contra a mesma pessoa perdem a recompensa; partida "sem disputa" não dá nada.
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const WebSocket=require(path.join(__dirname,'..','servidor','node_modules','ws'));
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 /* ---------- servidor: contagem por par e dano/ações no fim da rodada ---------- */
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'af-'));const PORT=8794;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'2',DADOS},stdio:'ignore'});
 for(let i=0;i<40;i++){try{await fetch('http://localhost:'+PORT+'/saude');break}catch{await sleep(250)}}
 const cli=(nome,hero)=>new Promise(res=>{const ws=new WebSocket('ws://localhost:'+PORT);const c={ws,msgs:[],match:null};
  ws.on('open',()=>{ws.send(JSON.stringify({t:'hello',v:3,p:{name:nome,hero,lv:3,tier:1,league:'Prata'}}));ws.send(JSON.stringify({t:'fila'}))});
  ws.on('message',d=>{const m=JSON.parse(d);if(m.t!=='snap')c.msgs.push(m);if(m.t==='match')c.match=m});res(c)});
 const fs_=[];let fim=null;
 try{
  for(let k=1;k<=6;k++){
   const A=await cli('Ana',2),B=await cli('Beto',4);
   for(let i=0;i<160&&!(A.match&&B.match);i++)await sleep(150);
   if(!A.match||!B.match)throw new Error('O servidor não iniciou a partida ' + k);
   fs_.push([A.match&&A.match.rec,B.match&&B.match.rec]);
   if(k===1){   // termina uma rodada: o fim traz o dano e as ações de cada vaga
    await sleep(5000);A.ws.send(JSON.stringify({t:'act',f:'dash',a:0,x:0,y:0,args:[]}));await sleep(300);A.ws.send(JSON.stringify({t:'teste',tp:[A.match.slot,500,300]}));A.ws.send(JSON.stringify({t:'teste',tp:[B.match.slot,540,300]}));await sleep(200);for(let q=0;q<4;q++){const an=A.match.slot===0?0:Math.PI;A.ws.send(JSON.stringify({t:'act',f:'rwBeginCharge',a:an,x:500,y:300,args:[an,0]}));await sleep(250);A.ws.send(JSON.stringify({t:'act',f:'rwReleaseCharge',a:an,x:500,y:300,args:[an]}));await sleep(900)}
    A.ws.send(JSON.stringify({t:'teste',kill:B.match.slot,by:A.match.slot}));await sleep(1200);
    fim=A.msgs.find(m=>m.t==='end');if(fim)fim.slotA=A.match.slot;
   }
   A.ws.close();B.ws.close();await sleep(400);
  }
 }finally{sv.kill()}
 console.log('REC',JSON.stringify(fs_.map(x=>x[0])));
 ok(fs_.every(x=>x[0]&&x[1]),'o servidor manda a decisão de recompensa para os dois jogadores');
 ok(fs_.slice(0,3).every(x=>x[0].f===1)&&fs_[3][0].f===.5&&fs_[4][0].f===.5&&fs_[5][0].f===0,'mesmo rival: 1ª–3ª cheia, 4ª–5ª metade, 6ª sem recompensa');
 ok(fs_.every(x=>x[0].f===x[1].f),'os dois lados recebem a mesma regra');
 ok(fim&&Array.isArray(fim.ad)&&fim.ac.length===2&&fim.ac[fim.slotA]>=1&&fim.ad[fim.slotA]>0,'o fim da rodada traz o dano e as ações de cada vaga ('+JSON.stringify(fim&&{ad:fim.ad,ac:fim.ac})+')');
 ok(fs.existsSync(path.join(DADOS,'pares.json')),'a contagem fica salva (sobrevive a reinício do servidor)');
 /* ---------- jogo: aplica a decisão (moedas, liga, XP) ---------- */
 const b=await chromium.launch();const errs=[];const p=await (await b.newContext()).newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8000/index.html?allheroes=1&teste=0');await p.waitForTimeout(900);await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1500);
 const R=await p.evaluate(()=>{
  const S=AntiFarm.estado,M=OnlineV46.match,out={};const on0=M.on;M.on=true;
  const caso=(f,n,ad,ac)=>{Object.assign(S,{on:true,f,n,ad,ac,modo:'1v1'});return{f:AntiFarm.fator(),liga:settleLeague(true,false)}};
  out.cheia=caso(1,1,null,null);out.metade=caso(.5,4,null,null);out.zero=caso(0,6,null,null);
  out.semDisputa=caso(1,1,[400,10],[30,1]);out.disputada=caso(1,1,[400,180],[30,12]);out.bot=caso(1,0,[400,0],[30,0]);
  M.on=false;out.fora=AntiFarm.fator();M.on=on0;S.on=false;return out});
 console.log('JOGO',JSON.stringify({c:R.cheia.f,m:R.metade.f,z:R.zero.f,s:R.semDisputa.f,d:R.disputada.f,b:R.bot.f,fora:R.fora}));
 ok(R.cheia.f===1&&!/sem recompensa|metade/.test(R.cheia.liga),'partida normal: recompensa cheia e pontos de liga');
 ok(R.metade.f===.5&&/metade/.test(R.metade.liga),'4ª partida: metade e sem pontos de liga, com aviso');
 ok(R.zero.f===0&&/sem recompensa/i.test(R.zero.liga)&&/mesmo jogador/.test(R.zero.liga),'6ª partida: nada, com o motivo');
 ok(R.semDisputa.f===0&&/quase não lutou/.test(R.semDisputa.liga),'um lado quase não lutou: ninguém ganha nada');
 ok(R.disputada.f===1,'partida disputada (os dois lutaram): recompensa normal');
 ok(R.bot.f===1,'contra bot a regra de "sem disputa" não vale');
 ok(R.fora===1,'fora do online nada muda');
 ok(errs.length===0,'nenhum erro de JavaScript '+errs.slice(0,2));
 await b.close();
})();
