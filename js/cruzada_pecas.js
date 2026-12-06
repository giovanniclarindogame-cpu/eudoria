'use strict';
/*
 * Cruzada Arcade — PEÇAS DE FASE (v88): armadilhas e puzzles únicos de cada fase, sempre em analogia ao chefe que ela representa.
 * A Caçada é o covil do chefe; a Cruzada é a marcha até ele.
 *  Fase 1 · Zorvath, "A Marcha Cristalina":
 *   - Raios de cristal: pilares disparam colunas de energia em pulsos (aviso fino → disparo). Atravesse entre os pulsos.
 *   - Prismas: 4 prismas acendem numa ordem; pise neles na mesma ordem para abrir o portão do trono. Errar causa um pulso de dano.
 *   - Piso rachado: lajotas de cristal racham e explodem; saia de cima das que brilham.
 * Cada peça é desenhada por código (brilho e formas) e troca para arte pintada quando existir em assets/cruzada_zorvath_v88/.
 * Funciona com o motor de fase de js/fase_arcade.js (estado em modeRun.stage) e no servidor (mesmo código).
 */
(function(){
if(typeof prepareArenaMode==='undefined'||typeof stepArenaMode==='undefined'||typeof integratedDepth==='undefined')return;
const TAU=Math.PI*2,BAND_TOP=214,BAND_BOT=514,BAND_MID=(BAND_TOP+BAND_BOT)/2;
// números de equilíbrio (simulação: tests/simulacao-cruzada-v88.cjs)
const CFG={jato:.17,sino:.15,poca:.035,maxSolo:3,maxDupla:4,laser:.17,laje:.10,erro:.06,ondas:1.7,capHp:2.5,capDmg:1.45,bomba:1.3,cura:0,curaPrisma:.04,curaSelo:.03,duo:1.6,trickle:7.5,trickleMax:5};   // duo: multiplicador de vida dos monstros na dupla (antes 2)
const CORES=['#ff5a7a','#ffd45a','#5ad2ff','#9dff7a'];
const ONDAS_G=[[520,['g','g','r','g','g','r']],[1130,['g','r','g','b','r','g','g']],[1800,['b','g','r','g','r','b','g','g']]];
const FORJA={hp:1.55,capHp:1.35,capDmg:1.3,ondas:1.25};   // dificuldade extra da Forja Rubra (2ª Cruzada)
const CAMPS={
 zorvath:{dir:'cruzada_zorvath_v88',rotulo:'Capitão Cristalino',alias:{},
  selos:[{bit:1,arte:'selo_arquivo',nome:'Selo do Arquivo',cor:'#78d7ff'},{bit:2,arte:'selo_arsenal',nome:'Selo do Arsenal',cor:'#ffb983'}],
  salas:{
   galeria:{nome:'Galeria dos Raios',limite:2310,porta:2230,ondas:ONDAS_G},
   encruzilhada:{nome:'Encruzilhada Imperial',limite:1100,foco:660,ondas:[]},
   arquivo:{nome:'Arquivo Cristalino',limite:1640,selo:1,altar:1180,saida:1500,ondas:[[520,['r','g','r','g','g','b','r']]]},
   arsenal:{nome:'Arsenal Imperial',limite:1970,selo:2,altar:1510,saida:1810,ondas:[[560,['b','g','g','r','g','g']],[1100,['r','b','g','r','b','g','g','r']]]},
   trono:{nome:'Antecâmara do Trono',limite:1460,ondas:[]}},
  planos:{
   galeria:[{tipo:'lasers',x0:930,x1:1370,n:5},{tipo:'lasers',x0:1560,x1:2000,n:5}],
   arquivo:[{tipo:'prismas',x:760,depois:1}],
   arsenal:[{tipo:'rachaduras',x0:200,x1:1900,passo:90,evita:[1510,1810]}],
   trono:[{tipo:'capitao',x:680,portaX:1300}]}},
 // A Forja Rubra (Kuroen): armadilhas e enigmas próprios — fendas em xadrez, sinos que badalam, poças de lava e Brasagor
 kuroen:{dir:'cruzada_forja_v89',rotulo:'Brasagor',linear:true,alias:{porta_fechada:'portao_fechado',porta_aberta:'portao_aberto'},
  selos:[],
  // marcha em linha reta (sem encruzilhada nem selos): cada sala tem outro tamanho, outra cadência de ondas e outro enigma
  salas:{
   galeria:{nome:'Galeria das Brasas',limite:2000,porta:1930,prox:'arquivo',ondas:[[480,['g','g','r','g']],[1020,['g','r','g','b','r']],[1560,['b','g','r','g','r','b']]]},
   arquivo:{nome:'Sala dos Sinos',limite:1500,porta:1420,prox:'arsenal',ondas:[[440,['r','g','r','g','b']]]},
   arsenal:{nome:'Pátio de Cinzas',limite:2200,porta:2120,prox:'trono',ondas:[[560,['b','g','g','r','g']],[1150,['r','b','g','r','b','g']],[1700,['g','r','b','g','r','b','g']]]},
   trono:{nome:'Salão do Mestre',limite:1360,ondas:[]}},
  planos:{
   galeria:[{tipo:'jatos',x0:700,x1:1760,passo:120}],
   arquivo:[{tipo:'sinos',pos:[600,790,980],depois:1,portaX:1070}],
   arsenal:[{tipo:'brasas',evita:[2120]}],
   trono:[{tipo:'capitao',variante:'mestre',x:600,portaX:1200}]}}
};
let CAMP=CAMPS.zorvath,SELOS=CAMP.selos,SALAS=CAMP.salas,PLANOS=CAMP.planos,DIR=CAMP.dir;
function usarCampanha(id){CAMP=CAMPS[id]||CAMPS.zorvath;SELOS=CAMP.selos;SALAS=CAMP.salas;PLANOS=CAMP.planos;DIR=CAMP.dir}
const ENTRADA_Y=BAND_TOP+12, ALTAR_Y=BAND_MID+24;
const FADE=.44, TRANSICAO=FADE*2;
const inStage=()=>modeRun&&modeRun.id==='stage'&&modeRun.stage;
const alvos=()=>actors.filter(a=>a.team===0&&a.hp>0);
const humanos=(S,vivos)=>vivos.filter(a=>S.servidor?!a.srvBot:a===p);
function aviso(big,small){   // mesmo cartaz da fase (#arcBanner)
 let el=document.getElementById('arcBanner');
 if(!el){el=document.createElement('div');el.id='arcBanner';el.setAttribute('role','status');const bt=document.getElementById('battle');if(!bt)return;bt.appendChild(el)}
 el.className='';void el.offsetWidth;const art=img('faixa');el.innerHTML=art?`<div class="czf" style="background-image:url(assets/${DIR}/faixa.webp?v=1)"><b>${big}</b>${small?`<small>${small}</small>`:''}</div>`:`<b>${big}</b>${small?`<small>${small}</small>`:''}`;el.className='show go';
}
function dano(a,pc,fonte){   // dano de ambiente: o dono é o "fantasma" da fase (equipe 1)
 try{const n=Math.round(a.max*pc);if(fonte&&a.inv>0)return;const P=modeRun.stage.pecas;hit(a,n,(P&&P.dono)||b,0,0)}catch(e){}
}

/* ------------------------------ montagem ------------------------------ */
function montar(def,sala='galeria'){

 if(!CAMPS[def.id])return null;
 usarCampanha(def.id);
 let plano=PLANOS[sala]||[];
 if(/[?&]sempecas=1/.test(location.search))plano=plano.filter(q=>!['lasers','rachaduras','jatos','brasas'].includes(q.tipo));   // só para a simulação de equilíbrio (compara com/sem armadilhas)
 const P={t:0,pecas:[],dono:(typeof b!=='undefined'?b:null)};   // dono do dano de ambiente: o "fantasma" da fase (b no começo)
 for(const q of plano){
  if(q.tipo==='lasers'){
   const pil=[];for(let i=0;i<q.n;i++){pil.push({x:q.x0+(q.x1-q.x0)*i/(q.n-1),off:i*.62,id:i})}
   P.pecas.push({...q,pil,periodo:3.6});
  }else if(q.tipo==='prismas'){
   const pos=[[-150,-38],[-50,42],[50,-42],[150,40]].map(([dx,dy],i)=>({x:q.x+dx,y:BAND_MID+dy,i,cor:CORES[i],lit:0}));
   const seq=[0,1,2,3].sort(()=>Math.random()-.5);
   P.pecas.push({...q,pos,seq,estado:'espera',idx:0,tm:0,mostra:0,portaX:q.x+330,aberta:false,erros:0});
  }else if(q.tipo==='rachaduras'){
   const lajes=[];   // grade fixa por toda a sala: cada laje só racha quando alguém pisa nela
   const ev=q.evita||[];
   for(let x=q.x0;x<=q.x1;x+=q.passo||90){
    if(ev.some(v=>Math.abs(x-v)<110))continue;   // pedestal do selo e porta de saída ficam livres
    for(let r=0;r<5;r++)lajes.push({x,y:BAND_TOP+(r+.5)*(BAND_BOT-BAND_TOP)/5,e:0,t:0,boom:0,rest:0,i:lajes.length});
   }
   P.pecas.push({...q,lajes});
  }else if(q.tipo==='jatos'){
   const fendas=[];let k=0;   // fendas em xadrez: um grupo avisa e jorra, depois o outro — a segurança é trocar de casa
   for(let x=q.x0;x<=q.x1;x+=q.passo,k++){
    for(let r=0;r<3;r++){
     const dx=24*Math.sin(k*2.7+r*4.1),dy=19*Math.sin(k*4.3+r*2.5);
     fendas.push({x:x+(r%2?q.passo/2:0)+dx,y:BAND_TOP+(r+.5)*100+dy,g:(k+r)%2,e:0,i:fendas.length,hit:null});
    }
   }
   P.pecas.push({...q,fendas,periodo:5.6,tempo:0});
  }else if(q.tipo==='sinos'){
   const sinos=q.pos.map((x,i)=>({x,y:BAND_MID+(i===1?-30:32),i,off:i*1.45,prog:0,mudo:false,tocou:-1}));
   P.pecas.push({...q,sinos,estado:'espera',tm:0,aberta:false,periodo:4.4});
  }else if(q.tipo==='brasas'){
   P.pecas.push({...q,pocas:[],cd:1.2});
  }else if(q.tipo==='capitao'){
   P.pecas.push({...q,estado:'espera',chefe:null,tm:0,bombT:4,aberta:false,rage:0,ciclo:0});
  }
 }
 return P;
}
function portais(S){
 const {sala,selos}=S,R=SALAS[sala];
 if(CAMP.linear){
  if(!R.prox)return [];
  const prontas=S.pecas.pecas.every(q=>q.tipo!=='sinos'||q.aberta);
  return [{x:R.porta,destino:R.prox,aberta:S.phase==='walk'&&S.nextTrig>=R.ondas.length&&prontas}];
 }
 if(sala==='galeria')return [{x:R.porta,destino:'encruzilhada',aberta:S.nextTrig>=R.ondas.length}];
 if(sala==='encruzilhada')return [
  {x:400,destino:'arquivo',aberta:true,feito:!!(selos&1)},
  {x:660,destino:'trono',aberta:selos===3},
  {x:920,destino:'arsenal',aberta:true,feito:!!(selos&2)}
 ];
 if(R.saida)return [{x:R.saida,destino:'encruzilhada',aberta:!!(selos&R.selo),nome:'Voltar à encruzilhada'}];
 return [];
}
function seloDisponivel(S,R){
 return !!(R.selo&&!(S.selos&R.selo)&&S.nextTrig>=R.ondas.length&&
  S.pecas.pecas.every(q=>(q.tipo!=='prismas'&&q.tipo!=='sinos')||q.aberta));
}
function limparSala(S){
 actors=actors.filter(a=>a.team===0);
 S.mobs=[];S.queue=[];S.proj=[];S.bombs=[];S.food=[];S.corpses=[];
 for(const a of actors){a.pecaAlvo=null;a.dash=0;a.dodgeTime=0;a.hitReact=0;a.moving=false}
 V3Modes.clearField();
}
function mudarSala(S,id){
 limparSala(S);
 const R=SALAS[id];
 S.sala=id;S.visita++;S.phase='walk';S.wave=-1;S.t=0;S.lockCx=R.foco??null;
 S.camX=R.foco??640;S.pecas=montar(S.def,id);S.trickle=CFG.trickle;
 const concluida=!!(S.selos&R.selo);
 S.nextTrig=concluida?R.ondas.length:0;
 if(concluida)for(const q of S.pecas.pecas){if(q.tipo==='prismas'){q.estado='ok';q.aberta=true}else if(q.tipo==='sinos'){q.estado='ok';q.aberta=true;q.sinos.forEach(z=>{z.mudo=true;z.prog=1})}}
 actors.forEach((a,i)=>{a.x=R.foco?R.foco+(i?55:-55):i?265:330;a.y=BAND_MID+(i?34:0);a.a=0});
 buildArenaBackground();
}
function limitaCorredor(S,a){
 a.x=Math.max(35,Math.min(SALAS[S.sala].limite,a.x));
}
function explorar(S,dt,vivos){
 const R=SALAS[S.sala];
 if(S.transicao){
  const T=S.transicao;T.t+=dt;
  if(T.t>=FADE&&S.sala!==T.destino)mudarSala(S,T.destino);
  if(T.t>=TRANSICAO){S.transicao=null;aviso(SALAS[S.sala].nome,S.sala==='encruzilhada'?'Escolha um portão':'');}
  return;
 }
 for(const a of vivos)limitaCorredor(S,a);
 if(S.phase==='fight'){
  if(S.mobs.length||S.queue.length)return;
  S.phase='walk';S.nextTrig++;S.lockCx=null;
  if(S.nextTrig===R.ondas.length){
   const guia=humanos(S,vivos)[0]||vivos[0];
   if(guia)ArcadeAPI.dropFood('apple',Math.min(R.limite-35,guia.x+52),guia.y);
  }
 }
 if(S.phase!=='walk')return;
 const humanosNaSala=humanos(S,vivos);
 const condutores=humanosNaSala.length?humanosNaSala:vivos;
 const frente=Math.max(...condutores.map(a=>a.x));
 if(R.foco==null){
  const retaguarda=humanosNaSala.length===2?Math.min(...humanosNaSala.map(a=>a.x))+S.viewW/2-38:Infinity;
  S.camX=Math.max(S.camX,Math.min(frente+S.viewW*.12,retaguarda));
 }
 const encontro=R.ondas[S.nextTrig];
 const abertas=portais(S).filter(q=>q.aberta);
 if(!humanosNaSala.length){
  const porta=abertas.find(q=>!q.feito);
  const peca=S.pecas.pecas[0];
  const alvo=porta?{x:porta.x,y:ENTRADA_Y}:
   encontro?{x:encontro[0]+10,y:BAND_MID}:
   R.selo?{x:R.altar,y:ALTAR_Y}:
   S.sala==='trono'?{x:peca.x+10,y:BAND_MID}:null;
  if(alvo)condutores[0].pecaAlvo=alvo;
 }
 if(encontro&&frente>=encontro[0]){
  for(const a of vivos)a.pecaAlvo=null;
  ArcadeAPI.startWave(S.nextTrig,encontro[1],'GUARDAS DA SALA');
  S.queue.forEach((q,i)=>{q.t=.35+i*.9+Math.floor(i/2)*.25});
  return;
 }
 if(seloDisponivel(S,R)&&vivos.some(a=>Math.hypot(a.x-R.altar,a.y-ALTAR_Y)<37)){
  S.selos|=R.selo;
  for(const a of vivos)a.hp=Math.min(a.max,a.hp+a.max*CFG.curaSelo);
  aviso('SELO ENCONTRADO',S.selos===3?'A antecâmara está aberta':'Volte à encruzilhada');
 }
 // patrulhas: enquanto explora, vão aparecendo monstros pelas bordas (não só nas ondas)
 if(encontro&&!S.guest){
  S.trickle=(S.trickle??CFG.trickle)-dt;
  if(S.trickle<=0&&S.mobs.length<CFG.trickleMax&&window.ArcadeAPI){
   S.trickle=CFG.trickle*(.7+Math.random()*.6);
   const lado=Math.random()<.65?1:-1;
   const tipo=['g','g','r','g','b'][Math.floor(Math.random()*5)];
   ArcadeAPI.nascerNaLateral(tipo,lado,BAND_TOP+10+Math.random()*(BAND_BOT-BAND_TOP-20));
  }
 }
 const porta=abertas.find(q=>condutores.some(a=>Math.abs(a.x-q.x)<32&&Math.abs(a.y-ENTRADA_Y)<22));
 if(porta)S.transicao={destino:porta.destino,t:0};
}
const prevPrepare=prepareArenaMode;
prepareArenaMode=function(){
 prevPrepare.apply(this,arguments);
 NET.ids.clear();NET.cam=null;NET.first=false;
 const fade=document.getElementById('czFade');if(fade)fade.style.opacity='0';
 const S=inStage();
 if(!S||!CAMPS[S.def.id])return;
 usarCampanha(S.def.id);
 S.limiteOnda=S.duo?CFG.maxDupla:CFG.maxSolo;
 Object.assign(S,{sala:'galeria',selos:0,visita:0,transicao:null,pecas:montar(S.def)});
 S.explorar=(dt,vivos)=>explorar(S,dt,vivos);
 if(S.duo)S.mul=CFG.duo;
 if(S.def.id==='kuroen')S.mul=(S.mul||1)*FORJA.hp;   // 2ª Cruzada: só passa com herói nv 10 e passivas distribuídas
};

/* ------------------------------ lógica ------------------------------ */
function fase(q,P,S,dt){
 if(q.tipo==='capitao')return capitao(q,P,S,dt);
 if(q.tipo==='lasers')return lasers(q,P,S,dt);
 if(q.tipo==='prismas')return prismas(q,P,S,dt);
 if(q.tipo==='jatos')return jatos(q,P,S,dt);
 if(q.tipo==='sinos')return sinos(q,P,S,dt);
 if(q.tipo==='brasas'&&!(S.selos&SALAS[S.sala].selo))return brasas(q,P,S,dt);
 if(q.tipo==='rachaduras'&&!(S.selos&SALAS[S.sala].selo))return rachaduras(q,P,S,dt);
}

function capitao(q,P,S,dt){
 const vivos=alvos(), condutores=humanos(S,vivos);
 const lead=Math.max(0,...(condutores.length?condutores:vivos).map(a=>a.x));
 if(q.estado==='espera'){
  if(S.phase==='walk'&&lead>=q.x&&window.ArcadeAPI){
   q.estado='luta';S.phase='capitao';S.lockCx=q.portaX-300;
   for(const a of alvos())a.pecaAlvo=null;
   aviso(q.variante==='mestre'?'BRASAGOR':'CAPITÃO CRISTALINO',q.variante==='mestre'?'O mestre da forja barra o salão':'Guardião do portão do trono');
   const a=ArcadeAPI.spawnMob('e',Math.min(q.portaX-80,S.camX+360),BAND_MID);
   if(a){const fj=S.def.id==='kuroen';a.max=a.hp=Math.round(a.max*CFG.capHp*(fj?FORJA.capHp:1));a.r+=6;a.label=CAMP.rotulo;const m=a.mob;m.cfg={...m.cfg,dmg:m.cfg.dmg*CFG.capDmg*(fj?FORJA.capDmg:1),cd:m.cfg.cd*(fj?.65:.75)};m.chefe=true;q.chefe=a;q.bombT=4;q.base={dmg:m.cfg.dmg,cd:m.cfg.cd};q.rage=0;q.ciclo=0}
  }
  return;
 }
 if(q.estado==='luta'){
  const a=q.chefe;
  if(a&&a.hp>0&&actors.includes(a)){
   q.bombT-=dt;
   if(q.variante==='mestre'&&q.rage>0){   // Lâmina Rubra: golpes mais fortes e mais rápidos por alguns segundos
    q.rage-=dt;if(q.rage<=0){q.rage=0;a.mob.cfg={...a.mob.cfg,...q.base}}
   }
   if(q.bombT<=0){
    q.bombT=6.5;q.ciclo++;
    if(q.variante==='mestre'&&q.ciclo%2===0){
     q.rage=4.2;a.mob.cfg={...a.mob.cfg,dmg:q.base.dmg*1.55,cd:q.base.cd*.6};
     try{float(a.x,a.y-70,'LÂMINA RUBRA','#ff8a3a');ring(a.x,a.y,90,'#ff7a2a',.5)}catch{}
    }else{
     a.mob.czChuva=1;a.mob.windup=0;a.mob.lunge=null;a.moving=false;
     try{float(a.x,a.y-70,q.variante==='mestre'?'RASTRO DE BRASAS':'CHUVA DE CRISTAIS',q.variante==='mestre'?'#ffb070':'#e0b0ff')}catch{}
    }
   }
   const antes=a.mob.czChuva||0;
   a.mob.czChuva=Math.max(0,antes-dt);
   if(antes>.33&&a.mob.czChuva<=.33){
    if(q.variante==='mestre'){   // rastro: fileira de brasas que sai do mestre em direção a cada herói
     for(const t of alvos()){const dir=t.x>=a.x?1:-1,ly=Math.min(BAND_BOT-6,Math.max(BAND_TOP+6,t.y));
      for(let k=0;k<5;k++){const x=a.x+dir*(80+k*82);if(x<40||x>SALAS[S.sala].limite-40)break;
       S.bombs.push({x,y:ly+(k%2?10:-10),t:.9+k*.16,dur:.9+k*.16,r:62,dmg:a.mob.cfg.dmg*.9*CFG.bomba,owner:a})}}
    }else for(const t of alvos())for(let k=0;k<2;k++)S.bombs.push({x:Math.max(40,t.x+(Math.random()-.5)*150),y:Math.min(BAND_BOT-6,Math.max(BAND_TOP+6,t.y+(Math.random()-.5)*90)),t:1.15,dur:1.15,r:74,dmg:a.mob.cfg.dmg*1.2*CFG.bomba,owner:a});
   }
  }else{
   q.estado='fim';q.tm=0;q.aberta=true;S.phase='fim';
   S.proj=[];S.bombs=[];
   for(const x of alvos())x.hp=Math.min(x.max,x.hp+x.max*.2);
   if(q.variante==='mestre')aviso('SALÃO DO MESTRE LIVRE','Brasagor foi derrotado');else aviso('PORTÃO DO TRONO ABERTO','O Zorvath aguarda na Caçada');
  }
  if(!q.aberta)for(const t of alvos())if(t.x>q.portaX-30)t.x=q.portaX-30;
  return;
 }
 if(q.estado==='fim'){
  q.tm+=dt;S.lockCx=q.portaX-300;
  if(q.tm>1.6&&!modeRun.settled){q.estado='feito';try{endArenaMode(true)}catch(e){console.error('[Eldoria] fim da Cruzada',e)}}
 }
}
function estadoPilar(q,p,t){
 const u=((t+p.off)%q.periodo+q.periodo)%q.periodo;
 if(u>=q.periodo-.45)return'fogo';if(u>=q.periodo-1.45)return'aviso';return'ocioso';
}
function zonaSuperada(q,S){
 if(q.premio)return;const lead=Math.max(...alvos().map(a=>a.x),0);
 if(lead>q.x1+90){q.premio=true;for(const a of alvos()){a.hp=Math.min(a.max,a.hp+a.max*CFG.cura);try{float(a.x,a.y-60,'ZONA SUPERADA','#d9b8ff')}catch{}}}
}
function lasers(q,P,S,dt){
 zonaSuperada(q,S);
 q.tempo=(q.tempo||0)+dt;
 // Na chegada à sala, cada pilar inicia pelo aviso completo antes do primeiro disparo.
 const ciclo=q.tempo-q.pil.at(-1).off;
 for(const p of q.pil){
  const e=ciclo+p.off<0?'ocioso':estadoPilar(q,p,ciclo);
  if(e==='fogo'){
   if(p.ultimo!=='fogo'||!p.atingidos)p.atingidos=new Set();
   for(const a of alvos()){
    if(Math.abs(a.x-p.x)>=24||p.atingidos.has(a))continue;
    p.atingidos.add(a);
    dano(a,CFG.laser,true);
   }
  }
  p.ultimo=e;p.estado=e;
 }
}
const sobrePrisma=(a,p)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.15)<48;
function abrirTentativaPrismas(q,vivos){
 q.estado='entrada';q.idx=0;q.confirmados=0;q.parado=0;
 for(const p of q.pos)p.lit=0;
 for(const a of vivos){
  a._pt={};a._pris={};
  for(const p of q.pos)if(sobrePrisma(a,p))a._pris[p.i]=true;
 }
}
function prismas(q,P,S,dt){
 const vivos=alvos(), condutores=humanos(S,vivos);
 const lead=Math.max(0,...(condutores.length?condutores:vivos).map(a=>a.x));
 if(q.estado==='espera'){
  if(S.phase==='walk'&&S.nextTrig>=q.depois&&lead>=q.x-420){
   q.estado='mostra';q.tm=0;q.mostra=0;S.phase='puzzle';S.lockCx=q.x+40;
   aviso('PRISMAS DO TRONO','Repita a ordem em que acendem');
  }
  return;
 }
 if(q.estado==='mostra'){
  q.tm+=dt;const passo=.85,i=Math.floor(q.tm/passo);
  q.pos.forEach(p=>p.lit=Math.max(0,p.lit-dt*3));
  if(i<q.seq.length){if(q.tm%passo<.55)q.pos[q.seq[i]].lit=1}
  else if(q.tm>q.seq.length*passo+.4)abrirTentativaPrismas(q,vivos)
 }else if(q.estado==='entrada'){
  q.pos.forEach(p=>{p.lit=Math.max(0,p.lit-dt*1.4)});
  // aliado bot: se a dupla não avança por 8 s, ele pisa sozinho no próximo prisma certo
  q.parado=(q.parado||0)+dt;
  const ali=alvos().find(a=>S.servidor?a.srvBot:a!==p);
  if(ali){
   const alvo=q.parado>8?q.pos[q.seq[q.idx]]:null;
   ali.pecaAlvo=alvo?{x:alvo.x+(ali._pris?.[alvo.i]&&sobrePrisma(ali,alvo)?65:0),y:alvo.y}:null;
  }
  for(const a of alvos()){
   a._pris=a._pris||{};a._pt=a._pt||{};
   q.pos.forEach(p=>{
    if(q.estado!=='entrada')return;
    const on=sobrePrisma(a,p);   // raio folgado: ficar em cima do prisma (não só no centro exato) basta
    if(on){
     a._pt[p.i]=(a._pt[p.i]||0)+dt;
     p.lit=Math.max(p.lit,Math.min(.7,a._pt[p.i]/.3*.7));   // brilha aos poucos enquanto você fica em cima
     if(a._pt[p.i]>=.3&&!a._pris[p.i]){   // precisa ficar ~0,3 s em cima: passar por cima correndo não conta
      a._pris[p.i]=true;
      if(p.i===q.seq[q.idx]){q.idx++;q.confirmados=(q.confirmados||0)|(1<<p.i);q.parado=0;p.lit=1.4;if(q.idx>=q.seq.length){q.estado='ok';for(const z of actors)z.pecaAlvo=null;q.aberta=true;S.phase='walk';S.lockCx=null;for(const x of alvos())x.hp=Math.min(x.max,x.hp+x.max*CFG.curaPrisma);aviso('PORTÃO ABERTO','Entre pela passagem na parede do fundo')}}
      else{q.erros++;q.estado='erro';q.tm=0;q.parado=0;q.confirmados=0;for(const z of actors)z.pecaAlvo=null;for(const x of alvos())dano(x,CFG.erro,false);aviso('PRISMA ERRADO','Observe a ordem de novo')}
     }
    }else{a._pt[p.i]=0;a._pris[p.i]=false}
   });
  }
 }else if(q.estado==='erro'){
  q.tm+=dt;q.pos.forEach(p=>p.lit=Math.max(0,p.lit-dt*2));
  if(q.tm>1.4){q.estado='mostra';q.tm=0}
 }
 // o portão fechado segura os jogadores
 if(!q.aberta)for(const a of alvos())if(a.x>q.portaX-26)a.x=q.portaX-26;
}
function rachaduras(q,P,S,dt){
 const vivos=alvos();
 for(const l of q.lajes){
  if(l.e===0){   // inteira: racha quando um herói pisa nela
   for(const a of vivos)if(Math.abs(a.x-l.x)<42&&Math.abs(a.y-l.y)*1.4<50){l.e=1;l.t=0;break}
  }else if(l.e===1){
   l.t+=dt;
   if(l.t>=.85){   // explode: quem ainda estiver em cima leva dano
    l.e=2;l.boom=.001;l.rest=0;
    for(const a of vivos)if(Math.hypot(a.x-l.x,(a.y-l.y)*1.4)<52)dano(a,CFG.laje,true);
    try{ring(l.x,l.y,52,'#c58bff',.4)}catch{}
   }
  }else{
   l.boom+=dt;l.rest+=dt;
   if(l.rest>=8){l.e=0;l.t=0;l.boom=0;l.rest=0}   // o piso se refaz depois de um tempo
  }
 }
}

/* ---- Forja Rubra ---- */
// Jatos: fendas no chão em xadrez. Um grupo brilha (aviso), depois jorra; em seguida o outro. Fique numa casa que não jorra.
const RAIO_FENDA=60,RAIO_LAVA=72;
function faseFenda(q,f){
 const u=((q.tempo%q.periodo)+q.periodo)%q.periodo,ini=f.g?2.6:0;   // vulcão mais lento: avisa 1,5s, jorra 1,5s, grupos alternados a cada 2,6s
 if(u>=ini&&u<ini+1.5)return 1;if(u>=ini+1.5&&u<ini+3)return 2;return 0;
}
function jatos(q,P,S,dt){
 q.tempo+=dt;
 for(const f of q.fendas){
  const e=faseFenda(q,f);
  if(e===2){
   if(f.e!==2)f.hit=new Set();
   for(const a of alvos()){if(f.hit.has(a))continue;if(Math.hypot(a.x-f.x,(a.y-f.y)*1.3)<RAIO_FENDA){f.hit.add(a);dano(a,CFG.jato,true)}}
  }
  f.e=e;
 }
}
// Sinos: cada sino badala num ritmo; fique ao pé dele enquanto está calmo (≈1,6 s) para silenciá-lo, mas saia antes da badalada.
const faseSino=(q,z,t)=>((t+z.off)%q.periodo+q.periodo)%q.periodo;
function sinos(q,P,S,dt){
 const vivos=alvos(),condutores=humanos(S,vivos);
 const lead=Math.max(0,...(condutores.length?condutores:vivos).map(a=>a.x));
 if(q.estado==='espera'){
  if(S.phase==='walk'&&S.nextTrig>=q.depois&&lead>=q.pos[0]-420){
   q.estado='ativo';q.tm=0;S.phase='puzzle';S.lockCx=q.pos[1]+40;
   aviso('SALA DOS SINOS','Silencie os três sinos ficando ao pé de cada um');
  }
  return;
 }
 if(q.estado==='ativo'){
  q.tm+=dt;
  for(const z of q.sinos){
   const u=faseSino(q,z,P.t),ciclo=Math.floor((P.t+z.off)/q.periodo);
   if(u>=3.7&&z.tocou!==ciclo){   // badalada: onda de choque ao redor do sino
    z.tocou=ciclo;
    if(!z.mudo){for(const a of vivos)if(Math.hypot(a.x-z.x,(a.y-z.y)*1.3)<104)dano(a,CFG.sino,true);try{ring(z.x,z.y,104,'#ff9a4a',.45)}catch{}}
   }
   if(!z.mudo&&u<2.9){
    if(vivos.some(a=>Math.hypot(a.x-z.x,(a.y-z.y)*1.3)<62)){z.prog=Math.min(1,z.prog+dt/1.6);if(z.prog>=1){z.mudo=true;try{ring(z.x,z.y,70,'#ffe2a0',.4);float(z.x,z.y-80,'SINO SILENCIADO','#ffd8a0')}catch{}}}
   }
  }
  // aliado bot: vai ao pé do próximo sino calmo
  const ali=vivos.find(a=>S.servidor?a.srvBot:a!==p);
  if(ali){const z=q.sinos.find(k=>!k.mudo&&faseSino(q,k,P.t)<2.2);ali.pecaAlvo=z?{x:z.x,y:z.y}:null}
  if(q.sinos.every(z=>z.mudo)){
   q.estado='ok';q.aberta=true;S.phase='walk';S.lockCx=null;for(const z of actors)z.pecaAlvo=null;
   for(const x of alvos())x.hp=Math.min(x.max,x.hp+x.max*CFG.curaPrisma);
   aviso('SINOS SILENCIADOS','Siga pela passagem do fundo');
  }
 }
 if(!q.aberta)for(const a of alvos())if(a.x>q.portaX-26)a.x=q.portaX-26;
}
// Pátio de Cinzas: brasas caem e deixam poças de lava que queimam por alguns segundos
function brasas(q,P,S,dt){
 const vivos=alvos(),R=SALAS[S.sala];
 if((S.phase==='walk'||S.phase==='fight'||S.phase==='boss')&&!S.guest){
  q.cd-=dt;const lutando=S.phase!=='walk';   // com monstros em cena os meteoros continuam, só que bem mais espaçados
  if(q.cd<=0&&q.pocas.length<(lutando?4:7)&&vivos.length){
   q.cd=lutando?3.6+Math.random()*1.6:1.15+Math.random()*.5;
   const t=vivos[Math.floor(Math.random()*vivos.length)];
   const x=Math.max(60,Math.min(R.limite-60,t.x+(Math.random()-.4)*260)),y=Math.max(BAND_TOP+36,Math.min(BAND_BOT-36,t.y+(Math.random()-.5)*220));
   if(!(q.evita||[]).some(v=>Math.abs(x-v)<90))q.pocas.push({x,y,e:1,t:0,tick:0});
  }
 }
 for(const o of q.pocas){
  o.t+=dt;
  if(o.e===1&&o.t>=.9){o.e=2;o.t=0;try{ring(o.x,o.y,RAIO_LAVA,'#ff6a2a',.35)}catch{}}
  else if(o.e===2){
   o.tick-=dt;
   if(o.tick<=0){
    o.tick=.5;
    q.proximaQueima??=new WeakMap();
    for(const a of vivos){
     if(P.t<(q.proximaQueima.get(a)||0)||Math.hypot(a.x-o.x,(a.y-o.y)*1.3)>=RAIO_LAVA)continue;
     q.proximaQueima.set(a,P.t+.49);
     dano(a,CFG.poca,true);
    }
   }
   if(o.t>=6){o.e=3;o.t=0}
  }
  else if(o.e===3&&o.t>=.5)o.e=4;
 }
 q.pocas=q.pocas.filter(o=>o.e!==4);
}

/* ---------- aliado bot: leva dano das armadilhas como todo mundo, mas sabe escapar ---------- */
const ehAliadoBot=a=>a&&a.team===0&&!a.mob&&(a.srvBot||(typeof p!=='undefined'&&a!==p&&!(window.__SRV&&window.__SRV.on)));
function fugaDoBot(a){
 const S=inStage()?modeRun.stage:null,P=S&&S.pecas;if(!P)return null;
 // risco de um ponto da faixa: colunas de raio avisando/disparando, lajes marcadas, marcas da chuva e prismas que não são o alvo
 const risco=(x,y,m=0)=>{
  let r=0;
  for(const q of P.pecas){
   if(q.tipo==='lasers'){for(const pl of q.pil)if(pl.estado&&pl.estado!=='ocioso'&&Math.abs(x-pl.x)<54+m)r+=3}
   else if(q.tipo==='rachaduras'&&!(S.selos&SALAS[S.sala].selo)){for(const l of q.lajes)if(l.e===1&&Math.hypot(x-l.x,(y-l.y)*1.4)<82+m)r+=3}
   else if(q.tipo==='prismas'&&!a.pecaAlvo&&q.estado&&q.estado!=='espera'&&q.estado!=='ok'){   // sem missão nos prismas: não pisa neles à toa
    for(const pos of q.pos)if(Math.hypot(x-pos.x,(y-pos.y)*1.15)<62+m)r+=1}
   else if(q.tipo==='jatos'){for(const f of q.fendas)if(f.e&&Math.hypot(x-f.x,(y-f.y)*1.3)<RAIO_FENDA+24+m)r+=3}
   else if(q.tipo==='sinos'&&q.estado==='ativo'){for(const z of q.sinos)if(!z.mudo&&faseSino(q,z,P.t)>=2.5&&faseSino(q,z,P.t)<4.1&&Math.hypot(x-z.x,(y-z.y)*1.3)<118+m)r+=3}
   else if(q.tipo==='brasas'){for(const o of q.pocas)if(o.e===1||o.e===2)if(Math.hypot(x-o.x,(y-o.y)*1.3)<RAIO_LAVA+18+m)r+=o.e===2?3:2}
  }
  for(const bm of S.bombs||[])if(Math.hypot(x-bm.x,y-bm.y)<bm.r+36+m)r+=3;
  return r;
 };
 if(risco(a.x,a.y,16)===0)return null;   // sai um pouco antes de pisar de fato na zona de perigo
 // escolhe, entre 16 direções, a que deixa o bot mais longe do perigo nos próximos passos (olha 40, 80 e 130 unidades à frente)
 let melhor=null,pior=1e9;
 for(let i=0;i<16;i++){
  const ang=i/16*TAU,dx=Math.cos(ang),dy=Math.sin(ang);let sc=0;
  for(const d of [40,80,130]){const x=a.x+dx*d,y=Math.max(BAND_TOP,Math.min(BAND_BOT,a.y+dy*d*.7));sc+=risco(x,y,16)*(d===40?3:d===80?2:1)}
  sc+=Math.abs(dy)*.05;   // desempate: prefere correr na horizontal
  if(sc<pior){pior=sc;melhor={x:dx,y:dy}}
 }
 return melhor;
}
if(typeof modeAI==='function'){
 const prevModeAI=modeAI;
 modeAI=function(dt,a){
  if(a&&a.hp>0&&inStage()&&ehAliadoBot(a)){
   const f=fugaDoBot(a);
   if(f){a.x+=f.x*215*dt;a.y=Math.max(BAND_TOP,Math.min(BAND_BOT,a.y+f.y*215*dt));a.moving=true;return true}
  }
  if(a&&a.pecaAlvo&&a.hp>0&&inStage()){
   const dx=a.pecaAlvo.x-a.x,dy=a.pecaAlvo.y-a.y,d=Math.hypot(dx,dy);
   if(d>6){const v=Math.min(d,190*dt);a.x+=dx/d*v;a.y+=dy/d*v;a.a=Math.atan2(dy,dx);a.moving=true}else a.moving=false;
   return true;
  }
  return prevModeAI.apply(this,arguments);
 };
}
const prevStep=stepArenaMode;
stepArenaMode=function(dt){
 try{if(inStage()&&modeRun.stage.guest){netPasso(modeRun.stage,dt);return}}catch(e){console.error('[Eldoria] cruzada convidado',e)}
 let antes=null;
 try{if(inStage()&&modeRun.stage.pecas){const S0=modeRun.stage;antes={sala:S0.sala,pr:S0.proj.slice(),bo:S0.bombs.map(b0=>({o:b0,x:b0.x,y:b0.y,c:!!(b0.owner&&b0.owner.mob&&b0.owner.mob.chefe),t:b0.t}))}}}catch{}
 const r=prevStep.apply(this,arguments);
 try{   // projétil ou bomba que sumiu = impacto
  if(antes&&inStage()){
   const S1=modeRun.stage,P1=S1.pecas;if(P1&&S1.sala===antes.sala){
    P1.fx=P1.fx||[];
    for(const o of antes.pr)if(o.impacto||(S1.def.id==='zorvath'&&o.life<=0.0001))P1.fx.push({tipo:S1.def.id==='kuroen'?'flecha':'cristal',x:o.x,y:o.y-(S1.def.id==='kuroen'?0:10),t:0,a:Math.atan2(o.vy,o.vx)});
    for(const q of antes.bo)if(!S1.bombs.includes(q.o)&&q.c&&S1.phase!=='fim')P1.fx.push({tipo:'chuva',x:q.x,y:q.y,t:0});
    for(const f of P1.fx)f.t+=dt;P1.fx=P1.fx.filter(f=>f.t<.6);
   }
  }
 }catch{}
 try{
  if(!inStage())return r;
  const S=modeRun.stage,P=S.pecas;
  if(P&&state==='fight'&&!S.guest&&!S.transicao){for(const a of S.mobs){if(a.mob&&!a.mob.cz){a.mob.cz=1;if(!a.mob.chefe)a.mob.dmgMul=(a.mob.dmgMul||1)*CFG.ondas*(S.def.id==='kuroen'?FORJA.ondas:1)}}
   P.t+=dt;for(const q of P.pecas)fase(q,P,S,dt)}
 }catch(e){console.error('[Eldoria] peças da Cruzada',e)}
 return r;
};

/* ------------------------------ desenho ------------------------------ */
const ARTE={};
const imgDe=(dir,n)=>{const k=dir+'/'+n;if(ARTE[k]===undefined){const im=ARTE[k]=new Image();im.src='assets/'+dir+'/'+n+'.webp?v='+(dir==='cruzada_forja_v89'?(n==='mob_kuroen'?3:n==='avatar_kuroen'?2:n.startsWith('mob_')?2:1):2)}const i=ARTE[k];return i&&i.complete&&i.naturalWidth?i:null};
const img=n=>{const i=arte(n);return i&&i.complete&&i.naturalWidth?i:null};
function sprite(n,x,yBase,h,alpha){const i=img(n);if(!i)return false;const w=h*i.naturalWidth/i.naturalHeight;ctx.save();if(alpha!=null)ctx.globalAlpha=alpha;ctx.drawImage(i,x-w/2,yBase-h,w,h);ctx.restore();return true}   // arte pintada (opcional): assets/cruzada_zorvath_v88/<nome>.webp
function arte(nome){
 const arq=(CAMP.alias&&CAMP.alias[nome])||nome,k=DIR+'/'+arq;
 if(ARTE[k]!==undefined)return ARTE[k];
 const im=ARTE[k]=new Image();im.src='assets/'+DIR+'/'+arq+'.webp?v='+(DIR==='cruzada_forja_v89'?(arq==='mob_kuroen'?3:arq==='avatar_kuroen'?2:arq.startsWith('mob_')?2:1):2);
 return im;
}
function brilho(x,y,r,cor,a){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,cor+Math.round(a*255).toString(16).padStart(2,'0'));g.addColorStop(1,cor+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore()}
function cristal(x,y,h,w,cor,luz){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#120a22';ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(w,-h*.35);ctx.lineTo(w*.7,0);ctx.lineTo(-w*.7,0);ctx.lineTo(-w,-h*.35);ctx.closePath();ctx.fill();
 ctx.fillStyle=cor;ctx.globalAlpha=.55+.4*luz;ctx.beginPath();ctx.moveTo(0,-h*.92);ctx.lineTo(w*.55,-h*.38);ctx.lineTo(0,-h*.1);ctx.lineTo(-w*.55,-h*.38);ctx.closePath();ctx.fill();
 ctx.globalAlpha=1;ctx.strokeStyle='#ffffff55';ctx.lineWidth=1.5;ctx.stroke();
 ctx.restore();
}
function pintaPilar(q,p){
 const e=p.estado||'ocioso',topo=BAND_TOP-18,fundo=BAND_BOT+14;
 const nome=e==='fogo'?'pilar_2':e==='aviso'?'pilar_1':'pilar_0';
 // pilar em pé no chão: a mesma arte de cristal, de cabeça para baixo (ponta para cima, base apoiada no piso); o feixe sobe da ponta
 const imP=img(nome),K=.4,B=fundo+4,pontaY=B-185*K;
 if(imP){const w=imP.naturalWidth*K,h=imP.naturalHeight*K;ctx.save();ctx.translate(p.x,B);ctx.scale(1,-1);ctx.drawImage(imP,-w/2,-4*K,w,h);ctx.restore()}
 else{cristal(p.x,fundo+16,34,13,'#c58bff',e==='ocioso'?.2:1)}
 if(e==='aviso'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#e8b8ff';ctx.globalAlpha=.35+.3*Math.sin(P_T*30);ctx.lineWidth=3;ctx.setLineDash([9,6]);ctx.beginPath();ctx.moveTo(p.x,pontaY);ctx.lineTo(p.x,topo);ctx.stroke();ctx.restore()}
 if(e==='fogo'){
  ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createLinearGradient(p.x-22,0,p.x+22,0);g.addColorStop(0,'#c58bff00');g.addColorStop(.5,'#f4e4ff');g.addColorStop(1,'#c58bff00');
  ctx.fillStyle=g;ctx.fillRect(p.x-22,topo,44,pontaY-topo);
  ctx.fillStyle='#ffffffcc';ctx.fillRect(p.x-4,topo,8,pontaY-topo);ctx.restore();
  brilho(p.x,BAND_MID,70,'#d9a8ff',.45);
 }
}

/* ------------------------------ arte pintada dos monstros e das skills (Legião Cristalina) ------------------------------ */
// folhas 6 colunas × linhas de 256 px: mob_soldado (3 linhas), fx_cristal (projétil + impacto), fx_chuva (marca + queda + impacto)
const CEL=256;
function celula(im,r,c,x,y,w,h,aditivo){ctx.save();if(aditivo)ctx.globalCompositeOperation='lighter';ctx.drawImage(im,c*CEL,r*CEL,CEL,CEL,x,y,w,h);ctx.restore()}
// cada criatura: folha, escala relativa e a coluna da linha de ataque que aparece em cada quadro de "carga do disparo" (s0)
const MOBS={'zorvath:g':{f:'mob_soldado',k:1,s0:[0,1,2,3]},'zorvath:r':{f:'mob_atirador',k:1,s0:[0,2,3,4]},'zorvath:b':{f:'mob_guarda',k:.8,s0:[0,1,2,3]},'zorvath:e':{f:'mob_capitao',k:1,s0:[0,2,3,4]},
 'kuroen:g':{d:'cruzada_forja_v89',f:'mob_alma',k:1,s0:[0,1,2,3]},'kuroen:r':{d:'cruzada_forja_v89',f:'mob_arqueiro',k:1,s0:[0,2,3,4]},'kuroen:b':{d:'cruzada_forja_v89',f:'mob_colosso',k:.8,s0:[0,1,2,3]},'kuroen:e':{d:'cruzada_forja_v89',f:'mob_kuroen',k:1,s0:[0,2,3,4]}};
function pintaMob(c,im,pose,i,o,cfg){
 let r=0,col=0;
 if(pose==='idle'){r=0;col=i%2}else if(pose==='walk'){r=0;col=2+Math.floor(i*4/6)%4}
 else if(pose==='punch'){r=1;col=Math.min(5,i)}else if(pose==='s0'){r=1;col=cfg.s0[Math.min(3,i)]}
 else if(pose==='hit'){r=2;col=i?1:0}else if(pose==='dead'){r=2;col=i===1?2:i===2?3:4}
 const sc=o.scale||2,d=64*sc*.95*cfg.k;
 c.save();c.translate(o.x||0,o.y||0);if(o.flip)c.scale(-1,1);if(o.filter)c.filter=o.filter;if(o.alpha!=null)c.globalAlpha=o.alpha;
 c.drawImage(im,col*CEL,r*CEL,CEL,CEL,-d/2,-d*.92,d,d);   // os pés ficam em ~92% da altura da célula
 c.restore();
}
if(window.MobArt&&MobArt.paint){
 const pP=MobArt.paint;
 MobArt.paint=function(c,key,pose,frame,o){
  const cfg=MOBS[key],im=cfg&&imgDe(cfg.d||'cruzada_zorvath_v88',cfg.f);
  if(im){pintaMob(c,im,pose,frame,o||{},cfg);return}
  return pP.apply(this,arguments);
 };
}
function pintaProj(o){
 const im=img('fx_cristal');if(!im)return false;
 const ang=Math.atan2(o.vy,o.vx),fr=Math.floor(o.t*14)%4;
 ctx.save();ctx.translate(o.x,o.y-10);ctx.rotate(ang);celula(im,0,fr,-55,-55,110,110,false);ctx.restore();return true;
}
function pintaImpacto(fx){
 const im=img(fx.tipo==='chuva'?'fx_chuva':'fx_cristal');if(!im)return;
 if(fx.tipo==='cristal'&&fx.t<.12&&fx.a!=null){
  ctx.save();ctx.translate(fx.x,fx.y);ctx.rotate(fx.a);
  celula(im,0,4+Math.floor(fx.t/.06),-88,-44,100,88,false);ctx.restore();
 }
 const fr=Math.min(5,Math.floor(Math.max(0,fx.t-(fx.tipo==='cristal'?.08:0))/(fx.tipo==='chuva'?.085:.06))),d=fx.tipo==='chuva'?210:120;
 ctx.save();ctx.translate(fx.x,fx.y);celula(im,fx.tipo==='chuva'?1:1,fr,-d/2,-d*.62,d,d,true);ctx.restore();
}
function pintaChuva(bm){
 const im=img('fx_chuva');if(!im)return;
 const k=Math.min(1,Math.max(0,1-bm.t/bm.dur)),w=bm.r*2.7;
 ctx.save();ctx.translate(bm.x,bm.y);
 celula(im,0,Math.min(3,Math.floor(k*4)),-w/2,-w/2,w,w,true);
 if(bm.t<.36){const u=1-bm.t/.36,h=170;ctx.globalAlpha=Math.min(1,u*2.2);celula(im,0,u<.5?4:5,-h/2,-h*.62-(1-u)*210,h,h,false)}
 ctx.restore();
}

let P_T=0;

/* ---- desenho da Forja Rubra ---- */
function pintaFenda(q,f){
 const pulso=.5+.5*Math.sin(P_T*21+f.x*.02);
 sprite(f.e?'fenda_aviso':'fenda_apagada',f.x,f.y+16,96,f.e?1:.72);
 if(!f.e)return;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(1,1/1.3);ctx.translate(-f.x,-f.y);
 if(window.AvisoDano)AvisoDano.circ(ctx,f.x,f.y,RAIO_FENDA*1.1,f.e===2?1:.55,0,f.e===2?1.4:1);   // sombra vermelha suave no lugar do pontilhado
 ctx.restore();
 if(f.e===2){
  const atlas=img('fx_armadilhas');
  const progresso=(q.tempo%q.periodo-(f.g?2.45:1))/.45;
  if(atlas)celula(atlas,0,Math.max(0,Math.min(7,Math.floor(progresso*8))),f.x-88,f.y-143,176,176,false);
  else sprite('fenda_jato',f.x,f.y+12,125+pulso*28,.8+.2*pulso);
  brilho(f.x,f.y-22,50,'#ffb050',.2+.18*pulso);
  pintaFagulhas(f.x,f.y,P_T+f.x*.01,46);
 }
}
function pintaFagulhas(x,y,t,altura){
 ctx.save();
 for(let i=0;i<6;i++){
  const u=(t*1.8+i/6)%1;
  ctx.globalAlpha=(1-u)*.85;
  ctx.fillStyle=i%2?'#ffd477':'#ff823c';
  ctx.fillRect(x+Math.sin(i*4.7+u*3)*22*u,y-u*altura,2,4);
 }
 ctx.restore();
}
function pintaSino(q,z){
 const u=faseSino(q,z,P_T),ativo=q.estado==='ativo'&&!z.mudo;
 const aviso=ativo&&u>=2.9&&u<3.7,toque=ativo&&u>=3.7&&u<4.1;
 ctx.save();ctx.strokeStyle=z.mudo?'#7a6a58':aviso?'#ff7a3a':'#ffc070';ctx.globalAlpha=z.mudo?.35:.6+.25*Math.sin(P_T*5);ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(z.x,z.y,62,62/1.3,0,0,TAU);ctx.stroke();
 if(!z.mudo&&z.prog>0){ctx.strokeStyle='#ffe2a0';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(z.x,z.y,62,62/1.3,0,-Math.PI/2,-Math.PI/2+TAU*z.prog);ctx.stroke()}
 if(aviso){ctx.strokeStyle='#ff5a2a';ctx.globalAlpha=.3+.4*((u-2.9)/.8);ctx.setLineDash([8,6]);ctx.beginPath();ctx.ellipse(z.x,z.y,104,104/1.3,0,0,TAU);ctx.stroke()}
 ctx.restore();
 if(toque){
  const atlas=img('fx_armadilhas');
  if(atlas)celula(atlas,4,Math.min(7,Math.floor((u-3.7)*20)),z.x-111,z.y-111,222,222,true);
  else brilho(z.x,z.y,120,'#ffb060',.4);
 }
 // corda que prende o sino ao teto (antes ele flutuava): trança escura com fios claros, balança de leve e mais forte na badalada
 {const topo=z.y-74,sw=Math.sin(P_T*2.2+z.i)*(toque?5:aviso?2.5:1),x0=z.x+sw*.2,alto=-140;
  ctx.save();ctx.globalAlpha=z.mudo?.65:1;
  ctx.lineCap='round';ctx.strokeStyle='#1c0e06';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x0,alto);ctx.quadraticCurveTo(z.x+sw*1.6,(alto+topo)/2,z.x+sw*.4,topo+3);ctx.stroke();
  ctx.strokeStyle='#7a5430';ctx.lineWidth=6.5;ctx.beginPath();ctx.moveTo(x0,alto);ctx.quadraticCurveTo(z.x+sw*1.6,(alto+topo)/2,z.x+sw*.4,topo+3);ctx.stroke();
  ctx.strokeStyle='#c99a5a';ctx.lineWidth=1.6;ctx.setLineDash([5,5]);ctx.lineDashOffset=-z.i*3;ctx.beginPath();ctx.moveTo(x0-1.5,alto);ctx.quadraticCurveTo(z.x+sw*1.6-1.5,(alto+topo)/2,z.x+sw*.4-1.5,topo+3);ctx.stroke();
  ctx.restore();}
 const nm=(aviso||toque)?'sino_'+z.i+'_tocando':'sino_'+z.i+'_apagado';
 if(!sprite(nm,z.x,z.y+34,112,z.mudo?.6:1)){cristal(z.x,z.y+10,56,20,'#ffb060',aviso?1:.3)}
}
function pintaPoca(o){
 const efeitos=img('fx_brasas'),atlas=img('fx_armadilhas'),d=180;
 if(o.e===1){
  const aviso=Math.min(1,o.t/.9);
  const queda=Math.max(0,(aviso-.33)/.67);
  if(efeitos)celula(efeitos,0,Math.min(5,Math.floor(aviso*6)),o.x-d/2,o.y-d/2,d,d,true);
  ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,1/1.3);ctx.translate(-o.x,-o.y);
  if(window.AvisoDano)AvisoDano.circ(ctx,o.x,o.y,RAIO_LAVA,aviso);   // sombra vermelha suave (sem pontilhado)
  ctx.restore();
  if((atlas||efeitos)&&queda>0){
   const altura=(1-queda*queda)*380;
   celula(atlas||efeitos,1,Math.min(atlas?7:2,Math.floor(queda*(atlas?8:3))),
    o.x-d/2-28*(1-queda),o.y-d*.83-altura,d,d,false);
  }
  return;
 }
 const alpha=o.e===3?Math.max(0,1-o.t/.5):1;
 ctx.save();ctx.globalAlpha=alpha;
 const pulso=.5+.5*Math.sin(o.t*10);
 const lava=ctx.createRadialGradient(o.x,o.y,4,o.x,o.y,RAIO_LAVA);
 lava.addColorStop(0,'rgba(248,132,38,.55)');lava.addColorStop(.5,'rgba(190,60,22,.42)');lava.addColorStop(.85,'rgba(120,30,14,.2)');lava.addColorStop(1,'rgba(70,21,12,0)');   // poça suave: borda que some, sem "bola" sólida
 ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,1/1.3);ctx.translate(-o.x,-o.y);
 ctx.fillStyle=lava;ctx.globalAlpha=alpha*(.85+.15*pulso);
 ctx.beginPath();ctx.arc(o.x,o.y,RAIO_LAVA,0,TAU);ctx.fill();ctx.restore();
 ctx.restore();
 if(o.e===2){
  if(atlas)celula(atlas,3,Math.floor(o.t*12)%8,o.x-86,o.y-86,172,172,true);
  pintaFagulhas(o.x,o.y,o.t,34);
  if(atlas&&o.t<.48)celula(atlas,2,Math.min(7,Math.floor(o.t/.06)),o.x-d/2,o.y-d*.72,d,d,false);
  else if(!atlas&&efeitos&&o.t<.36)celula(efeitos,1,3+Math.min(2,Math.floor(o.t/.12)),o.x-d/2,o.y-d*.83,d,d,true);
 }
}
function pintaPrisma(q,p){
 const ativo=q.estado==='entrada';
 const confirmado=(q.confirmados||0)&(1<<p.i);
 if(ativo||p.lit>0||confirmado){
  ctx.save();ctx.strokeStyle=confirmado?'#ffe0a1':p.cor;ctx.globalAlpha=(confirmado||p.lit>0)?.85:.45;ctx.lineWidth=confirmado?3:2;
  ctx.beginPath();ctx.ellipse(p.x,p.y,34,18,0,0,TAU);ctx.stroke();ctx.restore();
 }
 if(img('prisma_apagado_'+p.i)){
  sprite('prisma_apagado_'+p.i,p.x,p.y+18,76);
  if(p.lit>0){brilho(p.x,p.y-12,64,p.cor,Math.min(1,p.lit)*.6);sprite('prisma_aceso_'+p.i,p.x,p.y+18,76,Math.min(1,p.lit))}
  return;
 }
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle='#06061488';ctx.beginPath();ctx.ellipse(0,8,28,10,0,0,TAU);ctx.fill();
 ctx.strokeStyle=ativo?p.cor+'aa':'#6a5a8a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,6,26,9,0,0,TAU);ctx.stroke();
 ctx.restore();
 cristal(p.x,p.y+2,40,15,p.cor,Math.min(1,p.lit));
 if(p.lit>0)brilho(p.x,p.y-16,60,p.cor,Math.min(1,p.lit)*.7);
}
function pintaPorta(q,x,aberta){
 x=x==null?q.portaX:x;aberta=aberta==null?q.aberta:aberta;
 const base=BAND_TOP-12;
 if(sprite(aberta?'porta_aberta':'porta_fechada',x,base,184)){
  if(!aberta){
   ctx.save();ctx.strokeStyle='#ff96f4';ctx.fillStyle='#b06aff22';ctx.lineWidth=2;
   ctx.fillRect(x-30,base,32,BAND_BOT-base);
   ctx.setLineDash([9,7]);ctx.beginPath();ctx.moveTo(x-26,base);ctx.lineTo(x-26,BAND_BOT);ctx.stroke();ctx.restore();
  }
  return;
 }
 if(aberta)return;
 ctx.save();
 for(let y=BAND_TOP-30;y<BAND_BOT+30;y+=26)cristal(x,y+26,34,16,'#9a6bff',.5);
 brilho(x,BAND_MID,120,'#b98aff',.35);ctx.restore();
}
function pintaVaoDoPortal(x,base,altura){
 // Segue a abertura interna do sprite de 271 × 384. A moldura cobre a junção.
 ctx.save();ctx.translate(x,base-altura);ctx.scale(altura/384,altura/384);
 ctx.fillStyle='#000000';
 ctx.beginPath();
 ctx.moveTo(-71,359);ctx.lineTo(-68,181);
 ctx.quadraticCurveTo(-43,140,0,116);
 ctx.quadraticCurveTo(43,140,68,181);
 ctx.lineTo(71,359);ctx.closePath();
 ctx.fill();ctx.restore();
}
function pintaPortal(q,selos){
 const base=BAND_TOP-12,altura=148;
 if(q.aberta&&img('porta_aberta'))pintaVaoDoPortal(q.x,base,altura);
 if(!sprite(q.aberta?'porta_aberta':'porta_fechada',q.x,base,altura))
  pintaPorta(q,q.x,q.aberta);
 ctx.save();
 ctx.textAlign='center';ctx.font='bold 18px system-ui';
 ctx.fillStyle=q.aberta?'#fff4c6':'#eaa7dc';
 const nome=q.nome||SALAS[q.destino].nome;
 const estado=q.feito?'Concluído':!q.aberta?(q.destino==='trono'&&!CAMP.linear?'Requer os dois selos':'Fechado'):'';
 ctx.strokeStyle='#180d2b';ctx.lineWidth=5;
 ctx.strokeText(nome,q.x,base+47);ctx.fillText(nome,q.x,base+47);
 if(estado){
  ctx.font='bold 16px system-ui';
  ctx.strokeText(estado,q.x,base+66);ctx.fillText(estado,q.x,base+66);
 }
 if(q.aberta){
  ctx.strokeStyle='#f3ce92';ctx.lineWidth=2;ctx.globalAlpha=.65+.2*Math.sin(P_T*5);
  ctx.beginPath();ctx.ellipse(q.x,ENTRADA_Y,31,11,0,0,TAU);ctx.stroke();
 }
 ctx.restore();
 if(q.destino==='trono'){
  SELOS.forEach((s,i)=>sprite((selos&s.bit&&s.on)||s.arte,q.x+(i===0?-62:62),base-14,38,selos&s.bit?1:.28));
 }
}
function pintaSelo(R){
 const {arte,nome,cor}=SELOS.find(s=>s.bit===R.selo);
 const flutua=Math.sin(P_T*4)*4;
 if(!sprite(arte,R.altar,ALTAR_Y+5-flutua,60))
  cristal(R.altar,ALTAR_Y,47+flutua,23,cor,1);
 ctx.save();ctx.textAlign='center';ctx.font='bold 14px system-ui';
 ctx.strokeStyle='#180d2b';ctx.lineWidth=4;ctx.strokeText(nome,R.altar,ALTAR_Y-58);
 ctx.fillStyle=cor;ctx.fillText(nome,R.altar,ALTAR_Y-58);ctx.restore();
}
function pintaLaje(l){
 const cx=l.x,cy=l.y;
 if(l.e===0){   // inteira: marca discreta no piso (o jogador vê onde pode quebrar)
  if(img('laje_0')){ctx.save();ctx.globalAlpha=.42;sprite('laje_0',cx,cy+22,44);ctx.restore()}
  else{ctx.save();ctx.globalAlpha=.25;ctx.strokeStyle='#c58bff';ctx.lineWidth=1.5;ctx.strokeRect(cx-24,cy-10,48,20);ctx.restore()}
  return;
 }
 if(l.e===1){   // rachando: avisa antes de explodir
  const k=Math.min(1,l.t/.85);
  if(img('laje_1')){brilho(cx,cy,56,'#ff9ae0',.15+.3*k);sprite(k>.4?'laje_1':'laje_0',cx,cy+26,50)}
  else{ctx.save();ctx.translate(cx,cy);ctx.scale(1,.7);ctx.globalAlpha=.4+.5*k;ctx.strokeStyle=k>.7?'#ff9ae0':'#c58bff';ctx.lineWidth=2.5;
   ctx.beginPath();ctx.moveTo(-26,-6);ctx.lineTo(-6,2);ctx.lineTo(4,-12);ctx.lineTo(24,4);ctx.moveTo(-8,18);ctx.lineTo(2,2);ctx.lineTo(14,22);ctx.stroke();ctx.restore()}
  return;
 }
 if(l.boom<.35){   // explodindo
  brilho(cx,cy,70,'#f4e4ff',Math.max(0,1-l.boom/.3)*.7);
  if(img('laje_2'))sprite('laje_2',cx,cy+34,68,Math.max(0,1-l.boom/.35));
  return;
 }
 ctx.save();ctx.translate(cx,cy+4);ctx.scale(1,.45);ctx.fillStyle='#1a0b2e';ctx.globalAlpha=.65;ctx.beginPath();ctx.arc(0,0,26,0,TAU);ctx.fill();ctx.restore();   // buraco (volta depois)
}
// Zorvath à vista atrás do portão final: silhueta com olhos acesos (o covil de verdade é a Caçada)
function pintaTrono(x,t){
 ctx.save();ctx.translate(x,BAND_TOP-72);
 brilho(0,-20,170,'#9a4bff',.5+.1*Math.sin(t*2));
 ctx.fillStyle='#0b0418';ctx.beginPath();ctx.moveTo(-34,60);ctx.lineTo(-30,-10);ctx.lineTo(-52,-34);ctx.lineTo(-24,-30);ctx.lineTo(-20,-70);ctx.lineTo(-8,-46);ctx.lineTo(0,-96);ctx.lineTo(8,-46);ctx.lineTo(20,-70);ctx.lineTo(24,-30);ctx.lineTo(52,-34);ctx.lineTo(30,-10);ctx.lineTo(34,60);ctx.closePath();ctx.fill();
 ctx.globalCompositeOperation='lighter';ctx.fillStyle='#ff6af0';ctx.globalAlpha=.8+.2*Math.sin(t*5);
 ctx.beginPath();ctx.ellipse(-9,-30,6,3,.2,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(9,-30,6,3,-.2,0,TAU);ctx.fill();
 ctx.restore();
}
// A ponta acompanha o centro da colisão; a cauda fica atrás.
const pintaFlechaAnterior=ArcadeAPI.pintaFlecha;
ArcadeAPI.pintaFlecha=o=>{
 const im=imgDe(CAMPS.kuroen.dir,'fx_flecha_corte');
 if(!im)return pintaFlechaAnterior(o);
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(Math.atan2(o.vy,o.vx));
 celula(im,0,Math.floor(o.t*15)%3,-103,-40,110,80,false);
 ctx.restore();
};
const prevDepth=integratedDepth;
integratedDepth=function(){
 const list=prevDepth.apply(this,arguments);
 try{
  if(!inStage())return list;
  const S=modeRun.stage,P=S.pecas;if(!P)return list;
  P_T=P.t;
  if(S.def.id==='zorvath'){
   // projéteis e chuva de cristais do Capitão com arte pintada (troca o desenho de fase_arcade quando as folhas carregaram)
   if(img('fx_cristal')){for(let k=list.length-1;k>=0;k--)if(list[k].kind==='arc-proj')list.splice(k,1);for(const o of S.proj)list.push({kind:'cz-proj',y:o.y+20,priority:3,paint(){pintaProj(o)}})}
   if(img('fx_chuva')){let j=0;for(const it of list)if(it.kind==='arc-bomb'){const bm=S.bombs[j++];if(bm&&bm.owner&&bm.owner.mob&&bm.owner.mob.chefe)it.paint=()=>pintaChuva(bm)}}
   for(const fx of (P.fx||[]))list.push({kind:'cz-fx',y:fx.y+30,priority:4,paint(){pintaImpacto(fx)}});
  }
  if(S.def.id==='kuroen'){
   const flecha=img('fx_flecha_corte');
   if(flecha){
    for(const f of P.fx||[])if(f.tipo==='flecha')list.push({kind:'cz-fx',y:f.y+30,priority:4,paint(){
     celula(flecha,0,3+Math.min(2,Math.floor(f.t/.15)),f.x-50,f.y-50,100,100,false);
    }});
   }
  }
  for(const q of P.pecas){
   if(q.tipo==='lasers')for(const p of q.pil){list.push({kind:'cz-pilar',y:BAND_BOT+30,priority:2,paint(){pintaPilar(q,p)}})}
   else if(q.tipo==='prismas'){
    for(const p of q.pos)list.push({kind:'cz-prisma',y:p.y,priority:1,paint(){pintaPrisma(q,p)}});

   }
   else if(q.tipo==='jatos')for(const f of q.fendas)list.push({kind:'cz-fenda',y:f.y+(f.e===2?34:0),priority:1,paint(){pintaFenda(q,f)}});
   else if(q.tipo==='sinos')for(const z of q.sinos)list.push({kind:'cz-sino',y:z.y+8,priority:1,paint(){pintaSino(q,z)}});
   else if(q.tipo==='brasas'&&!(S.selos&SALAS[S.sala].selo))for(const o of q.pocas)list.push({kind:'cz-poca',y:o.y-34,priority:0,paint(){pintaPoca(o)}});
   else if(q.tipo==='capitao'){
    if(q.aberta&&S.def.id==='zorvath')list.push({kind:'cz-trono',y:BAND_TOP-15,priority:0,paint(){pintaTrono(q.portaX,P.t)}});
    list.push({kind:'cz-porta2',y:BAND_TOP-14,priority:0,paint(){pintaPorta(q,q.portaX,q.aberta)}});
   }
   else if(q.tipo==='rachaduras'&&!(S.selos&SALAS[S.sala].selo))for(const l of q.lajes)list.push({kind:'cz-laje',y:l.y-30,priority:0,paint(){pintaLaje(l)}});
  }
  if(S.sala){
   for(const q of portais(S))list.push({kind:'cz-porta',y:BAND_TOP-14,priority:0,paint(){pintaPortal(q,S.selos)}});
   const R=SALAS[S.sala];
   if(seloDisponivel(S,R))list.push({kind:'cz-selo',y:ALTAR_Y,priority:1,paint(){pintaSelo(R)}});
  }
  return list.sort((x,y)=>x.y-y.y||(x.priority||0)-(y.priority||0));
 }catch(e){return list}
};

const NOMES_ZOR=['avatar_capitao','mob_soldado','mob_atirador','mob_guarda','mob_capitao','fx_cristal','fx_chuva','pilar_0','pilar_1','pilar_2','laje_0','laje_1','laje_2','porta_fechada','porta_aberta','faixa',...SELOS.map(s=>s.arte),...[0,1,2,3].flatMap(i=>['prisma_apagado_'+i,'prisma_aceso_'+i])];
const NOMES_FORJA=['avatar_kuroen','mob_alma','mob_arqueiro','mob_colosso','mob_kuroen','fenda_apagada','fenda_aviso','fenda_jato','laje_fria','laje_brasas','laje_chamas','fx_armadilhas','fx_brasas','fx_flecha_corte','porta_fechada','porta_aberta','faixa','selo_galeria','selo_galeria_rubi','selo_patio','selo_patio_rubi',...[0,1,2].flatMap(i=>['sino_'+i+'_apagado','sino_'+i+'_tocando'])];
const nomesArte=()=>CAMP===CAMPS.kuroen?NOMES_FORJA:NOMES_ZOR;

/* ---------- convidado (Cruzada online): o navegador só espelha o que o servidor manda ---------- */
const NET={ids:new Map(),cam:null};
function avisoHtml(html){
 let el=document.getElementById('arcBanner');
 if(!el){el=document.createElement('div');el.id='arcBanner';el.setAttribute('role','status');const bt=document.getElementById('battle');if(!bt)return;bt.appendChild(el)}
 el.className='';void el.offsetWidth;el.innerHTML=html;el.className='show go';
}
function netSala(cz){
 const S=inStage();
 if(!S||!SALAS[cz.sala])return false;
 const mudou=S.sala!==cz.sala||S.visita!==cz.visita;
 S.selos=cz.selos;
 if(mudou){mudarSala(S,cz.sala);NET.ids.clear();NET.first=false;}
 S.visita=cz.visita;
 S.transicao=cz.fade==null?null:{t:cz.fade};
 return mudou;
}
function atualizarFade(S){
 let el=document.getElementById('czFade');
 if(!el){el=document.createElement('div');el.id='czFade';el.setAttribute('aria-hidden','true');document.getElementById('battle').appendChild(el);}
 const t=S.transicao?.t;
 const opacity=t==null?0:Math.max(0,Math.min(t/FADE,(TRANSICAO-t)/FADE,1));
 el.style.opacity=String(opacity);
}
const modeHUDAntes=modeHUD;
modeHUD=function(){
 modeHUDAntes.apply(this,arguments);
 const S=inStage();
 if(S?.sala)atualizarFade(S);
};
function netAplica(cz){
 const S=inStage()?modeRun.stage:null;if(!S||!cz)return;
 S.guest=true;S.phase=cz.ph;S.wave=cz.w;S.nextTrig=cz.nt;S.bossOn=!!cz.bo;S.kills=cz.k;NET.cam=cz.cam;S.lockCx=null;
 if(NET.cam!=null&&NET.first!==true){S.camX=NET.cam;NET.first=true}
 const vistos=new Set();
 for(const d of cz.mo){
  const id=d[0];vistos.add(id);let a=NET.ids.get(id);
  if(!a){a=window.ArcadeAPI&&ArcadeAPI.spawnMob(d[5],d[1],d[2],{small:!!d[6]});if(!a)continue;if(d[11]){a.label=CAMP.rotulo;a.r+=6;a.mob.chefe=true}a.mob.entered=true;a.inv=0;NET.ids.set(id,a)}
  a.x=d[1];a.y=d[2];a.hp=d[3];a.max=d[4];const m=a.mob;m.face=d[7]?Math.PI:0;m.netPose={name:d[8],i:d[9]};m.shield=d[12];m.flash=d[13]?.1:0;m.t=d[14];m.netEntrada=d[15];
 }
 for(const [id,a] of [...NET.ids]){
  if(vistos.has(id))continue;
  NET.ids.delete(id);a.hp=0;a.dead=true;const m=a.mob;
  S.corpses.push({x:a.x,y:a.y,t:0,look:m.look,art:m.art,scale:m.cfg.scale,r:m.cfg.r,flip:Math.cos(m.face)<0});
  S.mobs=S.mobs.filter(z=>z!==a);actors=actors.filter(z=>z!==a);
 }
 const dono={hp:1,max:1,mob:null};
 S.proj=cz.pr.map(d=>({x:d[0],y:d[1],vx:d[2],vy:d[3],r:d[4],t:d[5],life:9,dmg:0,owner:dono,homing:d[6]}));
 S.bombs=cz.bm.map(d=>({x:d[0],y:d[1],t:d[2],dur:d[3],r:d[4],dmg:0,owner:{mob:{chefe:!!d[5]}}}));
 {   // convidado: comida que sumiu perto de um herói = foi pega; mostra o efeito de cura aqui também
  const novos=cz.fd.map(d=>({kind:d[0],x:d[1],y:d[2],t:(S.t||0)}));
  try{for(const f of S.food||[]){if(novos.some(n=>Math.abs(n.x-f.x)<2&&Math.abs(n.y-f.y)<2))continue;
   const q=actors.filter(z=>z.team===0&&z.hp>0).sort((x,y)=>Math.hypot(x.x-f.x,x.y-f.y)-Math.hypot(y.x-f.x,y.y-f.y))[0];
   if(q&&Math.hypot(q.x-f.x,q.y-f.y)<70)ArcadeAPI.curaFx(q,Math.round(q.max*(f.kind==='apple'?.22:f.kind==='meat'?.38:.65)),f.kind==='apple'?'Poção':f.kind==='meat'?'Carne':'Banquete')}}catch{}
  S.food=novos;
 }
 if(cz.pc)aplica(cz.pc);
 if(Array.isArray(cz.fx)&&S.pecas)S.pecas.fx=cz.fx;
 if(cz.ba)for(const h of cz.ba)avisoHtml(h);
}
function netPasso(S,dt){   // entre dois estados do servidor: suaviza a câmera e continua os tiros e as bombas
 if(NET.cam!=null)S.camX+=(NET.cam-S.camX)*Math.min(1,dt*10);
 if(S.transicao)S.transicao.t=Math.min(TRANSICAO,S.transicao.t+dt);
 for(const o of S.proj){o.x+=o.vx*dt;o.y+=o.vy*dt;o.t+=dt}
 for(const bm of S.bombs)bm.t-=dt;
 for(const c of S.corpses)c.t+=dt;
 S.corpses=S.corpses.filter(c=>c.t<.9);
 for(const f of (S.pecas?.fx||[]))f.t+=dt;
 if(S.pecas?.fx)S.pecas.fx=S.pecas.fx.filter(f=>f.t<.6);
 for(const a of alvos())a.y=Math.max(BAND_TOP,Math.min(BAND_BOT,a.y));
 S.t=(S.t||0)+dt;modeRun.elapsed=(modeRun.elapsed||0)+dt;
}

/* ---------- rede: o servidor manda o estado das peças; o navegador só desenha ---------- */
function pack(){
 const P=inStage()&&modeRun.stage.pecas;if(!P)return null;
 return{t:Math.round(P.t*100)/100,q:P.pecas.map(q=>{
  if(q.tipo==='lasers')return{e:q.pil.map(p=>p.estado==='fogo'?2:p.estado==='aviso'?1:0)};
  if(q.tipo==='prismas')return{es:q.estado,i:q.idx,c:q.confirmados||0,l:q.pos.map(p=>Math.round(p.lit*100)/100),a:q.aberta?1:0};
  if(q.tipo==='rachaduras')return{l:(modeRun.stage.selos&SALAS[modeRun.stage.sala].selo)?[]:q.lajes.filter(l=>l.e>0).map(l=>[l.i,l.e,Math.round(l.t*100)/100,Math.round(l.boom*100)/100])};
  if(q.tipo==='capitao')return{es:q.estado,a:q.aberta?1:0};
  if(q.tipo==='jatos')return{e:q.fendas.map(f=>f.e)};
  if(q.tipo==='sinos')return{es:q.estado,a:q.aberta?1:0,s:q.sinos.map(z=>z.mudo?2:Math.round(z.prog*100)/100)};
  if(q.tipo==='brasas')return{p:(modeRun.stage.selos&SALAS[modeRun.stage.sala].selo)?[]:q.pocas.map(o=>[Math.round(o.x),Math.round(o.y),o.e,Math.round(o.t*100)/100])};
  return{}})};
}
function aplica(d){
 const P=inStage()&&modeRun.stage.pecas;if(!P||!d)return;
 P.t=d.t;
 d.q.forEach((x,i)=>{const q=P.pecas[i];if(!q||!x)return;
  if(q.tipo==='lasers'){q.pil.forEach((p,k)=>{p.estado=['ocioso','aviso','fogo'][x.e[k]|0]})}
  else if(q.tipo==='prismas'){q.estado=x.es;q.idx=x.i;q.confirmados=x.c||0;q.pos.forEach((p,k)=>{p.lit=x.l[k]||0});q.aberta=!!x.a}
  else if(q.tipo==='rachaduras'){for(const l of q.lajes){l.e=0;l.t=0;l.boom=0}for(const d of x.l){const l=q.lajes[d[0]];if(l){l.e=d[1];l.t=d[2];l.boom=d[3]}}}
  else if(q.tipo==='capitao'){q.estado=x.es;q.aberta=!!x.a}
  else if(q.tipo==='jatos'){q.fendas.forEach((f,k)=>{f.e=x.e[k]|0})}
  else if(q.tipo==='sinos'){q.estado=x.es;q.aberta=!!x.a;q.sinos.forEach((z,k)=>{const v=x.s[k];z.mudo=v===2;z.prog=v===2?1:v||0})}
  else if(q.tipo==='brasas'){q.pocas=(x.p||[]).map(d=>({x:d[0],y:d[1],e:d[2],t:d[3],tick:0}))}
 });
}
window.CruzadaPecas={irPara:id=>{const S=inStage();if(S)mudarSala(S,id)},ENTRADA_Y,ALTAR_Y,portais,netSala,imagens:()=>nomesArte().map(arte),usarCampanha,CAMPS,get SALAS(){return SALAS},netAplica,pack,aplica,CFG,PLANOS,montar,estadoPilar,get P(){return inStage()?modeRun.stage.pecas:null}};
})();
