const WALLS=Object.freeze(['garage-right','garage-left','narrow','house','left-side','right-side','driveway']);
const HEX=/^[a-f0-9]{64}$/;
const identity=x=>typeof x==='string'&&HEX.test(x);
const demand=(v,msg)=>{if(!v)throw new Error(msg);};
const unique=xs=>[...new Set(xs)];
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const textLength=x=>Number.isSafeInteger(x)&&x>0;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');

export const sevenWallIds=WALLS;
export const startupPlanPath='./client-startup.plan.json';
export function normalizePlan(p, requestURL, allowFixture=false){
 const base=new URL(requestURL),abs=v=>{
  demand(typeof v==='string'&&v.length>0,'Missing resource URL.');
  const a=new URL(v,base);
  demand(!a.hash&&!a.username&&!a.password&&p.sourceOrigins?.includes(a.origin)&&
   (a.protocol==='https:'||(allowFixture&&a.origin===location.origin&&['localhost','127.0.0.1','[::1]'].includes(a.hostname))),'Resource host is not approved.');
  return a.href;
 };
 demand(p?.schema==='steampunk.client-startup/1'&&p.proofMode===(allowFixture?'fixture':'authorized')&&p.launch==='admitted','Seven-wall release is not admitted.');
 demand(/^[-a-zA-Z0-9.]{7,96}$/.test(p.release??'')&&identity(p.sceneSHA256)&&identity(p.trackingContractSHA256),'Release identity is missing.');
 demand(Array.isArray(p.sourceOrigins)&&p.sourceOrigins.length>0&&p.sourceOrigins.every(x=>typeof x==='string'&&new URL(x).origin===x),'Source origins must be explicit.');
 demand(p.enableVerifiedMotionEffects===true&&p.fullPrintTargets===true&&p.orientationNeutral===true,'Scene, full-print or runtime authority is incomplete.');
 demand(p.walls&&Object.keys(p.walls).sort().join()===WALLS.slice().sort().join(),'All seven wall entries are required.');
 const byId=new Map(),owners=new Map();
 for(const x of p.resources??[]){
  demand(identity(x?.sha256)&&!byId.has(x.sha256)&&
    (x.bytes===null||textLength(x.bytes))&&typeof x.mime==='string'&&x.mime.length>2,'Invalid or duplicate resource metadata.');
  const urls=unique([x.url,...(x.mirrors??[])].map(abs));
  demand(urls.every(u=>!owners.has(u)),'A URL is assigned to different content identities.');
  urls.forEach(u=>owners.set(u,x.sha256));
  byId.set(x.sha256,Object.freeze({sha:x.sha256,bytes:x.bytes,mime:x.mime,urls:Object.freeze(urls)}));
 }
 demand(byId.size>0&&byId.size<=2500,'No bounded startup resources were declared.');
 const keep=(list,kind)=>{
  demand(Array.isArray(list)&&list.length>0&&list.every(k=>byId.has(k)),kind+' is not in the authenticated startup closure.');
  return Object.freeze(unique(list));
 };
 const common=keep(p.shared,'Shared runtime'),walls={};
 for(const id of WALLS){
  const w=p.walls[id];
  demand(w.targetAuthority==='approved-full-print'&&w.runtimeAuthority==='verified-defaults'&&
    w.scanEnabled===true,'A wall is not fully admitted.');
  walls[id]=Object.freeze({graphics:keep(w.graphics,'Graphics'),targets:keep(w.targets,'Target'),
    motionEffects:keep(w.motionEffects,'Verified motion/effects')});
 }
 const adapterSHA=p.adapter?.sha256;
 demand(byId.has(adapterSHA)&&byId.get(adapterSHA).urls.includes(abs(p.adapter.url))&&new URL(abs(p.adapter.url)).origin===location.origin,'Invalid scanner module authority.');
 demand(common.includes(adapterSHA)&&common.includes(p.sceneSHA256)&&common.includes(p.trackingContractSHA256),'Scene, tracker and adapter pins must all be in shared startup.');
 const selected=new Set([...common,...Object.values(walls).flatMap(x=>Object.values(x).flat())]);
 demand(selected.size===byId.size,'Release has unused resource rows outside the startup closure.');
 return Object.freeze({release:p.release,sceneSHA256:p.sceneSHA256,trackingContractSHA256:p.trackingContractSHA256,
   fixtures:allowFixture,walls:Object.freeze(walls),shared:common,adapterURL:abs(p.adapter.url),adapterSHA,
   ordered:Object.freeze([...selected].map(x=>byId.get(x)))});
}

const cacheKey=sha=>new URL('./.ar-client-verified/'+sha,location.href).href;
const responseFor=(b,row)=>new Response(b,{headers:{'Content-Type':row.mime,'Content-Length':String(b.byteLength),'X-Steampunk-Verified-SHA':row.sha}});
const transient=new Map();
class Vault{
 constructor(namespace){
  this.name=namespace;this.cache=null;this.maxFallback=32*1024*1024;this.fallbackBytes=0;
  this.prefix=namespace+':';
 }
 async open(){
  try{this.cache=await globalThis.caches?.open(this.name)??null;}catch{}
  return this;
 }
 async get(row,verify=false){
  const r=this.cache?await this.cache.match(cacheKey(row.sha)):transient.get(this.prefix+row.sha);
  if(!r)return null;
  const body=await r.clone().arrayBuffer();
  if(r.headers.get('X-Steampunk-Verified-SHA')===row.sha&&
    (row.bytes===null||row.bytes===body.byteLength)&&(!verify||await hash(body)===row.sha))return body;
  if(this.cache)await this.cache.delete(cacheKey(row.sha));
  else{this.fallbackBytes=Math.max(0,this.fallbackBytes-body.byteLength);transient.delete(this.prefix+row.sha);}
  return null;
 }
 async put(row,body){
  const r=responseFor(body,row);if(this.cache){await this.cache.put(cacheKey(row.sha),r);return;}
  demand(this.fallbackBytes+body.byteLength<=this.maxFallback,'This browser could not reserve enough offline startup storage.');
  this.fallbackBytes+=body.byteLength;transient.set(this.prefix+row.sha,r);
 }
}
async function fetchBody(row,signal,measure){
 const out=await fetch(row.urls[0],{signal,credentials:'omit',redirect:'error',cache:'no-store'});
 demand(out.ok&&out.status===200&&out.type!=='opaque','A required resource did not download.');
 // Never make encoded HTTP Content-Length a decoded Fetch-body size assumption.
 const expected=row.bytes;
 if(!out.body){
  const b=await out.arrayBuffer();measure(b.byteLength,expected);return b;
 }
 const rd=out.body.getReader(),chunks=[];let got=0;
 try{
  for(;;){
   const x=await rd.read();if(x.done)break;
   got+=x.value.byteLength;demand(got<150*1024*1024&&(row.bytes===null||got<=row.bytes),'A resource exceeds its approved size.');
   chunks.push(x.value);measure(got,expected);
  }
 }catch(e){await rd.cancel().catch(()=>{});throw e;}
 finally{rd.releaseLock();}
 const b=new Uint8Array(got);let ptr=0;for(const x of chunks){b.set(x,ptr);ptr+=x.byteLength;}return b.buffer;
}

export function createStartupLoader({plan,progress,attemptTimeoutMs=45000,parallel=2}){
 demand(plan?.ordered?.length&&typeof progress==='function'&&Number.isInteger(parallel)&&parallel>0&&parallel<=3,'Loader options invalid.');
 const vault=new Vault('steampunk-startup/v1/'+plan.release+'/'+plan.sceneSHA256);
 const rows=new Map(plan.ordered.map(x=>[x.sha,{row:x,n:0,complete:false,cache:false,expected:x.bytes}]));
 const resolved=p=>plan.ordered.find(x=>x.sha===p||x.urls.includes(new URL(p,location.href).href));
 let active=false;
 function snapshot(){
  const rs=[...rows.values()];
  const total=rs.every(x=>x.expected!==null)?sum(rs.map(x=>x.expected)):null;
  const counted=rs.filter(x=>x.complete);
  return Object.freeze({bytesReady:sum(counted.map(x=>x.n)),loadedBytes:sum(rs.map(x=>x.n)),cachedBytes:sum(counted.filter(x=>x.cache).map(x=>x.n)),
   filesReady:counted.length,totalFiles:rs.length,totalBytes:total,
   wallFilesReady:WALLS.filter(id=>Object.values(plan.walls[id]).flat().every(sha=>rows.get(sha).complete)).length});
 }
 function notify(){progress(snapshot());}
 async function one(info,signal){
  signal.throwIfAborted();const row=info.row;
  info.complete=false;info.n=0;info.cache=false;
  const cache=await vault.get(row,true);
  signal.throwIfAborted();
  if(cache){info.n=cache.byteLength;info.expected=cache.byteLength;info.complete=true;info.cache=true;notify();return;}
  const timer=new AbortController();
  const tick=setTimeout(()=>timer.abort(new Error('A required download timed out.')),attemptTimeoutMs);
  const scoped=AbortSignal.any([signal,timer.signal]);
  try{
   const b=await fetchBody(row,scoped,(loaded,expected)=>{info.n=loaded;info.expected=expected;notify();});
   demand((row.bytes===null||b.byteLength===row.bytes)&&b.byteLength>0&&await hash(b)===row.sha,'A required resource failed its byte check.');
   scoped.throwIfAborted();await vault.put(row,b);scoped.throwIfAborted();
   info.n=b.byteLength;info.expected=b.byteLength;info.complete=true;notify();
  }finally{clearTimeout(tick);}
 }
 const resources=Object.freeze({
  async get(asset){
   const row=resolved(asset);
   demand(row&&rows.get(row.sha).complete,'The scanner requested an asset outside the preloaded closure.');
   const ready=await vault.get(row);demand(ready,'A verified asset was removed from local storage.');
   return responseFor(ready,row);
  },
  contains(asset){const row=resolved(asset);return !!row&&rows.get(row.sha).complete;},
  primaryURL(asset){const row=resolved(asset);demand(row,'No authenticated primary URL.');return row.urls[0];}
 });
 return Object.freeze({resources,snapshot,async run(signal){
  demand(!active,'Preparation is already running.');active=true;
  try{
   await vault.open();
   const pend=[...rows.values()].filter(a=>!a.complete),errs=[];let i=0;
   for(const x of pend){x.n=0;x.expected=x.row.bytes;}
   notify();
   await Promise.all(Array.from({length:Math.min(parallel,pend.length)},async()=>{
    while(!signal.aborted&&i<pend.length){const x=pend[i++];try{await one(x,signal);}catch(e){x.n=0;x.expected=x.row.bytes;errs.push(e);notify();}}
   }));
   signal.throwIfAborted();
   demand(errs.length===0&&snapshot().filesReady===rows.size,errs[0]?.message??'Not all startup files verified.');
   return resources;
  }finally{active=false;}
 }});
}

