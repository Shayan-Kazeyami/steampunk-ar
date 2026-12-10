// Local-only AR renderer for a byte-pinned self-contained R5 asset.
// Inactive walls stay encoded. GLTFLoader is admitted exactly one root per parse.
const WALLS=Object.freeze(['garage-right','garage-left','narrow','house','left-side','right-side','driveway']);
const EXPECTED_ROOT=Object.freeze({'garage-right':'n470','garage-left':'n3960',narrow:'n4190',house:'n5118','left-side':'n11194','right-side':'n16905',driveway:'n18656'});
export const R5=Object.freeze({path:'Steampunk-V18-R5-Embedded-Materials.glb',bytes:167104264,sha:'0f96d9f0986cfd4c6c5bc6113f18423a5bf362747015dcad08310de9de34b52c'});
const fail=(ok,msg)=>{if(!ok)throw new Error(msg);};
const local=['localhost','127.0.0.1','[::1]'];
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const vec=(a,n)=>a&&typeof a.length==='number'&&a.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
const triplet=v=>vec(v,3)??(v&&vec([v.x,v.y,v.z],3));
const quat=v=>vec(v,4)??(v&&vec([v.x,v.y,v.z,v.w],4));
const posInt=x=>Number.isSafeInteger(x)&&x>=0;
export async function inspectPinnedGlb(blob,signal){
 fail(blob.size===R5.bytes,'Model file size did not match R5.');signal.throwIfAborted();
 const mini=new DataView(await blob.slice(0,20).arrayBuffer());
 fail(mini.getUint32(0,true)===0x46546c67&&mini.getUint32(4,true)===2&&mini.getUint32(8,true)===R5.bytes&&mini.getUint32(16,true)===0x4e4f534a,'Unexpected model container.');
 const jsonLength=mini.getUint32(12,true),at=20+jsonLength;
 fail(jsonLength<36e6&&at+8<blob.size,'Invalid model manifest length.');
 const json=JSON.parse(await blob.slice(20,at).text());
 const binHead=new DataView(await blob.slice(at,at+8).arrayBuffer()), start=at+8;
 const bytes=binHead.getUint32(0,true);
 fail(binHead.getUint32(4,true)===0x004e4942&&start+bytes===blob.size&&json.asset?.version==='2.0'&&json.buffers?.length===1&&!json.buffers[0].uri&&json.buffers[0].byteLength<=bytes,'Expected one self-contained R5 model.');
 fail(json.bufferViews.every(x=>x.buffer===0&&posInt(x.byteOffset??0)&&posInt(x.byteLength)&&(x.byteOffset??0)+x.byteLength<=bytes)&&
   json.images.every(x=>!x.uri&&posInt(x.bufferView)&&x.bufferView<json.bufferViews.length),'Model contains a nonportable reference.');
 const roots=json.scenes?.[json.scene??0]?.nodes;fail(roots?.length===7,'Expected seven wall roots.');
 const byWall=new Map(), ownership=new Map();
 for(const id of roots){
  const root=json.nodes[id], w=root?.extras?.wall;
  fail(WALLS.includes(w)&&root.extras.sourceId===EXPECTED_ROOT[w]&&!byWall.has(w),'Unrecognized R5 wall identity.');
  const pending=[id];
  while(pending.length){
   const i=pending.pop(), n=json.nodes[i];fail(n&&!ownership.has(i),'Duplicate, cyclic or missing wall placement.');
   ownership.set(i,w);pending.push(...n.children??[]);
  }
  byWall.set(w,{id,clips:[]});
 }
 fail(json.animations?.length===17,'Expected 17 signed R5 motion tracks.');
 for(const clip of json.animations){
  const w=ownership.get(clip.channels?.[0]?.target?.node);
  fail(byWall.has(w)&&clip.channels.every(c=>ownership.get(c.target?.node)===w),'Motion crosses wall registrations.');
  byWall.get(w).clips.push(clip);
 }
 return {blob,json,start,byWall};
}
