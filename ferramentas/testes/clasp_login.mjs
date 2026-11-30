// Login do Google para o clasp em duas etapas (para ambientes sem navegador).
//   node clasp_login.mjs inicio            -> mostra o link para autorizar
//   node clasp_login.mjs fim '<url localhost>' -> grava ~/.clasprc.json
// Usa a identidade pública do clasp (lida da própria biblioteca); nada sensível fica neste arquivo.
import crypto from 'node:crypto';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import * as C from './node_modules/@google/clasp/build/src/auth/oauth_client.js';
const ID=C.DEFAULT_CLASP_OAUTH_CLIENT_ID,SECRET=C.DEFAULT_CLASP_OAUTH_CLIENT_SECRET;
const PEND=path.join(path.dirname(new URL(import.meta.url).pathname),'privado','oauth_pendente.json');
const SCOPES=['script.deployments','script.projects','script.webapp.deploy','drive.metadata.readonly','drive.file','service.management','logging.read','userinfo.email','userinfo.profile','cloud-platform'].map(s=>'https://www.googleapis.com/auth/'+s);
const b64u=b=>b.toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const [cmd,arg]=process.argv.slice(2);
if(cmd==='inicio'){const v=b64u(crypto.randomBytes(48)),st=b64u(crypto.randomBytes(18));fs.mkdirSync(path.dirname(PEND),{recursive:true});fs.writeFileSync(PEND,JSON.stringify({v,st}),{mode:0o600});
  const q=new URLSearchParams({redirect_uri:'http://localhost:8888',access_type:'offline',scope:SCOPES.join(' '),state:st,code_challenge:b64u(crypto.createHash('sha256').update(v).digest()),code_challenge_method:'S256',response_type:'code',client_id:ID,prompt:'consent'});
  console.log('https://accounts.google.com/o/oauth2/v2/auth?'+q.toString());}
else if(cmd==='fim'){const p=JSON.parse(fs.readFileSync(PEND,'utf8')),u=new URL(arg);if(u.searchParams.get('state')!==p.st)throw new Error('state diferente: gere um link novo');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:u.searchParams.get('code'),client_id:ID,client_secret:SECRET,redirect_uri:'http://localhost:8888',grant_type:'authorization_code',code_verifier:p.v})});
  const j=await r.json();if(!j.access_token)throw new Error('falhou: '+(j.error_description||j.error));
  fs.writeFileSync(path.join(os.homedir(),'.clasprc.json'),JSON.stringify({tokens:{default:{client_id:ID,client_secret:SECRET,type:'authorized_user',refresh_token:j.refresh_token,access_token:j.access_token,expiry_date:Date.now()+j.expires_in*1000}}}),{mode:0o600});fs.unlinkSync(PEND);
  const who=await (await fetch('https://www.googleapis.com/oauth2/v2/userinfo',{headers:{Authorization:'Bearer '+j.access_token}})).json();console.log('Login OK: '+(who.email||'?'));}
else if(cmd==='sair'){for(const f of [path.join(os.homedir(),'.clasprc.json'),PEND])try{fs.unlinkSync(f)}catch(e){}console.log('credenciais apagadas');}
else console.log('uso: inicio | fim <url> | sair');
