'use strict';
/*
 * Senha da Cruzada (em teste). A senha é conferida no SERVIDOR (CRUZADA_PIN, padrão 3108; vazio = pública). Aqui o jogo só pergunta,
 * manda para o servidor e, se der certo, guarda o que foi digitado neste aparelho para enviar ao procurar partida da Cruzada.
 */
(function(){
const KEY='eldoria.cruzada.pin';
const ler=()=>{try{return localStorage.getItem(KEY)||''}catch{return ''}};
const gravar=v=>{try{localStorage.setItem(KEY,v)}catch{}};
const liberada=()=>!!ler()||window.CRUZADA_PUBLICA===true||/[?&]cruzada=1/.test(location.search);
function janela(){
 return new Promise(res=>{
  let el=document.getElementById('czPin');if(el)el.remove();
  el=document.createElement('div');el.id='czPin';el.className='czpin';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
  el.innerHTML=`<div class="czpin-box"><b>CRUZADA · EM TESTE</b><p>Digite a senha para entrar.</p><input id="czPinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="Senha"><small class="czpin-msg" role="status"></small><div class="czpin-btns"><button type="button" class="czpin-c">Cancelar</button><button type="button" class="czpin-ok">Entrar</button></div></div>`;
  document.body.appendChild(el);
  const inp=el.querySelector('#czPinIn'),msg=el.querySelector('.czpin-msg');setTimeout(()=>inp.focus(),50);
  const fim=v=>{el.remove();res(v)};
  async function tenta(){
   const pin=inp.value.trim();if(!pin){msg.textContent='Digite a senha.';return}
   msg.textContent='Conferindo…';
   try{
    if(!window.ContaSrv||!ContaSrv.post)throw new Error('sem servidor');
    const r=await ContaSrv.post('/conta/cruzada_pin',{pin});
    if(r.ok){gravar(pin);return fim(true)}
    msg.textContent='Senha incorreta.';inp.value='';inp.focus();
   }catch{msg.textContent='Não consegui falar com o servidor.'}
  }
  el.querySelector('.czpin-ok').onclick=tenta;el.querySelector('.czpin-c').onclick=()=>fim(false);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')tenta();if(e.key==='Escape')fim(false)});
 });
}
/* ---------- entrada da Cruzada: procurar dupla (20 s e entra um bot) ou chamar um amigo ---------- */
function abrir(){
 if(!liberada()){janela().then(ok=>{if(ok)abrir()});return}
 let el=document.getElementById('czEntrada');if(el)el.remove();
 el=document.createElement('div');el.id='czEntrada';el.className='czpin';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML=`<div class="czpin-box"><b>CRUZADA · A MARCHA CRISTALINA</b><p>Atravesse o corredor do trono: raios de cristal, prismas, piso rachado e o Capitão Cristalino. Só a 1ª vitória do dia dá recompensa.</p>
  <div class="czpin-btns" style="flex-direction:column"><button type="button" class="czpin-ok" data-cz="solo">🧍 Jogar solo <small style="display:block;font-weight:700">começa na hora, só você contra a fase</small></button><button type="button" class="czpin-c" data-cz="fila">🔎 Procurar dupla <small style="display:block;font-weight:700">se ninguém aparecer em 20 s, entra um bot</small></button>
  <button type="button" class="czpin-c" data-cz="amigo">👥 Jogar com um amigo</button><button type="button" class="czpin-c" data-cz="x">Fechar</button></div></div>`;
 document.body.appendChild(el);
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-cz]');if(e.target===el||(b&&b.dataset.cz==='x')){el.remove();return}
  if(!b)return;el.remove();
  if(b.dataset.cz==='solo'){try{OnlineV45.procurar('cruzada',{solo:true})}catch(err){console.error(err);try{toast('Online indisponível agora')}catch{}}}
  else if(b.dataset.cz==='fila'){try{OnlineV45.procurar('cruzada')}catch(err){console.error(err);try{toast('Online indisponível agora')}catch{}}}
  else if(b.dataset.cz==='amigo'){try{AmigosV68.abrir()}catch{try{toast('Amigos indisponível agora')}catch{}}}
 });
}
window.CruzadaOnline={abrir};
window.CruzadaPin={liberada,pin:ler,pedir:janela,sair(){gravar('')}};
})();
