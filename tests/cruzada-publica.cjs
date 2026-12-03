// Cruzada pública: sem CRUZADA_PIN no servidor, ninguém precisa de senha.
const { spawn } = require('child_process');const path=require('path');const fs=require('fs');const os=require('os');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exitCode=1}else console.log('ok  -',m)};
const PORT=8811,B='http://localhost:'+PORT,sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const env={...process.env,PORT:String(PORT),TESTE:'1',AQUECIDAS:'1',DADOS:fs.mkdtempSync(path.join(os.tmpdir(),'czp-'))};delete env.CRUZADA_PIN;
 const sv=spawn('node',['servidor.cjs'],{cwd:path.join(__dirname,'..','servidor'),env,stdio:'ignore'});
 try{
  for(let i=0;i<80;i++){try{if((await fetch(B+'/saude')).ok)break}catch{}await sleep(250)}
  const r=await fetch(B+'/conta/cruzada_pin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin:''})});const j=await r.json();
  ok(r.status===200&&j.ok===true&&j.publica===true,'sem CRUZADA_PIN o servidor aceita qualquer um (publica=true)');
 }finally{sv.kill()}
})();
