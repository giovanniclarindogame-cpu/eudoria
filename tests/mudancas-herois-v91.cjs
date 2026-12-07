const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000');await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));await page.locator('#welcomeEnter').click();await page.locator('#profileName').fill('Teste');await page.locator('#profileForm button[type=submit]').click();
 const fresh=async skin=>{await page.reload();await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));await page.evaluate(s=>{equipChampion(s,false);beginProgression('training');arenaQA.begin();practiceOptions.free=false;state='fight';p.cd.fill(0);b.hp=b.max=99999},skin)};
 // Caçador
 await fresh(5);
 const h=await page.evaluate(()=>{const out={};const foe=enemy(p);foe.hp=foe.max=99999;
  p.hp=p.max;const r1=foe.hp;cast(p,p.kit[5],0);for(let i=0;i<30;i++)step(.05);out.full=r1-foe.hp;out.root1=p.root;
  return out;});
 console.log('hunter full',JSON.stringify(h));
 assert.ok(h.full>=250&&h.full<=700,'dano da ult vida cheia '+h.full);
 await fresh(5);
 const h2=await page.evaluate(()=>{const foe=enemy(p);foe.hp=foe.max=99999;p.hp=Math.round(p.max*.05);const hp0=p.hp,r1=foe.hp;cast(p,p.kit[5],0);for(let i=0;i<30;i++)step(.05);return {low:r1-foe.hp,hpAfter:p.hp,hp0,root:p.root,lock:p.skillLock}});
 console.log('hunter low',JSON.stringify(h2));
 assert.ok(h2.low>h2.low*0+400&&h2.hpAfter===h2.hp0,'dano com pouca vida e sem perder hp');
 // Herdeiro
 await fresh(6);
 const e=await page.evaluate(()=>{const out={};const st=reworkState(p);st.value=60;
  out.d1=dodge(p);out.cd1=p.v3dashCD;for(let i=0;i<8;i++)step(.05);out.d2=dodge(p);out.cd2=p.v3dashCD;for(let i=0;i<8;i++)step(.05);out.d3=dodge(p);
  st.value=0;p.v3dashCD=0;p.v3dd=null;for(let i=0;i<10;i++)step(.05);out.n1=dodge(p);out.ncd=p.v3dashCD;for(let i=0;i<8;i++)step(.05);out.n2=dodge(p);
  return out});
 console.log('herdeiro dodge',JSON.stringify(e));
 assert.ok(e.d1&&e.cd1===0&&e.d2&&e.cd2>0&&!e.d3);assert.ok(e.n1&&e.ncd>0&&!e.n2);
 await fresh(6);
 const u=await page.evaluate(()=>{const out={};reworkState(p).value=100;p.hp=p.max;const foe=enemy(p);foe.hp=foe.max=99999;const r1=foe.hp;
  const hp0=p.hp;reworkState(p).value=75;cast(p,p.kit[0],0);for(let i=0;i<20;i++)step(.05);rwReleaseCharge(p,0);for(let i=0;i<20;i++)step(.05);out.esmHp=p.hp-hp0;p.rwCast=null;p.cast=p.skillLock=0;
  p.cd.fill(0);reworkState(p).value=100;p.hp=p.max;const u1=foe.hp;cast(p,p.kit[5],0);for(let i=0;i<40;i++)step(.05);out.ult=u1-foe.hp;out.hpUlt=p.hp/p.max;out.bones=reworkState(p).bones;
  const hpb=p.hp;p.cd.fill(0);p.skillLock=p.cast=0;cast(p,p.kit[1],0);for(let i=0;i<10;i++)step(.05);out.boneDmg=hpb-p.hp;return out});
 console.log('herdeiro ult',JSON.stringify(u));
 assert.ok(u.ult>=400&&u.ult<=520&&u.bones>0);
 // Cavaleiro: ar 1,3s
 await fresh(8);
 const c=await page.evaluate(()=>{const foe=enemy(p);foe.hp=foe.max=99999;foe.x=p.x+80;foe.y=p.y;reworkState(p).value=100;cast(p,p.kit[2],0);let mx=0;for(let i=0;i<30;i++){step(.05);mx=Math.max(mx,reworkState(foe).air||0)}return mx});
 console.log('cavaleiro air',c);assert.ok(c>1.0);
 // Alquimista: monstro destrói bloco
 await fresh(9);
 const al=await page.evaluate(()=>{const blk=rwCreateBlock(p,p.x+60,p.y,true,0);const m=actor(p.x+200,p.y,[...p.kit],'#999');Object.assign(m,{team:b.team,hp:900,max:900,mob:{type:'g',kind:'x',cfg:{dmg:36,cd:1.5,reach:50},windup:0,t:0,cd:9}});actors.push(m);
  let min=blk.hp;const hp0=blk.hp;for(let i=0;i<160;i++){m.x=blk.x+42;m.y=blk.y;m.root=m.cast=0;step(.05);if(blk.hp<=0)break}
  return {hp0,hp:blk.hp,life:blk.life}});
 console.log('alquimista',JSON.stringify(al));assert.ok(al.hp<al.hp0);
 assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
