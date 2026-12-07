const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000');await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));await page.locator('#welcomeEnter').click();await page.locator('#profileName').fill('Teste');await page.locator('#profileForm button[type=submit]').click();
 const r=await page.evaluate(()=>{
  const k=CHAMPIONS[0].kit.map(id=>skills[id]);
  const out={astral:k.map(s=>[s.name,s.cd,s.slot]),solar:k[5].desc,eclipse:CHAMPIONS[4].kit.map(id=>[skills[id].name,skills[id].release,skills[id].desc])};
  equipChampion(0,false);beginProgression('training');arenaQA.begin();
  Object.assign(reworkState(p),{stage:0,value:100});
  p.cd.fill(0);p.rwCast={id:p.kit[4],slot:4,holding:true,age:1,charge:.5,angle:0,release:.1,duration:6};p.cast=99;p.moving=true;step(.016);out.moving=p.moving;
  return out;});
 console.log(JSON.stringify(r.astral));
 assert.equal(r.astral[0][0],'Combo Relâmpago');assert.equal(r.astral[1][0],'Rajada Astral');assert.ok(r.astral[0][1]<r.astral[1][1]);console.log(r.solar,r.eclipse[5][2]);assert.equal(r.moving,false);
 assert.ok(r.eclipse[2][1]<=.2);assert.ok(r.eclipse[5][2].includes('raio 200')&&r.eclipse[5][2].includes('100 de dano'));
 await page.reload();await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));
 // Eclipse: abismo raio 200, 100/s
 const e=await page.evaluate(async()=>{
  equipChampion(4,false);beginProgression('training');arenaQA.begin();practiceOptions.free=true;state='fight';const foe=enemy(p);foe.hp=foe.max=99999;
  const pt={x:foe.x,y:foe.y};p.cd.fill(0);p.skillLock=p.cast=0;
  p.hp=Math.round(p.max*.1);const cr=cast(p,p.kit[5],0);
  for(let i=0;i<20;i++)step(.05);
  const d=objects.find(o=>o.v10Domain);const hp0=foe.hp;
  const dom=d?d.r:null;let n=0;while(n<20&&objects.some(o=>o.v10Domain&&o.life>0)){step(.05);n++}
  return {dom,hp0,lost:hp0-foe.hp,seen:!!d};});
 console.log(JSON.stringify(e));
 assert.equal(e.dom,200);assert.ok(e.lost>=90&&e.lost<=110,'dano/s do Abismo: '+e.lost);
 await page.reload();await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));
 // Ninja: clone cd pinned, swap
 const n=await page.evaluate(()=>{
  equipChampion(1,false);beginProgression('training');arenaQA.begin();practiceOptions.free=false;state='fight';p.cd.fill(0);p.skillLock=p.cast=0;
  cast(p,p.kit[1],0);for(let i=0;i<10;i++)step(.05);
  const cl=originalClone(p);const cd1=p.cd[p.kit[1]];for(let i=0;i<40;i++)step(.05);const cd2=p.cd[p.kit[1]];
  const x0=p.x;const btn=document.querySelector('.skill[data-index="1"]');btn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}));
  const moved=Math.hypot(p.x-x0,0);
  cl.life=0;const tr=[];for(let i=0;i<10;i++){step(.05);tr.push(+(p.cd[p.kit[1]]).toFixed(2))}const cd3=p.cd[p.kit[1]];
  return {has:!!cl,cd1,cd2,moved,cd3,cdMax:skills[p.kit[1]].cd};});
 console.log(JSON.stringify(n));
 assert.ok(n.has);assert.ok(n.cd2>=n.cdMax-.01);assert.ok(n.cd3>n.cdMax-1&&n.cd3<n.cdMax-.2,'cd após a morte do clone: '+n.cd3);

 // Olho Copiador: monstro da Cruzada
 await page.reload();await page.waitForFunction(()=>window.arenaQA&&!document.querySelector('#integrationLoading'));
 await page.evaluate(()=>{equipChampion(1,false);beginProgression('training');arenaQA.begin();practiceOptions.free=false;state='fight';p.cd.fill(0);const m=actor(p.x+120,p.y,[...p.kit],'#999');Object.assign(m,{team:b.team,hp:300,max:300,mob:{type:'g',kind:'x',cfg:{dmg:36,cd:1.5,reach:50},windup:.5,t:.1}});actors.push(m);reworkState(p).eye=6;reworkState(p).copy=null;});
 await page.waitForTimeout(300);
 const mc=await page.evaluate(()=>({copy:reworkState(p).copy?.id,ready:rwReady(p,p.kit[4])}));console.log(JSON.stringify(mc));
 assert.ok(String(mc.copy).startsWith('boss:mob'));
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
