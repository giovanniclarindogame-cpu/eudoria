// Kuroen: animação de transformação aos 70% e 35% (pose de liberar poder, clarão, imunidade, forma nova).
const { chromium } = require('playwright');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
(async()=>{
 const b0=await chromium.launch(),pg=await b0.newPage({viewport:{width:1280,height:720}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8000/index.html?allheroes=1&cacada=1&semsala=1&boss=kuroen');await pg.waitForTimeout(1000);
 await pg.getByText('ENTRAR',{exact:true}).click();await pg.fill('input','Teste');await pg.getByText('Continuar',{exact:true}).click();await pg.waitForTimeout(1300);
 await pg.evaluate(()=>beginArenaMode('guardian'));await pg.waitForTimeout(700);
 await pg.evaluate(()=>document.querySelector('[data-hunt-start]').click());await pg.waitForTimeout(4500);
 await pg.evaluate(()=>{p.hp=1e5;p.inv=99});
 ok(await pg.evaluate(()=>!KuroenArte.st.tf&&KuroenArte.st.form===1),'começa na forma 1, sem transformação');
 for(const [hp,f] of [[.65,2],[.3,3]]){
  await pg.evaluate(h=>{b.hp=b.max*h},hp);await pg.waitForTimeout(250);
  const a=await pg.evaluate(()=>({tf:!!KuroenArte.st.tf,inv:b.inv>0,act:!!huntQA.gstate.act}));
  ok(a.tf&&a.inv&&!a.act,`forma ${f}: transformação começa, chefe imune e sem atacar`);
  await pg.screenshot({path:(process.argv[2]||'/tmp')+'/kt'+f+'.png'});
  await pg.waitForTimeout(1500);
  const d=await pg.evaluate(()=>({tf:!!KuroenArte.st.tf,form:KuroenArte.st.form,vis:KuroenArte.st.vis}));
  ok(!d.tf&&d.form===f&&d.vis===f,`forma ${f}: termina e a forma nova fica`);
 }
 ok(errs.length===0,'sem erros de JavaScript '+errs.join('|'));
 await b0.close();
})();
