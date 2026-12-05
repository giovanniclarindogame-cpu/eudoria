// Kuroen na Caçada: senha 3108 libera, abre o lobby do Kuroen, luta com formas por vida, e volta ao Zorvath pelo seletor.
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8000/index.html?semcarga=1&allheroes=1&boss=zorvath&inicio=0&cacada=1&semsala=1');await p.waitForTimeout(1200);
 await p.getByText('ENTRAR',{exact:true}).click();await p.fill('input','Teste');await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(1200);
 await p.click('[data-hunt-home]');await p.waitForTimeout(300);
 await p.click('[data-cacs=kuroen]');await p.waitForTimeout(300);
 ok(await p.locator('#czPin').count()===1,'Kuroen sem senha: abre a janela de senha');
 ok(await p.locator('#czSeletor').count()===1&&!(await p.evaluate(()=>window.__huntBossOverride)),'sem senha o chefe não troca');
 await p.evaluate(()=>{try{localStorage.setItem('eldoria.cruzada2.pin','3108')}catch{}});
 await p.evaluate(()=>document.getElementById('czPin')?.remove());
 await p.click('[data-cacs=kuroen]');await p.waitForTimeout(700);
 const t=await p.evaluate(()=>({o:window.__huntBossOverride,h:document.querySelector('.hunt-title h1')?.textContent,boss:HuntAPI.bossOfDay().id}));
 ok(t.o==='kuroen'&&t.boss==='kuroen'&&/Kuroen/.test(t.h||''),'com senha: abre o lobby do Kuroen ('+t.h+')');
 const ico=await p.evaluate(()=>[...document.querySelectorAll('.hunt-skill img')].map(i=>i.getAttribute('src')));
 ok(ico.length===9&&ico.every(s=>/kuroen\/icones\//.test(s)),'9 ícones pintados do Kuroen (6 poderes + 3 básicos)');
 await p.click('[data-hunt-trocar]');await p.waitForTimeout(300);
 ok(await p.locator('#czSeletor').count()===1&&!(await p.evaluate(()=>window.__huntBossOverride)),'"Trocar chefe" dentro do lobby reabre o seletor');
 await p.click('[data-cacs=kuroen]');await p.waitForTimeout(700);
 ok(await p.evaluate(()=>window.__huntBossOverride)==='kuroen','escolher o Kuroen no seletor volta ao lobby dele');
 await p.evaluate(()=>document.querySelector('[data-hunt-start]').click());await p.waitForTimeout(4200);
 const a=await p.evaluate(()=>({g:!!huntQA.gstate,arena:window.ArenaKuroen?.ativo()&&window.ArenaKuroen?.pronto()}));
 ok(a.g&&a.arena,'luta começa com a arena da forja pronta');
 for(const [hp,f] of [[1,1],[.6,2],[.25,3]]){
  await p.evaluate(h=>{p.inv=99;p.hp=1e5;b.hp=b.max*h},hp);await p.waitForTimeout(1800);
  ok(await p.evaluate(()=>KuroenArte.st.form)===f,`vida ${hp*100}% = forma ${f}`);
  const px=await p.evaluate(()=>{const fr=KuroenArte.frame(KuroenArte.st.form,'idle',0,0);return !!fr&&fr.c.width});
  ok(px>0,`forma ${f}: quadro pintado carregado`);
 }
 ok(await p.evaluate(()=>/kuroen\/busto/.test(document.querySelector('.fighterhud.enemy .arena-portrait')?.getAttribute('src')||'')),'retrato do chefe na barra de vida é o pintado');
 ok(errs.length===0,'sem erros de JavaScript '+errs.join('|'));
 await b.close();
})();
