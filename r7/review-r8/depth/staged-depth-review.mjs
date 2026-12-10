import {createDepthReview as createUpperReview} from './upper-n431-review.mjs';
const pin='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const meta='e63ba1525fded910ba02baa6a6a3ff9766b6b440d74dffeef7aa211fb9ed992d';
const id='r6b-exact-staged-depth';
const scope=Object.freeze({'garage-right':[68,2],'garage-left':[4,1],'left-side':[4,1],'right-side':[32,0],driveway:[21,0]});
const need=(t,s)=>{if(!t)throw Error('Depth review: '+s);};
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-9);
const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function load(signal){
 const url=new URL('./r6b-staged-depth.json',import.meta.url);need(url.origin===location.origin,'metadata must be same-origin');
 const r=await fetch(url,{signal,redirect:'error'});need(r.ok,'staged positions unavailable');
 const b=await r.arrayBuffer();need(await digest(b)===meta,'staged position metadata changed');
 return JSON.parse(new TextDecoder().decode(b));
}
export function createDepthReview(args){
 const {T,gltf,wall,sha,render}=args;
 const upper=createUpperReview(args);
 const count=sha===pin?scope[wall]:null;
 if(!count)return upper;
 const root=gltf.scene.children[0], j=gltf.parser.json;
 let active=null,loaded=null,job=null,dead=false;
 const items=[...upper.items,{id,label:'R8 staged depth positions',note:count[0]+' exact owner offsets'+(count[1]?' and '+count[1]+' motion-safe depth carriers':'')+'. Restores the signed baseline when switched off. R8 keeps the 26 signed Narrow rivet positions.'}];
 function rollback(){
  if(!active)return;
  for(const r of active.offsets){r.o.position.fromArray(r.before);r.o.updateMatrix();}
  for(const c of active.carriers){
   for(const {o}of c.children)c.parent.add(o);
   c.group.removeFromParent();
   for(const {o,index}of c.children){
    const row=c.parent.children;row.splice(row.indexOf(o),1);row.splice(Math.min(row.length,index),0,o);
   }
  }
  active=null;root.updateMatrixWorld(true);
 }
 function install(rows){
  need(rows.offsets.length===count[0]&&rows.carriers.length===count[1],'wrong wall scope');
  const lookup=new Map;
  root.traverse(o=>{const k=o.userData.sourceId;if(k){const v=lookup.get(k)||[];v.push(o);lookup.set(k,v);}});
  function find(r){
   const a=lookup.get(r.sourceId);
   need(a?.length===1&&j.nodes[r.node]?.extras?.sourceId===r.sourceId,'wrong scoped owner '+r.sourceId);
   return a[0];
  }
  const offsets=rows.offsets.map(r=>{
   const o=find(r);
   need(o.matrixAutoUpdate&&eq(o.position.toArray(),r.beforeTranslation),'original owner position changed '+r.sourceId);
   return {o,before:r.beforeTranslation,after:r.afterTranslation};
  });
  const carriers=rows.carriers.map(r=>{
   const parent=find(r.parent),children=r.children.map(c=>{
    const o=find(c);need(o.parent===parent,'original animation parent changed '+c.sourceId);
    return {o,index:parent.children.indexOf(o)};
   }).sort((a,b)=>a.index-b.index);
   const group=new T.Group();group.name='R6-B review | static depth carrier';group.position.fromArray(r.translation);
   return {parent,children,group};
  });
  active={offsets,carriers};
  try{
   for(const r of offsets){r.o.position.fromArray(r.after);r.o.updateMatrix();}
   for(const c of carriers){c.parent.add(c.group);for(const {o}of c.children)c.group.add(o);}
   root.updateMatrixWorld(true);
  }catch(e){rollback();throw e;}
 }
 async function set(which,on){
  if(which!==id)return upper.set(which,on);
  if(dead)return false;
  if(!on){job?.abort();job=null;rollback();render?.();return false;}
  if(active)return true;if(job)return false;
  const abort=new AbortController();job=abort;
  try{
   loaded??=await load(abort.signal);
   if(dead||job!==abort||abort.signal.aborted)return false;
   need(loaded.assetSHA===pin,'wrong staged model');
   install(loaded.byWall[wall]);render?.();return true;
  }catch(e){if(e.name==='AbortError')return false;throw e;}
  finally{if(job===abort)job=null;}
 }
 return {items,set,dispose(){if(dead)return;dead=true;job?.abort();job=null;rollback();upper.dispose();}};
}
