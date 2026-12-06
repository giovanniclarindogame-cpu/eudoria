'use strict';
/*
 * Senha da Cruzada (em teste). A senha é conferida no SERVIDOR (CRUZADA_PIN, padrão 3108; vazio = pública). Aqui o jogo só pergunta,
 * manda para o servidor e, se der certo, guarda o que foi digitado neste aparelho para enviar ao procurar partida da Cruzada.
 */
(function(){
const KEY='eldoria.cruzada.pin';
const ler=()=>{try{return localStorage.getItem(KEY)||''}catch{return ''}};
const gravar=v=>{try{localStorage.setItem(KEY,v)}catch{}};
const PUBLICA=true;   // Cruzada aberta a todos (para voltar ao modo de teste com senha: PUBLICA=false e CRUZADA_PIN no servidor)
const liberada=()=>PUBLICA||!!ler()||window.CRUZADA_PUBLICA===true||/[?&]cruzada=1/.test(location.search);
function janela(rota='/conta/cruzada_pin',chave=null,titulo='CRUZADA · EM TESTE'){
 return new Promise(res=>{
  let el=document.getElementById('czPin');if(el)el.remove();
  el=document.createElement('div');el.id='czPin';el.className='czpin';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
  el.innerHTML=`<div class="czpin-box"><b>${titulo}</b><p>Digite a senha para entrar.</p><input id="czPinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="Senha"><small class="czpin-msg" role="status"></small><div class="czpin-btns"><button type="button" class="czpin-c">Cancelar</button><button type="button" class="czpin-ok">Entrar</button></div></div>`;
  (document.querySelector('dialog[open]')||document.body).appendChild(el);   // dentro do diálogo aberto (a camada superior do navegador cobriria a janela)
  const inp=el.querySelector('#czPinIn'),msg=el.querySelector('.czpin-msg');setTimeout(()=>inp.focus(),50);
  const fim=v=>{el.remove();res(v)};
  async function tenta(){
   const pin=inp.value.trim();if(!pin){msg.textContent='Digite a senha.';return}
   msg.textContent='Conferindo…';
   try{
    if(!window.ContaSrv||!ContaSrv.post)throw new Error('sem servidor');
    const r=await ContaSrv.post(rota,{pin});
    if(r.ok){if(chave){try{localStorage.setItem(chave,pin)}catch{}}else gravar(pin);return fim(true)}
    msg.textContent='Senha incorreta.';inp.value='';inp.focus();
   }catch{msg.textContent='Não consegui falar com o servidor.'}
  }
  el.querySelector('.czpin-ok').onclick=tenta;el.querySelector('.czpin-c').onclick=()=>fim(false);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')tenta();if(e.key==='Escape')fim(false)});
 });
}
const MODOS={
 solo:{nome:'Solo',detalhe:'Só você',acao:'Iniciar Cruzada',entrar:()=>OnlineV45.procurar('cruzada',{solo:true})},
 fila:{nome:'Procurar dupla',detalhe:'Online · bot após 20 s',acao:'Buscar parceiro',entrar:()=>OnlineV45.procurar('cruzada')},
 amigo:{nome:'Com amigo',detalhe:'Online · por convite',acao:'Abrir amigos',entrar:()=>AmigosV68.abrir()}
};
const ARTE='assets/cruzada_zorvath_v88/';
const FORJA={
 arte:'assets/cruzada_forja_v89/',titulo:'A Forja Rubra',boss:'Brasagor',capa:'capa_lobby.webp',avatar:'avatar_kuroen.webp',
 sub:'A marcha até o Salão do Mestre',intro:'Atravesse as quatro salas em linha reta, sobreviva às armadilhas da forja e derrote Brasagor, o Ferreiro Rubro.',salas:'4 salas',
 rota:[['fenda_jato.webp','Galeria das Brasas','Fendas jorram fogo em xadrez: troque de casa.'],['sino_0_apagado.webp','Sala dos Sinos','Silencie os sinos entre as badaladas.'],['laje_brasas.webp','Pátio de Cinzas','Poças de lava se espalham pelo chão.'],['avatar_kuroen.webp','Salão do Mestre','Enfrente Brasagor.']],
 modos:{solo:{nome:'Solo',detalhe:'Só você',acao:'Iniciar Cruzada',entrar:()=>iniciarForja('solo')},duo:{nome:'Com aliado',detalhe:'O jogo controla seu parceiro',acao:'Iniciar com aliado',entrar:()=>iniciarForja('duo')},
  fila:{nome:'Procurar dupla',detalhe:'Online · bot após 20 s',acao:'Buscar parceiro',entrar:()=>OnlineV45.procurar('cruzada')},
  amigo:{nome:'Com amigo',detalhe:'Online · por convite',acao:'Abrir amigos',entrar:()=>AmigosV68.abrir()}}
};
function iniciarForja(team){try{ArcadeAPI.setSave({sel:'kuroen',team});ArcadeAPI.startStage()}catch(err){console.error('[Eldoria] Forja Rubra',err);try{toast('Não consegui abrir a Forja Rubra')}catch{}}}
function telaCruzada(F){
 const MODOS_=F?F.modos:MODOS,ARTE_=F?F.arte:ARTE;
 const escolhas=Object.entries(MODOS_).map(([id,modo])=>`
  <label class="czl-mode"><input type="radio" name="tipoCruzada" value="${id}" ${id==='solo'?'checked':''}>
   <span><b>${modo.nome}</b><small>${modo.detalhe}</small></span></label>`).join('');
 const R_=F?F.rota.map(([im,n,d],i)=>`<li><img src="${ARTE_}${im}?v=${im==='avatar_kuroen.webp'?2:1}" alt=""${i===3?' class="czl-avatar"':''}><div><b>${n}</b><small>${d}</small></div></li>`).join(''):null;
 return `<div class="czl-page">
  <header class="czl-head">
   <button class="czl-back" type="button" data-cz-voltar autofocus><span aria-hidden="true">←</span> Lobby</button>
   <div class="czl-title"><span>CRUZADA ARCADE</span><h1 id="czlTitle">${F?F.titulo:'A Marcha Cristalina'}</h1></div>
  </header>
  <div class="czl-content">
   <figure class="czl-cover">
    <img src="${ARTE_}capa_lobby.webp?v=${F?2:1}" width="864" height="648" alt="">
    <figcaption><span>CHEFE DA FASE</span><b>${F?F.boss:'Capitão Cristalino'}</b></figcaption>
   </figure>
   <section class="czl-info" aria-labelledby="czlRouteTitle">
    <div class="czl-intro">
     <h2 id="czlRouteTitle">${F?'O caminho até o Mestre':'O caminho até o trono'}</h2>
     <p>${F?F.intro:'Escolha uma ala na Encruzilhada e reúna os dois Selos Imperiais para abrir a Antecâmara.'}</p>
     <div class="czl-facts"><span>${F?F.salas:'5 salas'}</span><span>${Math.floor(ARENA_MODES.stage.seconds/60)} min de limite</span>${F?'<small>Fase em teste · sem prêmio</small>':'<small>Prêmio na <strong>1ª vitória do dia</strong></small>'}</div>
    </div>
    <ol class="czl-route">${R_||`
     <li><img src="${ARTE}pilar_2.webp?v=2" alt=""><div><b>Galeria dos Raios</b><small>Desvie dos feixes de cristal.</small></div></li>
     <li><img src="${ARTE}selo_arquivo.webp?v=2" alt=""><div><b>Arquivo Cristalino</b><small>Decifre a ordem dos prismas.</small></div></li>
     <li><img src="${ARTE}selo_arsenal.webp?v=2" alt=""><div><b>Arsenal Imperial</b><small>Cuidado com o piso rachado.</small></div></li>
     <li><img src="${ARTE}avatar_capitao.webp?v=1" alt="" class="czl-avatar"><div><b>Antecâmara do Trono</b><small>Enfrente o Capitão Cristalino.</small></div></li>
    `}</ol>
   </section>
  </div>
  <form class="czl-footer">
   <fieldset class="czl-modes"><legend class="czl-sr">Modo de entrada</legend>${escolhas}</fieldset>
   <button class="czl-start" type="submit">${MODOS_.solo.acao}</button>
  </form>
 </div>`;
}
function abrirMarcha(F){
 window.__cruzCamp=F?'kuroen':null;   // qual cruzada o online procura (a Forja Rubra tem fila própria no servidor)
 if(!F&&!liberada()){janela().then(ok=>{if(ok)abrir()});return}
 const MODOS_=F?F.modos:MODOS;
 if(document.getElementById('czEntrada'))return;
 const tela=document.createElement('dialog');
 tela.id='czEntrada';
 tela.setAttribute('aria-labelledby','czlTitle');
 tela.innerHTML=telaCruzada(F);
 const form=tela.querySelector('form');
 const botao=tela.querySelector('.czl-start');
 tela.querySelector('[data-cz-voltar]').addEventListener('click',()=>tela.close());
 tela.addEventListener('close',()=>tela.remove());
 form.addEventListener('change',()=>{botao.textContent=MODOS_[form.elements.tipoCruzada.value].acao});
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const id=form.elements.tipoCruzada.value;
  tela.close();
  try{MODOS_[id].entrar()}catch(err){
   console.error(err);
   try{toast(id==='amigo'?'Amigos indisponível agora':'Online indisponível agora')}catch{}
  }
 });
 document.body.appendChild(tela);
 tela.showModal();
}
/* ---------- escolha da Cruzada: 1ª (Marcha Cristalina) e 2ª (Forja Rubra, em breve · senha de teste) ---------- */
const KEY2='eldoria.cruzada2.pin';
const forjaLiberada=()=>{try{return !!localStorage.getItem(KEY2)}catch{return false}};
function abrir(){
 if(document.getElementById('czSeletor'))return;
 const t=document.createElement('dialog');t.id='czSeletor';t.setAttribute('aria-labelledby','czsTitulo');
 const desenha=()=>{const lib=forjaLiberada();
  t.innerHTML=`<div class="czs-page"><header class="czs-head"><button class="czl-back" type="button" data-czs="voltar"><span aria-hidden="true">←</span> Lobby</button><div class="czl-title"><span>CRUZADA ARCADE</span><h1 id="czsTitulo">Escolha a travessia</h1></div></header>
   <div class="czs-cards">
    <button type="button" class="czs-card" data-czs="marcha"><img src="${ARTE}capa_lobby.webp?v=1" alt=""><span class="czs-txt"><small>1ª CRUZADA</small><b>A Marcha Cristalina</b><em>Chefe: Capitão Cristalino</em><i class="czs-tag ok">DISPONÍVEL</i></span></button>
    <button type="button" class="czs-card forja ${lib?'teste':'trava'}" data-czs="forja"><img src="assets/cruzada_forja_v89/capa_lobby.webp?v=2" alt=""><span class="czs-txt"><small>2ª CRUZADA</small><b>A Forja Rubra</b><em>Chefe: Brasagor</em><i class="czs-tag">${lib?'EM BREVE · EM TESTE':'EM BREVE'}</i></span></button>
   </div></div>`;};
 desenha();
 t.addEventListener('click',async e=>{
  const b=e.target.closest('[data-czs]');if(!b)return;
  const a=b.dataset.czs;
  if(a==='voltar'){t.close();return}
  if(a==='marcha'){t.close();abrirMarcha();return}
  if(a==='forja'){
   if(!forjaLiberada()){const ok=await janela('/conta/cruzada2_pin',KEY2,'2ª CRUZADA · EM TESTE');if(ok)desenha();return}
   t.close();abrirMarcha(FORJA);
  }
 });
 t.addEventListener('close',()=>t.remove());
 document.body.appendChild(t);t.showModal();
}
window.CruzadaOnline={abrir,abrirMarcha,abrirForja:()=>abrirMarcha(FORJA)};
window.CruzadaPin={forjaLiberada,liberada,pin:ler,pedir:janela,sair(){gravar('')}};
})();
