import P from './gr-backwall-sparks-v1-contract.mjs';
import {mountSignedSparkCore} from './gr-signed-sparks-only.mjs';

const PROFILE='active-signed-backwall-v1';
const SPARK='Gear contact hot metal particles';
const members=new WeakMap(), fxOwners=new WeakSet(), pending=new WeakSet();
const same=(a,b,eps=0)=>Array.isArray(a)&&a.length===b?.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<=eps);
const need=(x,msg)=>{if(!x)throw Error('GR backwall + signed sparks v1: '+msg);};
const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
const slots=['map','normalMap','roughnessMap','metalnessMap'];
const renderFlags=['side','shadowSide','depthTest','depthWrite','depthFunc','colorWrite','polygonOffset',
 'polygonOffsetFactor','polygonOffsetUnits','clipIntersection','clipShadows','clippingPlanes','stencilWrite',
 'stencilWriteMask','stencilFunc','stencilFuncMask','stencilRef','stencilFail','stencilZFail','stencilZPass',
 'transparent','opacity','alphaTest','alphaToCoverage','blending','blendSrc','blendDst','blendEquation','blendSrcAlpha',
 'blendDstAlpha','blendEquationAlpha','premultipliedAlpha','dithering','toneMapped','fog','alphaHash','aoMap','aoMapIntensity'];
const textureFlags=['wrapS','wrapT','magFilter','minFilter','anisotropy','colorSpace','channel','flipY',
 'format','type','internalFormat','premultiplyAlpha','generateMipmaps','unpackAlignment','matrixAutoUpdate','version'];
const author='V15 | Garage Right';
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
let upstreamPromise, texPromise;
const exactKeys=(a,b)=>Object.keys(a??{}).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
function guardScope(o){
 const {T,assembly,manifest,sceneSHA,variant,bankDigests,wallId,cameraOff}=o??{};
 need(T?.REVISION==='158'&&sceneSHA===P.scene&&variant==='compact'&&wallId==='garage-right'&&cameraOff===true,
 'unapproved viewer/scene/bank variant/wall/camera scope');
 need(exactKeys(bankDigests,P.banks),'signed bank pin mismatch');
 need(manifest?.walls?.[wallId]?.root==='n470'&&assembly?.stats?.wallId===wallId&&assembly.nodes instanceof Map,'wrong assembly');
 const root=assembly.nodes.get('n470');
 need(root?.name===author&&root.parent===assembly.anchor,'wrong exact normalized root');
 return {root,rows:new Map(manifest.walls[wallId].objects.map(r=>[r.id,r])),T,assembly,manifest};
}
function pose(scope,id){
 const r=P.roots[id], actual=scope.rows.get(id), o=scope.assembly.nodes.get(id);
 need(r&&actual&&JSON.stringify(actual.pose)===JSON.stringify(r.pose)&&actual.parent===r.parent&&
  actual.name===r.name&&actual.mesh===r.mesh&&o?.name===r.name&&o.parent===(r.parent?scope.assembly.nodes.get(r.parent):scope.assembly.anchor),
  'stable placement/ancestry changed: '+id);
 if(r.pose.matrix){
  need(!o.matrixAutoUpdate&&same(o.matrix.toArray(),r.pose.matrix,1e-11),'signed child matrix changed: '+id);
 }else{
  need(o.matrixAutoUpdate&&same(o.position.toArray(),r.pose.translation,1e-11)&&
   same(o.quaternion.toArray(),new scope.T.Quaternion().fromArray(r.pose.rotation).normalize().toArray(),1e-11)&&same(o.scale.toArray(),r.pose.scale,1e-11),'signed TRS/pivot changed: '+id);
 }
 return o;
}
function geometry(scope,row,checkStock){
 const {node:id,pi,asset}=row,a=scope.manifest.assets[asset],n=pose(scope,id);
 need(a?.bank==='fallback'&&a.sourceMeshIndex===row.mi&&a.primitives[pi]?.index===pi&&a.primitives[pi]?.material===row.was,
  'source asset/primitive/material slot changed: '+id);
 const resolve=scope.assembly.resolvePrimitive(asset,pi,row.was);
 const meshes=n.children.filter(x=>x.isMesh);
 const mesh=meshes[pi];
 need(mesh&&meshes.length===a.primitives.length&&mesh.parent===n&&mesh.visible&&!mesh.isInstancedMesh&&mesh.geometry===resolve.geometry&&
   same(mesh.matrix.toArray(),identity,1e-11),'exact draw identity/local transform changed: '+id);
 if(checkStock)need(mesh.material===resolve.material&&resolve.material.name===row.wasName,'exact stock pointer required: '+id);
 const g=mesh.geometry,f=g.attributes;
 need(g.index?.count===row.triangleCount*3&&f.position?.count===row.vertices&&f.normal?.count===row.vertices&&f.uv?.count===row.vertices&&
  [f.position,f.normal,f.uv,g.index].every(q=>q.array&&!q.isInterleavedBufferAttribute),'signed topology/chart dimensions changed: '+id);
 return {row,n,mesh,resolve,g,attrs:[f.position,f.normal,f.uv,g.index]};
}
async function checkRaw(x){
 const a=x.attrs.map((q,i)=>i===3?Uint32Array.from(q.array):q.array);
 const h=await Promise.all(a.map(sha));
 need(h.every((v,i)=>v===x.row.attrSHA256[['POSITION','NORMAL','TEXCOORD_0','index'][i]]),'raw ordered P/N/UV/index changed: '+x.row.node);
}
function freezeMeshes(scope,q){
 const base=scope.assembly.resolvePrimitive('m33',0,6).material;
 const one=q.get('n245'),two=q.get('n445');
 need(one.mesh.material===base&&two.mesh.material===two.resolve.material&&base.isMeshPhysicalMaterial&&base.name==='Metal plates old'&&
  base.ior===1.4500000476837158&&base.normalScale.x===0.5&&base.normalScale.y===-0.5&&base.specularColor.toArray().every(x=>x===2)&&
  base.onBeforeCompile===scope.T.Material.prototype.onBeforeCompile,
  'canonical slot-6 donor/shader changed');
 need(base.roughnessMap===base.metalnessMap&&slots.every(k=>base[k]===two.mesh.material[k]&&base[k]?.isTexture),
   'canonical donor/witness maps diverged');
 const records=slots.map(k=>{
  const tex=base[k];need(tex.channel===0&&tex.wrapS===scope.T.RepeatWrapping&&tex.wrapT===scope.T.RepeatWrapping&&
   tex.colorSpace===(k==='map'?scope.T.SRGBColorSpace:scope.T.NoColorSpace)&&!tex.flipY&&tex.repeat.x===1&&tex.repeat.y===1&&
   tex.offset.x===0&&tex.offset.y===0&&tex.rotation===0&&tex.center.x===0&&tex.center.y===0,'signed texture mapping/color role changed '+k);
  return {k,tex,source:tex.source,data:tex.source.data,values:textureFlags.map(f=>tex[f]),
   vector:[...tex.repeat.toArray(),...tex.offset.toArray(),tex.rotation,...tex.center.toArray()]};
 });
 const snapshots=new Map();
 for(const x of q.values()){
  const {mesh,g,attrs}=x;const changed=x.row.was===195;
  const liveSlots=Object.keys(g.attributes).sort();
  if(changed)need(renderFlags.every(k=>base[k]===x.resolve.material[k]),'protected original material draw flags differ: '+x.row.node);
  snapshots.set(x.row.node,{x,changed,versions:attrs.map(a=>a.version),arrays:attrs.map(a=>a.array),
   renderOrder:mesh.renderOrder,visible:mesh.visible,layers:mesh.layers.mask,drawStart:g.drawRange.start,
   drawCount:g.drawRange.count,slots:liveSlots.map(k=>[k,g.attributes[k],g.attributes[k].version]),groups:JSON.stringify(g.groups),
   stockFlags:renderFlags.map(f=>x.resolve.material[f])});
 }
 return {base,records,snapshots,flags:renderFlags.map(f=>base[f]),normal:base.normalScale.toArray(),
  specular:base.specularColor.toArray(),color:base.color.toArray(),
  pbr:[base.ior,base.specularIntensity,base.roughness,base.metalness,base.transmission,base.clearcoat,base.reflectivity],
  shader:base.onBeforeCompile,cacheKey:base.customProgramCacheKey};
}
function stillIntact(lease,expectOn){
 const {scope,w}=lease,{base,records,snapshots}=w;
 const donor=scope.assembly.resolvePrimitive('m33',0,6).material;
 need(donor===base&&base.onBeforeCompile===w.shader&&base.customProgramCacheKey===w.cacheKey&&
  same(base.normalScale.toArray(),w.normal)&&same(base.specularColor.toArray(),w.specular)&&same(base.color.toArray(),w.color)&&
  same([base.ior,base.specularIntensity,base.roughness,base.metalness,base.transmission,base.clearcoat,base.reflectivity],w.pbr)&&
  renderFlags.every((f,i)=>base[f]===w.flags[i]),'canonical donor or protected flags drifted');
 for(const r of records){
  const z=base[r.k];need(z===r.tex&&z.source===r.source&&z.source.data===r.data&&textureFlags.every((f,i)=>z[f]===r.values[i])&&
    same([...z.repeat.toArray(),...z.offset.toArray(),z.rotation,...z.center.toArray()],r.vector),'signed donor map lease drifted '+r.k);
 }
 for(const [id,s] of snapshots){
  const {x,changed}=s;
  const n=pose(scope,id),mesh=x.mesh,g=x.g;
  need(n===x.n&&mesh.parent===n&&mesh.visible===s.visible&&mesh.renderOrder===s.renderOrder&&mesh.layers.mask===s.layers&&
   mesh.geometry===g&&same(mesh.matrix.toArray(),identity,1e-11)&&
   mesh.material===(changed&&expectOn?base:x.resolve.material),'different exact receiver pointer or pose: '+id);
  need(g.index===x.attrs[3]&&g.drawRange.start===s.drawStart&&g.drawRange.count===s.drawCount&&JSON.stringify(g.groups)===s.groups&&
   Object.keys(g.attributes).length===s.slots.length&&s.slots.every(([k,a,v])=>g.attributes[k]===a&&a.version===v)&&
   x.attrs.every((a,i)=>a.version===s.versions[i]&&a.array===s.arrays[i])&&
   renderFlags.every((f,i)=>x.resolve.material[f]===s.stockFlags[i]),'ordered buffer/view or protected renderer state drifted: '+id);
 }
}
async function hashedTextureBytes(){
 texPromise??=Promise.all(P.textures.map(async t=>{
  const x=await fetch(new URL(t.path,import.meta.url),{signal:AbortSignal.timeout(30000)});
  need(x.ok&&/image\/webp/i.test(x.headers.get('content-type')||''),'signed compact map unavailable '+t.role);
  need(await sha(await x.arrayBuffer())===t.sha256,'signed compact map bytes changed '+t.role);
 })).catch(e=>{texPromise=null;throw e;});
 return texPromise;
}
async function exactUpstream(){
 // This file is self-contained. Execute the exact bytes compared here, not a second URL fetch.
 upstreamPromise??=(async()=>{
  const r=await fetch(new URL('./backwall/gr-backwall-v16.mjs',import.meta.url),{signal:AbortSignal.timeout(20000)});
  need(r.ok,'signed original backwall module unavailable');
  const b=await r.arrayBuffer();need(await sha(b)===P.backwallSHA,'signed original backwall module changed');
  const url=URL.createObjectURL(new Blob([b],{type:'text/javascript'}));
  try{return await import(url);}finally{URL.revokeObjectURL(url);}
 })().catch(e=>{upstreamPromise=null;throw e;});
 return upstreamPromise;
}
export async function applyLeasedGRBackwallV1(opts){
 const scope=guardScope(opts),a=scope.assembly;
 need(!members.has(a)&&!pending.has(a),'already leased/preparing this assembly');
 pending.add(a);let underlying=null;
 try{
  pose(scope,'n470');
  const q=new Map(P.rows.map(r=>[r.node,geometry(scope,r,true)]));
  const full=await Promise.all([exactUpstream(),hashedTextureBytes(),...Array.from(q.values(),checkRaw)]);
  const w=freezeMeshes(scope,q), l={scope,w,epoch:0,on:false,disposed:false};
  stillIntact(l,false);
  underlying=await full[0].applyGRBackwallV16({assembly:a,manifest:scope.manifest,
   sceneSHA:opts.sceneSHA,wallId:opts.wallId,mode:'3d'});
  need(underlying.applied&&underlying.owners.join()==='n246,n441,n446','official three-row transaction incomplete');
  l.on=true;stillIntact(l,true);members.set(a,l);
  return Object.freeze({applied:true,owners:Object.freeze([...underlying.owners]),
   set(next){
    need(!l.disposed&&members.get(a)===l&&typeof next==='boolean','retired/invalid owner');
    need(!fxOwners.has(a),'stop the sparks owner before changing the backwall lease');
    stillIntact(l,l.on);
    const result=underlying.set(next);l.on=next;l.epoch++;
    stillIntact(l,next);return result;
   },
   dispose(){
    if(l.disposed)return;
    need(!fxOwners.has(a),'stop the sparks owner before disposing the wall lease');
    l.disposed=true;l.on=false;l.epoch++;members.delete(a);underlying.dispose();
   }});
 }catch(e){underlying?.dispose();throw e;}
 finally{pending.delete(a);}
}
function exactCues(scope,l,restReference){
 const {root,T,assembly}=scope;
 pose(scope,'n470');pose(scope,'n15');pose(scope,'n21');
 root.updateWorldMatrix(true,false);
 const inv=root.matrixWorld.clone().invert();
 for(const c of P.cues){
  const n=pose(scope,c.id),r=assembly.resolvePrimitive(c.mesh,c.primitive);
  const matches=n.children.filter(m=>m.isMesh&&m.geometry===r.geometry);
  need(matches.length===1&&matches[0].parent===n&&matches[0].visible&&!matches[0].isInstancedMesh,'wrong signed spark drawable '+c.name);
  const expected=l.w.snapshots.has(c.id)?l.w.base:r.material;
  const draw=matches[0],base=restReference?.(assembly,c.id,c.face,draw)??null;
  need(draw.material===expected&&same((base??draw.matrix).toArray(),identity,1e-11),'foreign material or signed rest reference at '+c.name);
  n.updateWorldMatrix(true,false);
  const local=inv.clone().multiply(n.matrixWorld);
  const pos=r.geometry.getAttribute('position'),idx=r.geometry.getIndex();
  need(idx&&c.face*3+2<idx.count,'signed triangle missing '+c.name);
  for(let i=0;i<3;i++){
   const p=new T.Vector3().fromBufferAttribute(pos,idx.getX(c.face*3+i));
   const v=p.clone().applyMatrix4(local);
   if(base){
    // The hook already proves the real draw matrix equals the pinned rotor sample.
    // Bound its effect on the original signed tooth triangle before trusting the fixed seed.
    const actual=p.clone().applyMatrix4(draw.matrix).applyMatrix4(local);
    need(actual.distanceTo(v)<=.0012&&Math.abs(actual.z-v.z)<2e-7,'live signed contact left the approved toe sweep '+c.name);
   }
   need(v.distanceTo(new T.Vector3().fromArray(c.vertices[i]))<2e-6,'signed receiver triangle moved '+c.name);
  }
 }
}
export async function bindLeasedBackwallSparksV1(opts){
 const scope=guardScope(opts),a=scope.assembly,l=members.get(a);
 need(l?.on&&!l.disposed&&l.scope.root===scope.root,'no active signed three-row backwall lease');
 need(!fxOwners.has(a)&&!scope.root.children.some(o=>o.name===SPARK),'duplicate spark owner');
 const epoch=l.epoch, fresh=()=>{
  need(members.get(a)===l&&l.on&&l.epoch===epoch&&!l.disposed,'expired/replaced backwall lease');
  stillIntact(l,true);exactCues(scope,l,opts.signedSparkRestReference);
 };
 fresh();
 await Promise.all(Array.from(l.w.snapshots.values(),({x})=>checkRaw(x)));
 fresh();need(!fxOwners.has(a)&&!scope.root.children.some(o=>o.name===SPARK),'duplicate spark owner during validation');
 const engine=mountSignedSparkCore({T:scope.T,modelRoot:scope.root,sceneSHA:opts.sceneSHA});
 fxOwners.add(a);let disposed=false;
 return Object.freeze({profile:PROFILE,step(t){
  need(!disposed,'disposed sparks owner');
  fresh();
  return engine.step(t);
 },dispose(){
  if(disposed)return;disposed=true;fxOwners.delete(a);engine.dispose();
 }});
}
