'use strict';
/*
 * Tela de carregamento (v51) — antes de toda luta, carrega e "aquece" tudo que ela precisa, sob uma tela própria.
 *  - Os campeões da luta (os que aparecem em `actors`) têm suas artes baixadas e decodificadas (lista em js/precarga_dados.js, gerada por
 *    scripts/gerar_precarga.cjs) e são desenhados uma vez fora da tela, para o jogo montar os recortes de sprites (getImageData) e enviar as
 *    imagens à placa de vídeo AGORA e não no meio da luta (era isso que travava o duelo em celular fraco).
 *  - Durante a espera a luta fica parada (state='loading'); depois segue com a contagem normal (3-2-1).
 *  - Se tudo já estiver pronto (mesmos campeões da luta anterior), nem aparece: a luta começa na hora.
 *  - Online: o jogo avisa "pronto" e espera o outro lado (Carregamento.opcoes={esperar:true}, Carregamento.liberar()).
 *  - ?semcarga=1 desliga (para comparar). Tempo máximo de espera: 25 s; depois a luta começa assim mesmo.
 */
(function(){
const $q=s=>document.querySelector(s);
const OFF=/[?&]semcarga=1/.test(location.search);
const MAX_MS=25000,MIN_MS=700;
// Decoded/uploaded images survive between matches; prepare only new sheets.
const decodificadas=new WeakSet(),enviadas=new WeakSet();
const C=window.Carregamento={aquecer:{},on:false,esperando:false,morno:new Set(),opcoes:null,aoPreparar:null,liberado:false,ultima:null};
let sequencia=0;
const DICAS=[
 'Arraste uma habilidade para escolher a direção do golpe.',
 'Use o botão de dash para ganhar um instante de invulnerabilidade.',
 'Confira a recarga e os requisitos da ultimate do seu campeão.',
 'O duelo é melhor de 3 rounds: quem vencer 2 leva a luta.',
 'Cada campeão tem um jeito próprio de lutar: teste todos no Dojo.',
 'A primeira vitória online com recompensa integral dá o dobro de XP de conta.'
];
// ---------- Caçada: tela própria do chefe (arte do Zorvath) ----------
const DICAS_CACADA=[
 'Fique longe do círculo rosa: o Chicote de Cauda atinge tudo ao redor dele.',
 'Pilares de cristal bloqueiam o Raio Perfurante. Use-os como cobertura.',
 'Na Pressão Psíquica, saia do círculo antes que ele feche.',
 'Supernova: cause muito dano para interromper ou saia da área.',
 'Depois de uma Supernova interrompida, o Zorvath fica exausto: ataque com tudo!',
 'Em dupla, um chama a atenção enquanto o outro ataca.'
];
const ehCacada=custom=>{try{return !!(custom&&custom.cacada)||!!(typeof modeRun!=='undefined'&&modeRun&&modeRun.hunt)||!!(window.OnlineV46&&OnlineV46.match&&OnlineV46.match.caca)||(window.__huntBossOverride&&arenaModeId==='guardian'&&battleActivity!=='training')}catch{return false}};
const ehCruzada=()=>['zorvath','kuroen'].includes(modeRun?.stage?.def?.id);
const DICAS_CRUZADA=[
 'Observe a ordem das luzes antes de pisar nos prismas.',
 'As linhas no piso avisam onde os pilares vão disparar.',
 'Procure os dois selos imperiais para abrir a antecâmara do trono.'
];
const DICAS_FORJA=[
 'As fendas jorram em xadrez: troque de casa quando uma brilhar.',
 'Silencie cada sino enquanto está calmo e saia antes da badalada.',
 'Poças de lava queimam aos poucos: não fique parado no Pátio de Cinzas.',
 'Quando Brasagor acender a lâmina, mantenha distância.'
];
function extrasModo(custom){
 if(ehCruzada()){const c=modeRun.stage.def.id;return [...Object.keys(CruzadaPecas.SALAS).map(id=>ArcadeAPI.imagemFase(id==='galeria'?c:c+':'+id)),...CruzadaPecas.imagens()]}
 return ehCacada(custom)?extrasCacada():[];
}
const EXTRAS=new Map();
const ehKuroen=()=>{try{return HuntAPI.bossOfDay().id==='kuroen'}catch{return false}};
function extrasCacada(){
 const ARTE_BOSS=ehKuroen()?'assets/chefes_v78/kuroen/':'assets/chefes_v78/zorvath/';   // folhas do chefe, efeitos, arena e ícones: baixadas aqui, sob a tela de carregamento
 const urls=[];for(const f of [1,2,3])for(const l of 'ABC')urls.push(ARTE_BOSS+'forma'+f+'_'+l+'.webp');
 urls.push(ARTE_BOSS+'arena.webp',ARTE_BOSS+'pilar.webp');
 for(const n of ['supernova','raio','disco','poder'])urls.push(ARTE_BOSS+'efeitos/'+n+'.webp?v='+({supernova:1,raio:1,disco:1,poder:1})[n]);
 for(let i=0;i<6;i++)urls.push(ARTE_BOSS+'icones/s'+i+'.webp?v=1');
 for(let i=0;i<3;i++)urls.push(ARTE_BOSS+'icones/b'+i+'.webp?v=1');
 return urls.map(u=>{let im=EXTRAS.get(u);if(!im){im=new Image();im.src=u;EXTRAS.set(u,im)}return im});
}
const nomeHeroi=id=>{try{return CHAMPIONS[id].name}catch{return 'Campeão'}};
const arte=id=>{try{return championArt(CHAMPIONS[id])}catch{return ''}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const quadro=()=>new Promise(r=>{let ok=false;const f=()=>{if(!ok){ok=true;r()}};requestAnimationFrame(f);setTimeout(f,60)});   // rAF não roda em aba escondida
const heroisDaLuta=()=>{const s=new Set();for(const a of (typeof actors!=='undefined'&&actors)||[]){if(Number.isInteger(a.skin)&&CHAMPIONS[a.skin]&&Array.isArray(a.kit)&&a.kit.length===6)s.add(a.skin)}return[...s]};
function imagensDe(ids){
 const urls=new Set();for(const id of ids)for(const u of (window.PRECARGA&&PRECARGA[id])||[])urls.add(u);
 return [...urls].map(u=>window.LazyArt&&LazyArt.porUrl.get(u)).filter(Boolean);
}
const pronta=im=>{try{return im.__lz&&!im.__lz.on?false:(im.complete&&im.naturalWidth>0)}catch{return false}};
function rotuloModo(){
 try{if(arenaModeId&&ARENA_MODES[arenaModeId])return String(ARENA_MODES[arenaModeId].name).toUpperCase()}catch{}
 try{if(battleActivity==='training')return 'DOJO'}catch{}
 try{return matchMode==='2v2'?'EQUIPES 2×2':'DUELO 1×1'}catch{}return 'LUTA';
}

/* ---------- tela ---------- */
function tela(){
 let el=$q('#carregandoV51');if(el)return el;
 el=document.createElement('section');el.id='carregandoV51';el.hidden=true;el.setAttribute('role','status');el.setAttribute('aria-live','polite');
 document.body.appendChild(el);return el;
}
function lado(id,rotulo,dir){
 const img=id!=null?`<img src="${esc(arte(id))}" alt="" draggable="false">`:'<span class="c51-q">?</span>';
 return `<figure class="c51-side ${dir}">${img}<figcaption>${esc(rotulo)}</figcaption></figure>`;
}
function mostrar(ids,custom){
 const el=tela();
 let esq=null,dir=null;try{esq=Number.isInteger(p?.skin)?p.skin:null;dir=(b&&Number.isInteger(b.skin)&&Array.isArray(b.kit)&&b.kit.length===6)?b.skin:null}catch{}
 const cruz=ehCruzada();
 el.classList.toggle('c51-cruzada',cruz);
 if(cruz)dir=actors.find(a=>a!==p&&a.team===0)?.skin??null;
 if(custom){esq=Number.isInteger(ids[0])?ids[0]:null;dir=null}
 if(ehCacada(custom)){
  el.classList.add('c51-cacada');
  const kur=ehKuroen();el.classList.toggle('c51-kuroen',kur);
  el.innerHTML=`<div class="c51-art"></div><div class="c51-wrap c51-cac"><header><small>CAÇADA DO DIA</small><b>${kur?'KUROEN':'ZORVATH'}</b><em>${kur?'O Incandescente':'Imperador Cristalino'}</em></header><div class="c51-low"><div class="c51-bar"><i></i></div><p class="c51-msg">Carregando…</p><p class="c51-dica">${esc((()=>{let d=DICAS_CACADA;try{if(kur&&HuntAPI.bossOfDay().tips?.length)d=HuntAPI.bossOfDay().tips}catch{}return d[Math.floor(Math.random()*d.length)]})())}</p></div></div>`;
  el.hidden=false;el.classList.remove('sai');document.body.classList.add('c51-on');C.on=true;return;
 }
 el.classList.remove('c51-cacada');
 const rivalNome=(()=>{try{return b?.label||'Rival'}catch{return 'Rival'}})();
 el.innerHTML=`<div class="c51-bg"></div><div class="c51-wrap">
  <header><small>${esc(custom?custom.topo:rotuloModo())}</small><b>${esc(custom?custom.titulo:'PREPARANDO A ARENA')}</b></header>
  <div class="c51-vs">${lado(esq,esq!=null?nomeHeroi(esq):'Você','left')}<div class="c51-vsx"><b>${cruz?(dir==null?'➜':'+'):'VS'}</b></div>${cruz&&dir==null?'':lado(dir,dir!=null?nomeHeroi(dir):(custom?'Rival':rivalNome),'right')}</div>
  <div class="c51-bar"><i></i></div><p class="c51-msg">Carregando…</p><p class="c51-dica">${esc(cruz?((modeRun?.stage?.def?.id==='kuroen')?DICAS_FORJA:DICAS_CRUZADA)[Math.floor(Math.random()*(modeRun?.stage?.def?.id==='kuroen'?DICAS_FORJA:DICAS_CRUZADA).length)]:DICAS[Math.floor(Math.random()*DICAS.length)])}</p></div>`;
 el.hidden=false;el.classList.remove('sai');document.body.classList.add('c51-on');
 C.on=true;
}
function progresso(f,msg){
 const el=$q('#carregandoV51');if(!el)return;
 if(f!=null){const i=el.querySelector('.c51-bar i');if(i)i.style.width=Math.max(4,Math.min(100,Math.round(f*100)))+'%'}
 if(msg){const m=el.querySelector('.c51-msg');if(m)m.textContent=msg}
}
function esconder(){
 const el=$q('#carregandoV51');C.on=false;document.body.classList.remove('c51-on');if(!el||el.hidden)return;
 el.classList.add('sai');setTimeout(()=>{if(!C.on)el.hidden=true},260);
}

/* ---------- segurar e retomar a luta ---------- */
function segurar(){
 C.estado={count:typeof count==='number'?count:3.4};
 state='loading';const c=$q('#countdown');if(c)c.style.display='none';
}
function retomar(){
 if(state!=='loading')return false;
 state='count';count=C.estado?.count??3.4;last=performance.now();
 const c=$q('#countdown');if(c){c.style.display='flex';c.dataset.go='false'}
 return true;
}

/* ---------- preparo ---------- */
async function preparar(ids,imgs,mostrarTela,atual){
 const t0=performance.now(),total=imgs.length+ids.length;let feito=0;
 const passo=msg=>{feito++;if(mostrarTela&&atual())progresso(feito/total,msg)};
 // 1) baixar
 imgs.forEach(im=>{try{lazyStart(im)}catch{}});
 const cancelar=[];
 const baixar=Promise.all(imgs.map(im=>new Promise(res=>{
  let concluida=false;
  const fim=()=>{if(concluida)return;concluida=true;im.removeEventListener('load',fim);im.removeEventListener('error',fim);passo(`Carregando as artes… ${Math.min(feito+1,imgs.length)}/${imgs.length}`);res()};
  if(pronta(im)||im.complete)return fim(); // a completed network error must not wait another 25 s
  im.addEventListener('load',fim);im.addEventListener('error',fim);cancelar.push(fim);
 })));
 let limite;
 try{await Promise.race([baixar,new Promise(r=>{limite=setTimeout(r,MAX_MS)})])}
 finally{clearTimeout(limite);for(const fim of cancelar)fim()}
 if(!atual())return false;
 // 2) decodificar (em lotes, para a tela continuar viva)
 if(mostrarTela)progresso(null,'Preparando as imagens…');
 const novas=imgs.filter(im=>pronta(im)&&!decodificadas.has(im));
 for(let i=0;i<novas.length;i+=4){
  await Promise.all(novas.slice(i,i+4).map(async im=>{try{if(im.decode)await im.decode();decodificadas.add(im)}catch{}}));
  await quadro();
  if(!atual())return false;
  if(performance.now()-t0>MAX_MS+8000)break;
 }
 // 2b) passa cada folha inteira por um desenho reduzido: obriga o navegador a decodificá-la e mandá-la à placa de vídeo agora
 {const mini=document.createElement('canvas');mini.width=mini.height=48;const gm=mini.getContext('2d');
  const enviar=imgs.filter(im=>pronta(im)&&!enviadas.has(im));
  for(let i=0;i<enviar.length;i++){const im=enviar[i];try{gm.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,48,48);enviadas.add(im)}catch{}if(i%3===2)await quadro()}
  mini.width=mini.height=0;}
 // 2c) aquecedores próprios de cada campeão (a 1ª leitura de pixels de cada folha de efeito é a parte cara; as seguintes são baratas)
 for(const id of ids){const w=C.aquecer[id];if(w&&!C.morno.has(id)){try{await w()}catch(e){console.warn('[Eldoria] aquecedor',id,e)}await quadro()}}
 // 3) aquecer: desenha cada campeão uma vez fora da tela (monta os recortes de sprites e envia as imagens à placa de vídeo)
 const cv=document.createElement('canvas');cv.width=cv.height=200;const g=cv.getContext('2d');
 for(const id of ids){
  if(!atual())return false;
  if(mostrarTela)progresso(null,`Aquecendo ${nomeHeroi(id)}…`);
  if(!C.morno.has(id)){
   const boneco={...lobbyActor,skin:id};
   for(let k=0;k<3;k++){
    if(!atual())return false;
    try{g.clearRect(0,0,200,200);g.save();g.translate(100,172);g.imageSmoothingEnabled=false;drawAnimatedFighter(g,boneco,150,k*.37)}catch{}
    try{g.restore()}catch{}
    await quadro();
   }
   C.morno.add(id);
  }
  passo();
 }
 return true;
}
async function iniciarPreparo(mostrarTela,op,vez){
 let {esperar,soloOnline,sair}=op;
 if(vez!==sequencia)return;
 if(state!=='loading'){mostrarTela=false;esperar=false}   // alguém já mudou o estado (luta que começa direto, tutorial): só prepara por baixo, sem tela por cima
 const ids=heroisDaLuta(),imgs=imagensDe(ids).concat(extrasModo());
 const tudoPronto=imgs.every(pronta)&&ids.every(id=>C.morno.has(id));
 C.ultima={ids,imagens:imgs.length,rapido:tudoPronto};
 if(tudoPronto){if(esperar)C.aoPreparar?.();if(!esperar){C.opcoes=null;retomar();return}}
 else{
  if(mostrarTela)mostrar(ids);
  const t0=performance.now();
  try{await preparar(ids,imgs,mostrarTela,()=>vez===sequencia)}catch(e){console.warn('[Eldoria] preparo da luta',e)}
  if(mostrarTela){const falta=MIN_MS-(performance.now()-t0);if(falta>0)await new Promise(r=>setTimeout(r,falta))}
  if(vez!==sequencia)return;
  if(state!=='loading'){esconder();return}
  if(esperar)C.aoPreparar?.();
 }
 // online: espera o outro lado
 if(esperar&&!C.liberado){
  C.esperando=true;
  if(mostrarTela){
   if(!C.on)mostrar(ids);
   progresso(1,soloOnline?'Aguardando o servidor…':ehCruzada()?'Esperando a dupla…':'Esperando o rival…');
   if(soloOnline){
    const botao=document.createElement('button');
    botao.type='button';botao.className='ghost c51-sair';botao.textContent='Sair da partida';
    botao.addEventListener('click',()=>sair('Você saiu da Cruzada.'),{once:true});
    tela().appendChild(botao);
   }
  }
  const liberado=await new Promise(res=>{
   const timer=setTimeout(()=>C.resolver?.(false),MAX_MS);
   C.resolver=ok=>{clearTimeout(timer);C.resolver=null;res(ok)};
  });
  if(vez!==sequencia)return;
  if(soloOnline&&!liberado){sair('A Cruzada não recebeu resposta do servidor. Tente entrar novamente.');return}
  C.esperando=false;
 }
 C.liberado=false;C.opcoes=null;
 retomar();esconder();
}
// chamado pelo online quando o outro lado está pronto (ou quando chega o primeiro estado do servidor)
C.liberar=function(){C.liberado=true;C.resolver?.(true)};
C.cancelar=function(){sequencia++;C.resolver?.();C.opcoes=null;C.liberado=false;C.esperando=false;esconder()};

/* ---------- baixar antes, no clique (v67) ---------- */
// precisa(ids): true se ainda falta baixar/aquecer alguma arte desses campeões
C.precisa=function(ids,custom){
 ids=(ids||[]).filter(id=>Number.isInteger(id)&&CHAMPIONS[id]);
 if(!ids.length||OFF)return false;
 return !(imagensDe(ids).concat(extrasModo(custom)).every(pronta)&&ids.every(id=>C.morno.has(id)));
};
// garantir(ids, {topo,titulo}): mostra a tela de carregamento e baixa/prepara as artes desses campeões. Resolve quando termina (ou em MAX_MS).
C.garantir=async function(ids,custom){
 ids=(ids||[]).filter(id=>Number.isInteger(id)&&CHAMPIONS[id]);
 if(!C.precisa(ids,custom)||C.on)return false;
 const vez=++sequencia;
 const imgs=imagensDe(ids).concat(extrasModo(custom)),t0=performance.now();
 mostrar(ids,Object.assign({topo:'ENTRANDO',titulo:'PREPARANDO O JOGO'},custom||{}));
 try{await preparar(ids,imgs,true,()=>vez===sequencia)}catch(e){console.warn('[Eldoria] preparo antecipado',e)}
 const falta=MIN_MS-(performance.now()-t0);if(falta>0)await new Promise(r=>setTimeout(r,falta));
 if(vez!==sequencia)return false;
 esconder();return true;
};
// segundoPlano(ids): começa a baixar por trás (sem tela), por exemplo enquanto procura rivais
C.segundoPlano=function(ids){try{imagensDe((ids||[]).filter(id=>Number.isInteger(id)&&CHAMPIONS[id])).forEach(im=>{try{lazyStart(im)}catch{}})}catch{}};

/* ---------- aquecedores por campeão ---------- */
C.aquecer[4]=async function(){   // Eclipse: recorta e limpa o quadro 0 de cada folha de efeito
 if(typeof eclipse30Cell!=='function'||typeof ECLIPSE30_FX==='undefined')return;
 for(const k of Object.keys(ECLIPSE30_FX)){try{if(ECLIPSE30_FX[k].complete&&ECLIPSE30_FX[k].naturalWidth)eclipse30Cell(k,0)}catch{}await quadro()}
};

C.aquecer[2]=async function(){   // Ronin: prepara o quadro 0 de cada folha de efeito e já o desenha uma vez (envia à placa de vídeo)
 if(typeof astralSoftCell!=='function'||typeof ICHIGO27_FX==='undefined')return;
 const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');
 for(const k of Object.keys(ICHIGO27_FX)){const im=ICHIGO27_FX[k];try{if(im.complete&&im.naturalWidth){g.drawImage(astralSoftCell(im,0),0,0,64,64)}}catch{}await quadro()}
};

/* ---------- gancho: toda luta passa por start() ---------- */
if(!OFF){
 const prevShowScreen=showScreen;
 showScreen=function(){
  C.cancelar();
  return prevShowScreen.apply(this,arguments);
 };
 const prevStart=start;
 start=function(){
  const r=prevStart.apply(this,arguments);
  try{
   const op=C.opcoes||{};
   if(C.on||C.resolver)C.cancelar();
   C.liberado=false;
   const vez=++sequencia;
   if(state==='count'){segurar();setTimeout(()=>iniciarPreparo(true,op,vez),0)}   // adia: quem chamou ainda troca os campeões (swapHero) depois do start
   else if(state==='paused')setTimeout(()=>iniciarPreparo(false,{},vez),0);               // tutorial na frente: só prepara por baixo
  }catch(e){console.error('[Eldoria] tela de carregamento',e)}
  return r;
 };
}
})();
