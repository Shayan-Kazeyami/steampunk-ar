import {R10_PIN} from './r10-asset-pin.mjs';
import {attachExternalMotion,readExternalMotion} from './r10-external-motion.mjs';

export const WALLS=Object.freeze(['garage-right','garage-left','narrow','house','left-side','right-side','driveway']);
export const R10=Object.freeze({path:'Steampunk-V18-R10.glb',bytes:R10_PIN.bytes,sha:R10_PIN.sha256});
const EXPECTED_ROOT=R10_PIN.roots;
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
const posInt=x=>Number.isSafeInteger(x)&&x>=0;

export async function inspectPinnedGlb(blob,signal,base){
 fail(blob.size===R10.bytes,'Model file size did not match V5.');signal.throwIfAborted();
 const mini=new DataView(await blob.slice(0,20).arrayBuffer());
 fail(mini.getUint32(0,true)===0x46546c67&&mini.getUint32(4,true)===2&&mini.getUint32(8,true)===R10.bytes&&mini.getUint32(16,true)===0x4e4f534a,'Unexpected model container.');
 const jsonLength=mini.getUint32(12,true),at=20+jsonLength;
 fail(jsonLength<36e6&&at+8<blob.size,'Invalid model manifest length.');
 const json=JSON.parse(await blob.slice(20,at).text());
 const binHead=new DataView(await blob.slice(at,at+8).arrayBuffer()), start=at+8;
 const bytes=binHead.getUint32(0,true);
 fail(binHead.getUint32(4,true)===0x004e4942&&start+bytes===blob.size&&json.asset?.version==='2.0'&&json.buffers?.length===1&&!json.buffers[0].uri&&json.buffers[0].byteLength<=bytes,'Expected one self-contained R10 model.');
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
 const motion=await readExternalMotion(base,R10_PIN,signal);
 signal.throwIfAborted();
 const augmented=attachExternalMotion(json,motion,ownership,R10_PIN.clipCount);
 const animations=augmented.json.animations;
 for(const clip of animations){
  const w=ownership.get(clip.channels?.[0]?.target?.node);
  fail(byWall.has(w)&&clip.channels.every(c=>ownership.get(c.target?.node)===w),'Motion crosses wall registrations.');
  byWall.get(w).clips.push(clip);
 }
 function readBufferView(index){
  const v=augmented.json.bufferViews[index];fail(v,'Unknown model or motion buffer view.');
  const offset=v.byteOffset??0;
  if(v.buffer===1)return Promise.resolve(augmented.binary.slice(offset,offset+v.byteLength));
  return blob.slice(start+offset,start+offset+v.byteLength).arrayBuffer();
 }
 return {json:augmented.json,byWall,readBufferView,encodedBytes:blob.size};
}
