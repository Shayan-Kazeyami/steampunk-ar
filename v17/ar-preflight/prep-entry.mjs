import {createStartupLoader,sevenWallIds} from './startup-loader.mjs';
import {manifestPin} from './release-pin.mjs';
const names={'garage-right':'Garage Right','garage-left':'Garage Left',narrow:'Narrow',house:'House','left-side':'Left Side','right-side':'Right Side',driveway:'Driveway'};
const H=/^[0-9a-f]{64}$/;
const id=x=>document.getElementById(x);
const stage=id('stage'),status=id('progress'),retry=id('retry'),error=id('load-error'),bar=id('progress-fill'),track=id('progress-track');
const labels=new Map(sevenWallIds.map(w=>{
 const node=document.createElement('tr');for(const msg of [names[w],'Pending','Not verified']){const t=document.createElement('td');t.textContent=msg;node.append(t);}
 id('wall-status').append(node);return [w,node.children[1]];
}));
const exact=(yes,message)=>{if(!yes)throw new Error(message);};
const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
const fmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
let controller=null,loader=null;
const report=window.v17ArSetup={phase:'pending',cameraAllowed:false,publishedClient:false,assetsVerified:0,installedApproved:0};
async function read(signal){
 exact(H.test(manifestPin),'Missing release pin.');
 const url=new URL('./v17-review-assets.json',location.href);
 const r=await fetch(url,{redirect:'error',credentials:'omit',cache:'no-store',signal});
 exact(r.ok&&r.status===200,'Asset manifest unavailable.');
 const raw=await r.arrayBuffer();
 exact(raw.byteLength<=2*1024*1024&&await hash(raw)===manifestPin,'Asset manifest identity changed.');
 const d=JSON.parse(new TextDecoder().decode(raw));
 exact(d.schema==='steampunk.v17.ar.graphics-preflight/1'&&d.launch==='held'&&d.installedApproved===0&&H.test(d.sceneSHA256)&&/^[0-9a-f]{40}$/.test(d.commit),'Wrong release scope.');
 exact(d.walls&&Object.keys(d.walls).length===7&&sevenWallIds.every(w=>Array.isArray(d.walls[w])&&d.walls[w].length>0),'All seven wall asset maps are required.');
 const ids=new Set(),urls=new Set();
 const root=new URL(d.resourceBase,url);
 const publicBase='https://shayan-kazeyami.github.io/steampunk-ar/v17/';
 exact(root.href===publicBase||(root.origin===location.origin&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)),'Unapproved asset base.');
 const ordered=d.resources.map(x=>{
  exact(H.test(x.sha256)&&!ids.has(x.sha256)&&Number.isSafeInteger(x.bytes)&&x.bytes>0&&typeof x.mime==='string'&&x.mime.length>=3,'Invalid or duplicate asset metadata.');
  ids.add(x.sha256);
  exact(typeof x.path==='string'&&!x.path.startsWith('/')&&!x.path.includes('\\')&&!x.path.split('/').some(y=>y==='..'||y==='.'),'Asset path escaped the release.');
  const u=new URL(x.path,root);
  exact(u.origin===root.origin&&u.pathname.startsWith(root.pathname)&&!u.username&&!u.password&&!u.hash&&!u.search&&!urls.has(u.href),'Asset URL escaped the release.');
  urls.add(u.href);return Object.freeze({sha:x.sha256,bytes:x.bytes,mime:x.mime,urls:Object.freeze([u.href])});
 });
 exact(ordered.length>=7&&ordered.length<=600&&ids.has(d.sceneSHA256),'Missing source scene or unbounded closure.');
 const wanted=new Set(Object.values(d.walls).flat());
 exact(wanted.size===ids.size&&[...wanted].every(x=>ids.has(x)),'Wall resources and exact closure do not match.');
 return {release:'v17-ar-preflight-'+d.commit.slice(0,12),sceneSHA256:d.sceneSHA256,ordered,walls:Object.fromEntries(sevenWallIds.map(w=>[w,{graphics:d.walls[w]}]))};
}
function readProgress(s){
 Object.assign(report,{assetsVerified:s.wallFilesReady,filesVerified:s.filesReady,filesTotal:s.totalFiles,bytesReady:s.bytesReady,bytesTotal:s.totalBytes});
 const pct=s.totalBytes?Math.min(100,Math.floor(100*s.bytesReady/s.totalBytes)):0;
 track.setAttribute('aria-valuenow',String(pct));bar.style.transform='scaleX('+(pct/100)+')';
 status.textContent=fmt.format(s.filesReady)+' / '+fmt.format(s.totalFiles)+' files verified · '+fmt.format(s.bytesReady/1e6)+' / '+fmt.format(s.totalBytes/1e6)+' MB';
}
async function start(){
 if(controller)return;
 const ac=new AbortController();controller=ac;retry.hidden=true;error.hidden=true;
 try {
  document.body.dataset.phase='loading';stage.textContent='Preparing wall files';report.phase='loading';
  const plan=await read(AbortSignal.any([ac.signal,AbortSignal.timeout(18000)]));
  loader??=createStartupLoader({plan,progress:readProgress,parallel:2});
  const vault=await loader.run(ac.signal);
  for(const [w,flags] of Object.entries(plan.walls)){
   const ok=flags.graphics.every(h=>vault.contains(h));labels.get(w).textContent=ok?'Verified':'Incomplete';
  }
  const s=loader.snapshot();exact(s.wallFilesReady===7,'Incomplete wall coverage.');
  document.body.dataset.phase='blocked';stage.textContent='All seven wall file sets verified';readProgress(s);
  report.phase='assets-ready-camera-held';
 }catch(e){
  if(ac.signal.aborted)return;
  document.body.dataset.phase='failed';stage.textContent='File check incomplete';error.hidden=false;
  error.textContent='Some files could not be verified. Retry to reuse files already checked.';
  report.phase='failed';report.reason=String(e.message??e);retry.hidden=false;
 }finally{if(controller===ac)controller=null;}
}
retry.addEventListener('click',start);
addEventListener('pagehide',()=>controller?.abort(),{once:true});
void start();
