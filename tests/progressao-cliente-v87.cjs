// Cliente + servidor: o aparelho não consegue subir nível/moedas; o que o servidor decide volta para o aparelho.
const { chromium } = require('playwright');const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const DADOS=fs.mkdtempSync(path.join(os.tmpdir(),'pc-'));const PORT=8798;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env:{...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'1',DADOS},stdio:'ignore'});
 for(let i=0;i<40;i++){try{await fetch('http://localhost:'+PORT+'/saude');break}catch{await sleep(250)}}
 const b=await chromium.launch();
 try{
  const p=await (await b.newContext({viewport:{width:915,height:412},hasTouch:true,isMobile:true})).newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('x'))});
  await p.goto('http://localhost:8000/index.html?semsala=1&servidor=ws://localhost:'+PORT);await p.waitForTimeout(900);
  await p.getByText('ENTRAR',{exact:true}).click();await p.fill('#profileName','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1800);
  ok(await p.evaluate(()=>typeof ProgSrv==='object'&&ProgSrv.ativo()&&!ProgSrv.temConta()&&awardMatchCoins(100)===0),'sem conta o ganho offline também está desligado');
  await p.evaluate(async()=>{account.coins=300;saveAccount();await ContaSrv.criar()});await p.waitForTimeout(300);
  ok(await p.evaluate(()=>ProgSrv.temConta()&&account.coins===300),'conta criada: o servidor adota as 300 moedas');
  ok(await p.evaluate(()=>ContaV42.firstWinReady()),'a conta nova mostra o bônus da primeira vitória disponível');
  ok(await p.evaluate(()=>ContaV42.gain(10,'treino').gain===0),'o Dojo não gera XP local na versão conectada');
  // com conta, ganhos locais ficam desligados
  const L=await p.evaluate(()=>{const c0=account.coins;const r=awardMatchCoins(100);return{r,c:account.coins-c0}});
  ok(L.r===0&&L.c===0,'awardMatchCoins não paga mais no aparelho');
  // trapaça local e sincroniza
  await p.evaluate(()=>{account.coins=99999;account.heroLv={3:{lv:10,xp:0}};account.conta={lv:90,xp:0,total:99999};saveAccount()});
  const s=await p.evaluate(()=>ContaSrv.sincronizar(true));await p.waitForTimeout(300);
  const A=await p.evaluate(()=>({coins:account.coins,lv:(account.heroLv[3]||{lv:1}).lv,conta:account.conta.lv,saved:JSON.parse(localStorage.getItem('eldoria-champions-v1'))}));
  ok(s==='salvo'&&A.coins<=300+800&&A.lv===1&&A.conta===1,'depois do sync o aparelho volta ao que o servidor aceitou (moedas '+A.coins+', nível '+A.lv+', conta '+A.conta+')');
  ok(A.saved.heroLv[3]===undefined||A.saved.heroLv[3].lv===1,'o que fica gravado no aparelho também foi corrigido');
  const codigo=await p.evaluate(()=>ContaSrv.codigo());
  const consultar=async(rota,corpo={})=>(await fetch('http://localhost:'+PORT+'/conta/'+rota,{
   method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({codigo,...corpo})
  })).json();
  async function aguardarEquipamentos(condicao){
   for(let i=0;i<80;i++){
    const r=await consultar('entrar');
    if(condicao(JSON.parse(r.chaves['eldoria-champions-v1']).itens?.eq||{}))return;
    await sleep(100);
   }
   throw new Error('Os acessórios esperados não chegaram ao servidor');
  }
  // Simula um aparelho que recebeu confirmação do servidor antigo, que descartava os itens grátis.
  await p.evaluate(()=>{
   const k='eldoria.conta',reg=JSON.parse(localStorage.getItem(k));
   account.itens={tem:{pilula:true},eq:{0:'escudo'},unico:true};
   saveAccount();
   const ch=JSON.parse(reg.enviado);ch[0]=localStorage.getItem('eldoria-champions-v1');
   localStorage.setItem(k,JSON.stringify({...reg,itensSync:false,enviado:JSON.stringify(ch)}));
  });
  await p.reload();
  await aguardarEquipamentos(eq=>eq[0]==='escudo');
  ok(await p.evaluate(()=>ItensV85.eqDe(0)==='escudo'),'a atualização recupera do aparelho o item descartado anteriormente');
  // Um segundo salvamento da conta chega enquanto este aparelho está editando.
  const remoto=await consultar('entrar');
  const k='eldoria-champions-v1',armario=JSON.parse(remoto.chaves[k]);
  armario.itens.eq[1]='chakra';
  const salvo=await consultar('salvar',{base:remoto.versao,pv:remoto.prog.v,chaves:{...remoto.chaves,[k]:JSON.stringify(armario)}});
  ok(salvo.ok,'um segundo aparelho equipa um item');
  await p.evaluate(()=>{ItensV85.equipar(0,null);ItensV85.equipar(2,'brasa')});
  await aguardarEquipamentos(eq=>!eq[0]&&eq[1]==='chakra'&&eq[2]==='brasa');
  await p.waitForFunction(()=>!!window.ItensV85&&ItensV85.eqDe(1)==='chakra'&&ItensV85.eqDe(2)==='brasa');
  const outro=await b.newPage({viewport:{width:915,height:412}});
  await outro.goto(p.url());
  await outro.evaluate(c=>{void ContaSrv.entrarComCodigo(c)},codigo);
  await outro.waitForFunction(()=>!!window.ItensV85&&ItensV85.eqDe(2)==='brasa');
  ok(await outro.evaluate(()=>ItensV85.eqDe(0)===null&&ItensV85.eqDe(1)==='chakra'&&ItensV85.eqDe(2)==='brasa'),'outra sessão recupera o item novo, a remoção e a escolha simultânea');
  await outro.close();
  // prêmio vindo do servidor
  const P=await p.evaluate(()=>{ProgSrv.premio({t:'premio',r:0,modo:'1v1',ganhou:true,f:1,moedas:100,heroi:{id:3,ups:1,ganho:120,lv:2,maxed:false},conta:{ups:0,ganho:50,lv:1,moedas:0},prog:{v:9,coins:1234,crystals:5,heroLv:{3:{lv:2,xp:20}},conta:{lv:1,xp:50,total:50},passiva:{}}});return{c:account.coins,lv:account.heroLv[3].lv,pv:JSON.parse(localStorage.getItem('eldoria.conta')).pv}});
  ok(P.c===1234&&P.lv===2&&P.pv===9,'o prêmio do servidor entra no aparelho e a versão fica guardada');
  ok(await p.evaluate(()=>{
   const hoje=Number(new Date(Date.now()-3*3600e3).toISOString().slice(0,10).replace(/-/g,''));
   ProgSrv.aplicar({primeiraVitoria:hoje});
   const consumida=!ContaV42.firstWinReady();
   ProgSrv.aplicar({primeiraVitoria:null});
   return consumida&&ContaV42.firstWinReady();
  }),'a interface usa o dia de Brasília e esconde o bônus já recebido');
  // Na versão normal, o resultado exibe o XP confirmado pelo servidor.
  const online=await p.evaluate(()=>{
   ArcadeAPI.startStage();state='fight';count=0;
   const heroi=p.skin,nome=CHAMPIONS[heroi].name;
   account.heroLv={[heroi]:{lv:9,xp:400}};
   endArenaMode(true,false);
   const antes=document.getElementById('resultText').textContent;
   const ficou=account.heroLv[heroi].lv===9&&account.heroLv[heroi].xp===400;
   ProgSrv.premio({ganhou:true,moedas:0,heroi:{id:heroi,ganho:160,ups:1,lv:10,maxed:true},prog:{v:10,heroLv:{[heroi]:{lv:10,xp:0}}}});
   const depois=document.getElementById('resultText').textContent;
   return {antes,ficou,depois,nome,lv:V3Levels.rec(heroi).lv};
  });
  ok(online.ficou&&!online.antes.includes('+0 XP'),'aguardar confirmação online não exibe XP zerado nem altera o campeão');
  ok(online.depois.includes(online.nome+' +160 XP · NÍVEL 10!')&&online.lv===10,'receber a confirmação registra e mostra a subida para nível 10');
  const trio=await p.evaluate(()=>{
   const herois=[7,8,9].map(id=>({id,ganho:40,ups:0,lv:1,maxed:false}));
   const heroLv=Object.fromEntries(herois.map(({id})=>[id,{lv:1,xp:40}]));
   document.getElementById('resultText').textContent='';
   ProgSrv.premio({modo:'trio',ganhou:true,moedas:0,heroi:herois[0],herois,prog:{v:11,heroLv}});
   const texto=document.getElementById('resultText').textContent;
   return herois.every(({id})=>texto.includes(CHAMPIONS[id].name+' +40 XP')&&V3Levels.rec(id).xp===40);
  });
  ok(trio,'resultado do Trio mostra os três nomes e atualiza o XP de cada campeão');
  ok(errs.length===0,'sem erro de JavaScript: '+errs.join(' | '));
 }finally{await b.close();sv.kill()}
})();
