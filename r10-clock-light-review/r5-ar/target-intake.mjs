const order=['garage-right','garage-left','left-side','right-side','driveway','house','narrow'];
const fw=/^[a-f0-9]{64}$/;
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const fail=m=>{throw Error(m);};
const exact=(v,m)=>{if(!v)fail(m);};
async function verify(url,pin,bytes,signal) {
 exact(fw.test(pin),'Missing asset checksum');
 const u=new URL(url,location.href);
 exact(u.origin===location.origin&&!u.search&&!u.hash&&!u.username&&!u.password,'Private target origin changed');
 const r=await fetch(u,{redirect:'error',credentials:'same-origin',cache:'force-cache',signal});
 exact(r.ok,'Could not load a required target file');
 const a=await r.arrayBuffer();exact((bytes===undefined||a.byteLength===bytes)&&await digest(a)===pin,'Target file did not match its checksum');
 return a;
}
const decoder=new TextDecoder('utf-8',{fatal:true});
const graph=o=>typeof o==='object'&&o!==null?(Array.isArray(o)?o.map(graph):Object.fromEntries(Object.keys(o).sort().map(k=>[k,graph(o[k])]))):o;
export async function prepareDiagnosticTargets({pin,enginePins,assetRoot=new URL('./',import.meta.url),signal,onProgress=()=>{}}) {
 const spec=new URL('targets.json',assetRoot);
 const rows=JSON.parse(decoder.decode(await verify(spec,pin,undefined,signal)));
 exact(rows.length===7&&order.every(w=>rows.filter(x=>x.wallId===w).length===1),'Expected exactly one target for each wall');
 exact(new Set(rows.map(x=>x.data?.name)).size===7,'Duplicate target names');
 const engines=Object.entries(enginePins);
 let done=0,total=rows.length*2+engines.length;
 const verified=async (target,sha,count)=>{const b=await verify(target,sha,count,signal);onProgress({done:++done,total});return b;};
 const trustedPath=x=>{
  exact(typeof x==='string'&&/^targets\/[a-z0-9-]+\/[a-z0-9_.-]+$/u.test(x),'Unexpected target path');
  return new URL(x,assetRoot);
 };
 await Promise.all(engines.map(([k,h])=>{
  exact(['xr.js','xr-slam.js'].includes(k),'Unexpected runtime file');
  return verified(new URL('runtime/'+k,assetRoot),h,undefined);
 }));
 const approved=[];
 for(const wall of order){
  const x=rows.find(r=>r.wallId===wall),{descriptor,luminance}=x.provenance??{};
  const d=JSON.parse(decoder.decode(await verified(trustedPath(descriptor.path),descriptor.sha256,descriptor.bytes)));
  const original=structuredClone(x.data);delete original.imagePath;
  const native=structuredClone(d);delete native.imagePath;
  exact(JSON.stringify(graph(original))===JSON.stringify(graph(native)),'Compiled target does not match the registration row');
  const p=d.properties;
  exact(d.type==='PLANAR'&&p.left===0&&p.top===0&&p.width===p.originalWidth&&p.height===p.originalHeight,'Expected complete planar artwork');
  const url=trustedPath(luminance.path);
  exact(x.data.imagePath===luminance.path,'Target image routing changed');
  await verified(url,luminance.sha256,luminance.bytes);
  const data={...x.data,imagePath:url.href};
  approved.push({wallId:wall,data,modelRootId:x.modelRootId,provenance:x.provenance,frame:x.frame,registration:x.registration});
 }
 return Object.freeze(approved);
}

