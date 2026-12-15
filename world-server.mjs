import {createWorld} from './world-sim.mjs';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';

// statePath is a private server file containing reconnect secrets; never serve it as a static asset.
// Without statePath the prototype remains in-memory. This is not an account system.
export function createWorldAPI({statePath}={}){
 const world=createWorld(),rates=new Map();
 if(statePath)try{world.restore(JSON.parse(readFileSync(statePath,'utf8')));}catch(error){if(error.code!=='ENOENT')console.warn('월드 저장 파일을 읽지 못해 새 월드로 시작합니다:',error.message);}
 function save(){if(!statePath)return;try{writeFileSync(statePath+'.tmp',JSON.stringify(world.exportState()),{mode:0o600});renameSync(statePath+'.tmp',statePath);}catch(error){console.warn('월드 저장에 실패했습니다:',error.message);}}
 const saveTimer=setInterval(save,5000);saveTimer.unref();
 const timer=setInterval(()=>world.tick(),100);timer.unref();
 function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
 async function body(req){let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>8192){const e=new Error('요청이 너무 커요.');e.status=413;throw e;}parts.push(chunk);}try{return JSON.parse(Buffer.concat(parts).toString()||'{}');}catch{throw new Error('JSON 요청이 올바르지 않아요.');}}
 async function handle(req,res,url){if(!url.pathname.startsWith('/api/world/'))return false;
  try{
   if(req.headers.origin){let origin;try{origin=new URL(req.headers.origin);}catch{}if(!origin||origin.host!==req.headers.host||!['http:','https:'].includes(origin.protocol)){send(res,403,{error:'다른 사이트에서 요청할 수 없어요.'});return true;}}
   const t=Date.now(),ip=req.socket.remoteAddress||'local',key=ip+':'+(url.pathname.endsWith('/join')?'join':'world');let bucket=rates.get(key);if(!bucket||t-bucket.since>=10000){bucket={since:t,count:0};rates.set(key,bucket);}if(++bucket.count>(url.pathname.endsWith('/join')?30:600)){send(res,429,{error:'잠깐 뒤에 다시 시도해 주세요.'});return true;}if(rates.size>2000)for(const [k,v]of rates)if(t-v.since>60000)rates.delete(k);
   if(url.pathname==='/api/world/join'&&req.method==='POST'){const data=await body(req);if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('요청이 올바르지 않아요.');const result=world.join(data.token,data.name);save();send(res,200,result);return true;}
   const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'')?.[1];world.player(token);
   if(url.pathname==='/api/world/state'&&req.method==='GET'){send(res,200,world.snapshot(token));return true;}
   if(url.pathname==='/api/world/action'&&req.method==='POST'){const data=await body(req);const result=world.action(token,data);if(data.type!=='move')save();send(res,200,result);return true;}
   send(res,404,{error:'없는 경로예요.'});
  }catch(error){if(!res.destroyed&&!res.writableEnded)send(res,error.status||400,{error:error.message||'요청을 처리할 수 없어요.'});}
  return true;
 }
 return {handle,close(){clearInterval(timer);clearInterval(saveTimer);save();rates.clear();}};
}
