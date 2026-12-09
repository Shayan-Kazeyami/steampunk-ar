/** Camera-off exact 21 signed authored finishes. Original selection and material/geometry audit clauses retained. */
const payloadPins=Object.freeze({"five-pipe-seam-plan.json":"ec45c6facb52cce8dcc7418a503a3a7105e0ff02f763c532890e4914e0482957","clips-petals-seam-plan.json":"26d3d9750b5fd325aab458bb9d675f203564cf1a4d92ea5d5ce17baaf555a855","small-petals-seam-plan.json":"a82e1caecf2961facea8612cfb29247a98b73464b8f00d7d64001ce0cd0f48a0","collar-seam-plan.json":"3e74462fa1e26492411f6c31407748869052d5ed9b6ba6c31daaa58f11e0e7b7","n412-authored-UV-seams.bin.gz":"103904f211a338c82807b47d094a3c24d16158378b7d14eaceea59121f44cdc0","n413-authored-UV-seams.bin.gz":"1b3fe186c62bc2aca11bde11195068ebaa0f1d65bd0e794af26d2e87e1603688","n418-authored-UV-seams.bin.gz":"418a6e0ee55a2ff01804fafd3815e95d737316690db432a37284467c8bd43d9e","n419-authored-UV-seams.bin.gz":"46df9506b22c93fe5631b8df84ba75ca3a1ebaab2e09745f00b27cee7e7d499e","n431-authored-UV-seams.bin.gz":"f6458ea2a2078c569eceacb38d0eb00591dd19bb7929a9db543e6a73d4612da4","d0702d6cf9f53bad-authored-UV-seams.bin.gz":"d0702d6cf9f53badd1c9e4962fe873db792f40954576d334e6169097d0dda4ba","f33a8e7a484d73ea-authored-UV-seams.bin.gz":"f33a8e7a484d73ead52dfe122d363b3c40205a4cb9397c4c2c7fd2937f2db036","e71e6b4eaef5dc3d-authored-UV-seams.bin.gz":"e71e6b4eaef5dc3d44f0ee73ce03941a2a64a01e1bd9d7a4ba7a4911c6617bd4","122c9d1cfdcb8303-authored-UV-seams.bin.gz":"122c9d1cfdcb830305b12957e2e7546524a382c307e307eb70d6afab5967f1f4","9459f0566782f9c3-collar-authored-UV-seams.bin.gz":"9459f0566782f9c3284e2e2bb332ef9aa995e24de5e4026ead7276471a959265"});
export function createMarkedBronzePackage(assetBase,signal){
 if(!(assetBase instanceof URL)||!assetBase.pathname.endsWith('/gr-marked/'))throw Error('Marked payload scope');
 const hot=new Map();
 function readBytes(n){
  if(!Object.hasOwn(payloadPins,n))throw Error('Unapproved marked payload '+n);
  if(!hot.has(n)){
   const p=fetch(new URL(n,assetBase),{cache:'no-store',signal,redirect:'error'}).then(async r=>{
    if(!r.ok)throw Error('Missing signed marked payload '+n);
    const b=await r.arrayBuffer();
    const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
    if(h!==payloadPins[n])throw Error('Signed marked payload hash changed '+n);
    return b;
   });
   hot.set(n,p);
  }
  return hot.get(n);
 }
 const readPlan=async n=>JSON.parse(new TextDecoder().decode(await readBytes(n)));
const loadSeamPipes=(()=>{
/* Exact V16 Garage Right pipe seam remap; no export or editor write. */
const expect=(b,message)=>{if(!b)throw Error(message)};
const h=async u=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),x=>x.toString(16).padStart(2,'0')).join('');
const normalizeName=n=>String(n??'').replace(/[|:\s_]+/g,'').toLowerCase();
const arr=a=>a?.isBufferAttribute?a.array:null;
const J=readPlan;
const rawFetch=readBytes;
const ids=['n412','n413','n418','n419','n431'];
const exactScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
async function loadSeamPipes({T,assembly,manifest,manifestPin,redraw=()=>{},referenceLoader}){
 const contract=await J('five-pipe-seam-plan.json');
 expect(contract.scenePin===exactScene&&manifestPin===exactScene&&assembly.anchor.name==='garage-right | tracking anchor','Wrong exact V16 Garage Right scope');
 expect(Object.keys(contract.entries).length===ids.length&&ids.every(n=>contract.entries[n]),'Unexpected pipe scope');
 const rows=new Map(manifest.walls['garage-right'].objects.map(r=>[r.id,r]));
 const locate=id=>{const m=assembly.nodes.get(id)?.children.filter(o=>o.isMesh)??[];expect(m.length===1, 'Wrong pipe drawable fanout '+id);return m[0];};
 const existing=locate('n425').material;
 expect(normalizeName(existing.name)===normalizeName('STEAMPUNK | Shared Bronze B')&&
 [existing.map,existing.roughnessMap,existing.metalnessMap,existing.normalMap].every(t=>t?.channel===2),'Load the five-pipe patch against the original pinned Bronze B donor before changing the earlier overlay');
 let current='stock';const held=[],objects=[],selected=new Set();
 for(const id of ids){
  let deriv=null;
  try{
   const c=contract.entries[id], nd=rows.get(id), asset=manifest.assets[nd?.mesh];
   expect(nd?.name===c.name&&nd?.mesh===c.asset&&nd?.parent===c.parent&&JSON.stringify(nd.pose)===JSON.stringify(c.localPose)&&
    asset.bank===c.bank&&asset.sourceMeshIndex===c.sourceMeshIndex&&asset.primitives.length===1&&asset.primitives[0].material===c.material,'Pipe locator/pose changed '+id);
   const m=locate(id),g=m.geometry, positions=arr(g.getAttribute('position')),normal=arr(g.getAttribute('normal')),oldIndex=arr(g.index);
   expect(!m.isInstancedMesh&&Object.keys(g.attributes).sort().join(',')==='normal,position'&&positions instanceof Float32Array&&normal instanceof Float32Array,'Unexpected old pipe attributes '+id);
   expect(normalizeName(m.material.name)===normalizeName(c.materialName)&&oldIndex.length===c.triangles*3&&positions.length===c.vertexCount*3,'Wrong old pipe material or dimensions '+id);
   const old32=Uint32Array.from(oldIndex);
   expect((await h(positions))===c.runtimeOriginalDigests.P&&(await h(normal))===c.runtimeOriginalDigests.N&&(await h(old32))===c.runtimeOriginalDigests.I,'Decoded exact-bank geometry checksum changed '+id);
   const q=await rawFetch(c.binary.name);
   expect(q.byteLength===c.binary.compressedBytes&&(await h(q))===c.binary.shaCompressed,'Pipe seam compressed data not trusted '+id);
   const unc=await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   expect(unc.byteLength===c.binary.uncompressedBytes&&(await h(unc))===c.binary.shaRaw,'Pipe seam payload mismatch '+id);
   const [magic,oldCount,newCount,count]=new Uint32Array(unc,0,4);
   expect(magic===0x53363150&&oldCount===c.vertexCount&&newCount===c.newVertexCount&&count===c.triangles*3&&
     16+2*count+2*newCount+8*newCount===unc.byteLength,'Pipe seam schema invalid '+id);
   const newIdx=new Uint16Array(unc,16,count),parent=new Uint16Array(unc,16+2*count,newCount);
   // The packed concatenation may not end at a Float32-aligned offset.
   const uv=new Float32Array(unc.slice(16+2*count+2*newCount));
   const pNew=new Float32Array(newCount*3),nNew=new Float32Array(newCount*3);
   for(let v=0;v<newCount;v++){
    const original=parent[v];expect(original<oldCount&& (v>=oldCount||v===original),'Original vertex mapping changed '+id);
    pNew.set(positions.subarray(original*3,original*3+3),v*3);
    nNew.set(normal.subarray(original*3,original*3+3),v*3);
   }
   for(let k=0;k<count;k++)expect(newIdx[k]<newCount&&parent[newIdx[k]]===oldIndex[k],'Ordered triangle/pivot mapping changed '+id);
   expect([await h(pNew),await h(nNew),await h(uv),await h(Uint32Array.from(newIdx))].every((hash,j)=>hash===[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv2Digest,c.expectedNewIndexU32Digest][j]),'Derived split payload mismatch '+id);
   deriv=new T.BufferGeometry();
   deriv.setAttribute('position',new T.BufferAttribute(pNew,3));
   deriv.setAttribute('normal',new T.BufferAttribute(nNew,3));
   deriv.setAttribute('uv2',new T.BufferAttribute(uv,2));
   deriv.setIndex(new T.BufferAttribute(new oldIndex.constructor(newIdx),1));
   deriv.groups=g.groups.map(x=>({...x}));deriv.setDrawRange(g.drawRange.start,g.drawRange.count);
   deriv.boundingBox=g.boundingBox?.clone()??null;deriv.boundingSphere=g.boundingSphere?.clone()??null;
   if(!deriv.boundingBox)deriv.computeBoundingBox();if(!deriv.boundingSphere)deriv.computeBoundingSphere();
   objects.push({id,c,m,oldG:g,oldM:m.material,deriv});selected.add(m);
  }catch(e){deriv?.dispose();held.push({id,reason:String(e.message??e)});}
 }
 expect(objects.length>0,'No pipe passed source and seam proof: '+JSON.stringify(held));
 let before=null;
 function keepSnapshot(){
  assembly.anchor.updateMatrixWorld(true);
  before=new Map();assembly.anchor.traverse(o=>{if(o.isMesh)before.set(o,{material:o.material,geometry:o.geometry,world:o.matrixWorld.elements.slice(),parent:o.parent,instance:o.instanceMatrix?.version});});
 }
 let ref=null,refAsset=null;
 async function getReference(){
  expect(referenceLoader,'Authored Blender reference mode available only in the detached test harness');
  if(ref)return ref;
  const desc=await J('direct-authored-reference.json'),bytes=await rawFetch(desc.file);
  expect((await h(bytes))===desc.sha256,'Authored Blender reference checksum changed');
  refAsset=await referenceLoader.parseAsync(bytes,assetBase.href);
  ref=new Map();
  for(const x of objects){
    const node=refAsset.scene.getObjectByName('Authored-'+x.id),r=node?.isMesh?node:node?.children?.find(o=>o.isMesh),g=r?.geometry;
    expect(g?.index?.count===x.c.triangles*3&&g.getAttribute('uv')?.count===g.getAttribute('position').count,'Invalid direct Blender pipe '+x.id);
    g.setAttribute('uv2',g.getAttribute('uv'));ref.set(x.id,g);
  }
  return ref;
 }
 function audit(){
  const data={checkedDraws:before?.size??0,targetChangedGeometry:0,targetChangedMaterial:0,outsideChanged:0,changedWorldTransforms:0,changedParents:0};if(!before)return data;
  assembly.anchor.updateMatrixWorld(true);
  for(const [o,x]of before){
    if(selected.has(o)){data.targetChangedGeometry+=Number(o.geometry!==x.geometry);data.targetChangedMaterial+=Number(o.material!==x.material);}
    else data.outsideChanged+=Number(o.geometry!==x.geometry||o.material!==x.material||o.instanceMatrix?.version!==x.instance);
    data.changedWorldTransforms+=Number(o.matrixWorld.elements.some((v,i)=>v!==x.world[i]));
    data.changedParents+=Number(o.parent!==x.parent);
  }
  return data;
 }
 async function set(mode){
   expect(['stock','compiled','reference'].includes(mode),'Invalid five-pipe review mode');
   if(!before)keepSnapshot();
   if(mode==='reference')await getReference();
   for(const m of objects){
    m.m.geometry=mode==='stock'?m.oldG:mode==='reference'?ref.get(m.id):m.deriv;
    m.m.material=mode==='stock'?m.oldM:existing;
   }
   current=mode;redraw();
   const a=audit(),expected=mode==='stock'?0:objects.length;
   expect(a.targetChangedGeometry===expected&&a.targetChangedMaterial===expected&&a.outsideChanged===0&&a.changedWorldTransforms===0&&a.changedParents===0,'Pipes changed something outside the reviewed contract: '+JSON.stringify(a));
   return a;
 }
 function dispose(){
  for(const a of objects){a.m.geometry=a.oldG;a.m.material=a.oldM;a.deriv.dispose();}
  refAsset?.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose();}});
  redraw();
 }
 return {set,audit,dispose,inspect:()=>({current,held,admitted:objects.map(x=>x.id),materialRosterEntryAdded:false,totals:contract.totals,audit:audit()})};
}

return loadSeamPipes;
})();
const loadClipPetalSeams=(()=>{
/* Exact V16 Garage Right pipe seam remap; no export or editor write. */
const expect=(b,message)=>{if(!b)throw Error(message)};
const h=async u=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),x=>x.toString(16).padStart(2,'0')).join('');
const normalizeName=n=>String(n??'').replace(/[|:\s_]+/g,'').toLowerCase();
const arr=a=>a?.isBufferAttribute?a.array:null;
const J=readPlan;
const rawFetch=readBytes;
const ids=['n402','n403','n447','n448','n449','n450','n451','n452','n453','n454'];
const exactScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
async function loadClipPetalSeams({T,assembly,manifest,manifestPin,redraw=()=>{},referenceLoader}){
 const contract=await J('clips-petals-seam-plan.json');
 expect(contract.scenePin===exactScene&&manifestPin===exactScene&&assembly.anchor.name==='garage-right | tracking anchor','Wrong exact V16 Garage Right scope');
 expect(Object.keys(contract.entries).length===ids.length&&ids.every(n=>contract.entries[n]),'Unexpected pipe scope');
 const rows=new Map(manifest.walls['garage-right'].objects.map(r=>[r.id,r]));
 const locate=id=>{const m=assembly.nodes.get(id)?.children.filter(o=>o.isMesh)??[];const expected=rows.get(id)?.mesh&&manifest.assets[rows.get(id).mesh]?.primitives?.length;expect(m.length===expected, 'Wrong clip/petal drawable fanout '+id);return m[0];};
 const existing=locate('n425').material;
 expect(normalizeName(existing.name)===normalizeName('STEAMPUNK | Shared Bronze B')&&
 [existing.map,existing.roughnessMap,existing.metalnessMap,existing.normalMap].every(t=>t?.channel===2),'Load the five-pipe patch against the original pinned Bronze B donor before changing the earlier overlay');
 let current='stock';const held=[],objects=[],selected=new Set(),geometryCache=new Map();
 for(const id of ids){
  let deriv=null;
  try{
   const c=contract.entries[id], nd=rows.get(id), asset=manifest.assets[nd?.mesh];
   expect(nd?.name===c.name&&nd?.mesh===c.asset&&nd?.parent===c.parent&&JSON.stringify(nd.pose)===JSON.stringify(c.localPose)&&
    asset.bank===c.bank&&asset.sourceMeshIndex===c.sourceMeshIndex&&asset.primitives.length===(id.startsWith('n44')||id.startsWith('n45')?2:1)&&asset.primitives[0].material===c.material,'Pipe locator/pose changed '+id);
   const m=locate(id),g=m.geometry, positions=arr(g.getAttribute('position')),normal=arr(g.getAttribute('normal')),oldUv=arr(g.getAttribute('uv')),oldIndex=arr(g.index);
   expect(!m.isInstancedMesh&&Object.keys(g.attributes).sort().join(',')==='normal,position,uv'&&oldUv instanceof Float32Array&&positions instanceof Float32Array&&normal instanceof Float32Array,'Unexpected old pipe attributes '+id);
   expect(normalizeName(m.material.name)===normalizeName(c.materialName)&&oldIndex.length===c.triangles*3&&positions.length===c.vertexCount*3,'Wrong old pipe material or dimensions '+id);
   const old32=Uint32Array.from(oldIndex);
   expect((await h(positions))===c.runtimeOriginalDigests.P&&(await h(normal))===c.runtimeOriginalDigests.N&&(await h(old32))===c.runtimeOriginalDigests.I&&(await h(oldUv))===c.runtimeOriginalDigests.UV0,'Decoded exact-bank geometry checksum changed '+id);
   const q=await rawFetch(c.binary.name);
   expect(q.byteLength===c.binary.compressedBytes&&(await h(q))===c.binary.shaCompressed,'Pipe seam compressed data not trusted '+id);
   const unc=await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   expect(unc.byteLength===c.binary.uncompressedBytes&&(await h(unc))===c.binary.shaRaw,'Pipe seam payload mismatch '+id);
   const [magic,oldCount,newCount,count]=new Uint32Array(unc,0,4);
   expect(magic===0x53363150&&oldCount===c.vertexCount&&newCount===c.newVertexCount&&count===c.triangles*3&&
     16+2*count+2*newCount+8*newCount===unc.byteLength,'Pipe seam schema invalid '+id);
   const newIdx=new Uint16Array(unc,16,count),parent=new Uint16Array(unc,16+2*count,newCount);
   // The packed concatenation may not end at a Float32-aligned offset.
   const uv=new Float32Array(unc.slice(16+2*count+2*newCount));
   const pNew=new Float32Array(newCount*3),nNew=new Float32Array(newCount*3),uv0New=new Float32Array(newCount*2);
   for(let v=0;v<newCount;v++){
    const original=parent[v];expect(original<oldCount&& (v>=oldCount||v===original),'Original vertex mapping changed '+id);
    pNew.set(positions.subarray(original*3,original*3+3),v*3);
    nNew.set(normal.subarray(original*3,original*3+3),v*3);uv0New.set(oldUv.subarray(original*2,original*2+2),v*2);
   }
   for(let k=0;k<count;k++)expect(newIdx[k]<newCount&&parent[newIdx[k]]===oldIndex[k],'Ordered triangle/pivot mapping changed '+id);
   expect([await h(pNew),await h(nNew),await h(uv),await h(Uint32Array.from(newIdx)),await h(uv0New)].every((hash,j)=>hash===[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv2Digest,c.expectedNewIndexU32Digest,c.expectedNewUv0Digest][j]),'Derived split payload mismatch '+id);
   const key=c.binary.shaRaw+'/'+[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv0Digest,c.expectedNewIndexU32Digest].join('/')+'/'+JSON.stringify([g.groups,g.drawRange]);
   deriv=geometryCache.get(key);
   if(!deriv){
   deriv=new T.BufferGeometry();
   deriv.setAttribute('position',new T.BufferAttribute(pNew,3));
   deriv.setAttribute('normal',new T.BufferAttribute(nNew,3));
   deriv.setAttribute('uv',new T.BufferAttribute(uv0New,2));deriv.setAttribute('uv2',new T.BufferAttribute(uv,2));
   deriv.setIndex(new T.BufferAttribute(new oldIndex.constructor(newIdx),1));
   deriv.groups=g.groups.map(x=>({...x}));deriv.setDrawRange(g.drawRange.start,g.drawRange.count);
   deriv.boundingBox=g.boundingBox?.clone()??null;deriv.boundingSphere=g.boundingSphere?.clone()??null;
   if(!deriv.boundingBox)deriv.computeBoundingBox();if(!deriv.boundingSphere)deriv.computeBoundingSphere();
   geometryCache.set(key,deriv);}
   objects.push({id,c,m,oldG:g,oldM:m.material,deriv});selected.add(m);
  }catch(e){deriv?.dispose();held.push({id,reason:String(e.message??e)});}
 }
 expect(objects.length>0,'No pipe passed source and seam proof: '+JSON.stringify(held));
 let before=null;
 function keepSnapshot(){
  assembly.anchor.updateMatrixWorld(true);
  before=new Map();assembly.anchor.traverse(o=>{if(o.isMesh)before.set(o,{material:o.material,geometry:o.geometry,world:o.matrixWorld.elements.slice(),parent:o.parent,instance:o.instanceMatrix?.version});});
 }
 let ref=null,refAsset=null;
 async function getReference(){
  expect(referenceLoader,'Authored Blender reference mode available only in the detached test harness');
  if(ref)return ref;
  const desc=await J('direct-authored-reference.json'),bytes=await rawFetch(desc.file);
  expect((await h(bytes))===desc.sha256,'Authored Blender reference checksum changed');
  refAsset=await referenceLoader.parseAsync(bytes,assetBase.href);
  ref=new Map();
  for(const x of objects){
    const node=refAsset.scene.getObjectByName('Authored-'+x.id),r=node?.isMesh?node:node?.children?.find(o=>o.isMesh&&normalizeName(o.material.name)===normalizeName(existing.name)),g=r?.geometry;
    expect(g?.index?.count===x.c.triangles*3&&g.getAttribute('uv')?.count===g.getAttribute('position').count,'Invalid direct Blender pipe '+x.id);
    g.setAttribute('uv2',g.getAttribute('uv'));ref.set(x.id,g);
  }
  return ref;
 }
 function audit(){
  const data={checkedDraws:before?.size??0,targetChangedGeometry:0,targetChangedMaterial:0,outsideChanged:0,changedWorldTransforms:0,changedParents:0};if(!before)return data;
  assembly.anchor.updateMatrixWorld(true);
  for(const [o,x]of before){
    if(selected.has(o)){data.targetChangedGeometry+=Number(o.geometry!==x.geometry);data.targetChangedMaterial+=Number(o.material!==x.material);}
    else data.outsideChanged+=Number(o.geometry!==x.geometry||o.material!==x.material||o.instanceMatrix?.version!==x.instance);
    data.changedWorldTransforms+=Number(o.matrixWorld.elements.some((v,i)=>v!==x.world[i]));
    data.changedParents+=Number(o.parent!==x.parent);
  }
  return data;
 }
 async function set(mode){
   expect(['stock','compiled','reference'].includes(mode),'Invalid five-pipe review mode');
   if(!before)keepSnapshot();
   if(mode==='reference')await getReference();
   for(const m of objects){
    m.m.geometry=mode==='stock'?m.oldG:mode==='reference'?ref.get(m.id):m.deriv;
    m.m.material=mode==='stock'?m.oldM:existing;
   }
   current=mode;redraw();
   const a=audit(),expected=mode==='stock'?0:objects.length;
   expect(a.targetChangedGeometry===expected&&a.targetChangedMaterial===expected&&a.outsideChanged===0&&a.changedWorldTransforms===0&&a.changedParents===0,'Pipes changed something outside the reviewed contract: '+JSON.stringify(a));
   return a;
 }
 function dispose(){
  for(const a of objects){a.m.geometry=a.oldG;a.m.material=a.oldM;}for(const g of new Set(objects.map(a=>a.deriv)))g.dispose();
  refAsset?.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose();}});
  redraw();
 }
 return {set,audit,dispose,inspect:()=>({current,held,admitted:objects.map(x=>x.id),materialRosterEntryAdded:false,distinctSeamGeometries:geometryCache.size,totals:contract.totals,audit:audit()})};
}

return loadClipPetalSeams;
})();
const loadSmallPetalSeams=(()=>{
/* Exact V16 Garage Right pipe seam remap; no export or editor write. */
const expect=(b,message)=>{if(!b)throw Error(message)};
const h=async u=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),x=>x.toString(16).padStart(2,'0')).join('');
const normalizeName=n=>String(n??'').replace(/[|:\s_]+/g,'').toLowerCase();
const arr=a=>a?.isBufferAttribute?a.array:null;
const J=readPlan;
const rawFetch=readBytes;
const ids=['n364','n365','n366','n367'];
const exactScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
async function loadSmallPetalSeams({T,assembly,manifest,manifestPin,redraw=()=>{},referenceLoader}){
 const contract=await J('small-petals-seam-plan.json');
 expect(contract.scenePin===exactScene&&manifestPin===exactScene&&assembly.anchor.name==='garage-right | tracking anchor','Wrong exact V16 Garage Right scope');
 expect(Object.keys(contract.entries).length===ids.length&&ids.every(n=>contract.entries[n]),'Unexpected pipe scope');
 const rows=new Map(manifest.walls['garage-right'].objects.map(r=>[r.id,r]));
 const locate=id=>{const m=assembly.nodes.get(id)?.children.filter(o=>o.isMesh)??[];const expected=rows.get(id)?.mesh&&manifest.assets[rows.get(id).mesh]?.primitives?.length;expect(m.length===expected, 'Wrong clip/petal drawable fanout '+id);return m[0];};
 const existing=locate('n425').material;
 expect(normalizeName(existing.name)===normalizeName('STEAMPUNK | Shared Bronze B')&&
 [existing.map,existing.roughnessMap,existing.metalnessMap,existing.normalMap].every(t=>t?.channel===2),'Load the five-pipe patch against the original pinned Bronze B donor before changing the earlier overlay');
 let current='stock';const held=[],objects=[],selected=new Set(),geometryCache=new Map();
 for(const id of ids){
  let deriv=null;
  try{
   const c=contract.entries[id], nd=rows.get(id), asset=manifest.assets[nd?.mesh];
   expect(nd?.name===c.name&&nd?.mesh===c.asset&&nd?.parent===c.parent&&JSON.stringify(nd.pose)===JSON.stringify(c.localPose)&&
    asset.bank===c.bank&&asset.sourceMeshIndex===c.sourceMeshIndex&&asset.primitives.length===(id.startsWith('n44')||id.startsWith('n45')?2:1)&&asset.primitives[0].material===c.material,'Pipe locator/pose changed '+id);
   const m=locate(id),g=m.geometry, positions=arr(g.getAttribute('position')),normal=arr(g.getAttribute('normal')),oldUv=arr(g.getAttribute('uv')),oldIndex=arr(g.index);
   expect(!m.isInstancedMesh&&Object.keys(g.attributes).sort().join(',')==='normal,position,uv'&&oldUv instanceof Float32Array&&positions instanceof Float32Array&&normal instanceof Float32Array,'Unexpected old pipe attributes '+id);
   expect(normalizeName(m.material.name)===normalizeName(c.materialName)&&oldIndex.length===c.triangles*3&&positions.length===c.vertexCount*3,'Wrong old pipe material or dimensions '+id);
   const old32=Uint32Array.from(oldIndex);
   expect((await h(positions))===c.runtimeOriginalDigests.P&&(await h(normal))===c.runtimeOriginalDigests.N&&(await h(old32))===c.runtimeOriginalDigests.I&&(await h(oldUv))===c.runtimeOriginalDigests.UV0,'Decoded exact-bank geometry checksum changed '+id);
   const q=await rawFetch(c.binary.name);
   expect(q.byteLength===c.binary.compressedBytes&&(await h(q))===c.binary.shaCompressed,'Pipe seam compressed data not trusted '+id);
   const unc=await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   expect(unc.byteLength===c.binary.uncompressedBytes&&(await h(unc))===c.binary.shaRaw,'Pipe seam payload mismatch '+id);
   const [magic,oldCount,newCount,count]=new Uint32Array(unc,0,4);
   expect(magic===0x53363150&&oldCount===c.vertexCount&&newCount===c.newVertexCount&&count===c.triangles*3&&
     16+2*count+2*newCount+8*newCount===unc.byteLength,'Pipe seam schema invalid '+id);
   const newIdx=new Uint16Array(unc,16,count),parent=new Uint16Array(unc,16+2*count,newCount);
   // The packed concatenation may not end at a Float32-aligned offset.
   const uv=new Float32Array(unc.slice(16+2*count+2*newCount));
   const pNew=new Float32Array(newCount*3),nNew=new Float32Array(newCount*3),uv0New=new Float32Array(newCount*2);
   for(let v=0;v<newCount;v++){
    const original=parent[v];expect(original<oldCount&& (v>=oldCount||v===original),'Original vertex mapping changed '+id);
    pNew.set(positions.subarray(original*3,original*3+3),v*3);
    nNew.set(normal.subarray(original*3,original*3+3),v*3);uv0New.set(oldUv.subarray(original*2,original*2+2),v*2);
   }
   for(let k=0;k<count;k++)expect(newIdx[k]<newCount&&parent[newIdx[k]]===oldIndex[k],'Ordered triangle/pivot mapping changed '+id);
   expect([await h(pNew),await h(nNew),await h(uv),await h(Uint32Array.from(newIdx)),await h(uv0New)].every((hash,j)=>hash===[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv2Digest,c.expectedNewIndexU32Digest,c.expectedNewUv0Digest][j]),'Derived split payload mismatch '+id);
   const key=c.binary.shaRaw+'/'+[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv0Digest,c.expectedNewIndexU32Digest].join('/')+'/'+JSON.stringify([g.groups,g.drawRange]);
   deriv=geometryCache.get(key);
   if(!deriv){
   deriv=new T.BufferGeometry();
   deriv.setAttribute('position',new T.BufferAttribute(pNew,3));
   deriv.setAttribute('normal',new T.BufferAttribute(nNew,3));
   deriv.setAttribute('uv',new T.BufferAttribute(uv0New,2));deriv.setAttribute('uv2',new T.BufferAttribute(uv,2));
   deriv.setIndex(new T.BufferAttribute(new oldIndex.constructor(newIdx),1));
   deriv.groups=g.groups.map(x=>({...x}));deriv.setDrawRange(g.drawRange.start,g.drawRange.count);
   deriv.boundingBox=g.boundingBox?.clone()??null;deriv.boundingSphere=g.boundingSphere?.clone()??null;
   if(!deriv.boundingBox)deriv.computeBoundingBox();if(!deriv.boundingSphere)deriv.computeBoundingSphere();
   geometryCache.set(key,deriv);}
   objects.push({id,c,m,oldG:g,oldM:m.material,deriv});selected.add(m);
  }catch(e){deriv?.dispose();held.push({id,reason:String(e.message??e)});}
 }
 expect(objects.length>0,'No pipe passed source and seam proof: '+JSON.stringify(held));
 let before=null;
 function keepSnapshot(){
  assembly.anchor.updateMatrixWorld(true);
  before=new Map();assembly.anchor.traverse(o=>{if(o.isMesh)before.set(o,{material:o.material,geometry:o.geometry,world:o.matrixWorld.elements.slice(),parent:o.parent,instance:o.instanceMatrix?.version});});
 }
 let ref=null,refAsset=null;
 async function getReference(){
  expect(referenceLoader,'Authored Blender reference mode available only in the detached test harness');
  if(ref)return ref;
  const desc=await J('direct-authored-reference.json'),bytes=await rawFetch(desc.file);
  expect((await h(bytes))===desc.sha256,'Authored Blender reference checksum changed');
  refAsset=await referenceLoader.parseAsync(bytes,assetBase.href);
  ref=new Map();
  for(const x of objects){
    const node=refAsset.scene.getObjectByName('Authored-'+x.id),r=node?.isMesh?node:node?.children?.find(o=>o.isMesh&&normalizeName(o.material.name)===normalizeName(existing.name)),g=r?.geometry;
    expect(g?.index?.count===x.c.triangles*3&&g.getAttribute('uv')?.count===g.getAttribute('position').count,'Invalid direct Blender pipe '+x.id);
    g.setAttribute('uv2',g.getAttribute('uv'));ref.set(x.id,g);
  }
  return ref;
 }
 function audit(){
  const data={checkedDraws:before?.size??0,targetChangedGeometry:0,targetChangedMaterial:0,outsideChanged:0,changedWorldTransforms:0,changedParents:0};if(!before)return data;
  assembly.anchor.updateMatrixWorld(true);
  for(const [o,x]of before){
    if(selected.has(o)){data.targetChangedGeometry+=Number(o.geometry!==x.geometry);data.targetChangedMaterial+=Number(o.material!==x.material);}
    else data.outsideChanged+=Number(o.geometry!==x.geometry||o.material!==x.material||o.instanceMatrix?.version!==x.instance);
    data.changedWorldTransforms+=Number(o.matrixWorld.elements.some((v,i)=>v!==x.world[i]));
    data.changedParents+=Number(o.parent!==x.parent);
  }
  return data;
 }
 async function set(mode){
   expect(['stock','compiled','reference'].includes(mode),'Invalid five-pipe review mode');
   if(!before)keepSnapshot();
   if(mode==='reference')await getReference();
   for(const m of objects){
    m.m.geometry=mode==='stock'?m.oldG:mode==='reference'?ref.get(m.id):m.deriv;
    m.m.material=mode==='stock'?m.oldM:existing;
   }
   current=mode;redraw();
   const a=audit(),expected=mode==='stock'?0:objects.length;
   expect(a.targetChangedGeometry===expected&&a.targetChangedMaterial===expected&&a.outsideChanged===0&&a.changedWorldTransforms===0&&a.changedParents===0,'Pipes changed something outside the reviewed contract: '+JSON.stringify(a));
   return a;
 }
 function dispose(){
  for(const a of objects){a.m.geometry=a.oldG;a.m.material=a.oldM;}for(const g of new Set(objects.map(a=>a.deriv)))g.dispose();
  refAsset?.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose();}});
  redraw();
 }
 return {set,audit,dispose,inspect:()=>({current,held,admitted:objects.map(x=>x.id),materialRosterEntryAdded:false,distinctSeamGeometries:geometryCache.size,totals:contract.totals,audit:audit()})};
}

return loadSmallPetalSeams;
})();
const loadTwoCollars=(()=>{
/* Exact V16 Garage Right pipe seam remap; no export or editor write. */
const expect=(b,message)=>{if(!b)throw Error(message)};
const h=async u=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',u)),x=>x.toString(16).padStart(2,'0')).join('');
const normalizeName=n=>String(n??'').replace(/[|:\s_]+/g,'').toLowerCase();
const arr=a=>a?.isBufferAttribute?a.array:null;
const J=readPlan;
const rawFetch=readBytes;
const ids=['n438','n439'];
const exactScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
async function loadTwoCollars({T,assembly,manifest,manifestPin,redraw=()=>{},referenceLoader}){
 const contract=await J('collar-seam-plan.json');
 expect(contract.scenePin===exactScene&&manifestPin===exactScene&&assembly.anchor.name==='garage-right | tracking anchor','Wrong exact V16 Garage Right scope');
 expect(Object.keys(contract.entries).length===ids.length&&ids.every(n=>contract.entries[n]),'Unexpected pipe scope');
 const rows=new Map(manifest.walls['garage-right'].objects.map(r=>[r.id,r]));
 const locate=id=>{const m=assembly.nodes.get(id)?.children.filter(o=>o.isMesh)??[];const expected=rows.get(id)?.mesh&&manifest.assets[rows.get(id).mesh]?.primitives?.length;expect(m.length===expected, 'Wrong clip/petal drawable fanout '+id);return m[0];};
 const existing=locate('n425').material;
 expect(normalizeName(existing.name)===normalizeName('STEAMPUNK | Shared Bronze B')&&
 [existing.map,existing.roughnessMap,existing.metalnessMap,existing.normalMap].every(t=>t?.channel===2),'Load the five-pipe patch against the original pinned Bronze B donor before changing the earlier overlay');
 let current='stock';const held=[],objects=[],selected=new Set(),geometryCache=new Map();
 for(const id of ids){
  let deriv=null;
  try{
   const c=contract.entries[id], nd=rows.get(id), asset=manifest.assets[nd?.mesh];
   expect(nd?.name===c.name&&nd?.mesh===c.asset&&nd?.parent===c.parent&&JSON.stringify(nd.pose)===JSON.stringify(c.localPose)&&
    asset.bank===c.bank&&asset.sourceMeshIndex===c.sourceMeshIndex&&asset.primitives.length===(id.startsWith('n44')||id.startsWith('n45')?2:1)&&asset.primitives[0].material===c.material,'Pipe locator/pose changed '+id);
   const m=locate(id),g=m.geometry, positions=arr(g.getAttribute('position')),normal=arr(g.getAttribute('normal')),oldUv=arr(g.getAttribute('uv')),oldIndex=arr(g.index);
   expect(!m.isInstancedMesh&&Object.keys(g.attributes).sort().join(',')==='normal,position,uv'&&oldUv instanceof Float32Array&&positions instanceof Float32Array&&normal instanceof Float32Array,'Unexpected old pipe attributes '+id);
   expect(normalizeName(m.material.name)===normalizeName(c.materialName)&&oldIndex.length===c.triangles*3&&positions.length===c.vertexCount*3,'Wrong old pipe material or dimensions '+id);
   const old32=Uint32Array.from(oldIndex);
   expect((await h(positions))===c.runtimeOriginalDigests.P&&(await h(normal))===c.runtimeOriginalDigests.N&&(await h(old32))===c.runtimeOriginalDigests.I&&(await h(oldUv))===c.runtimeOriginalDigests.UV0,'Decoded exact-bank geometry checksum changed '+id);
   const q=await rawFetch(c.binary.name);
   expect(q.byteLength===c.binary.compressedBytes&&(await h(q))===c.binary.shaCompressed,'Pipe seam compressed data not trusted '+id);
   const unc=await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   expect(unc.byteLength===c.binary.uncompressedBytes&&(await h(unc))===c.binary.shaRaw,'Pipe seam payload mismatch '+id);
   const [magic,oldCount,newCount,count]=new Uint32Array(unc,0,4);
   expect(magic===0x53363150&&oldCount===c.vertexCount&&newCount===c.newVertexCount&&count===c.triangles*3&&
     16+2*count+2*newCount+8*newCount===unc.byteLength,'Pipe seam schema invalid '+id);
   const newIdx=new Uint16Array(unc,16,count),parent=new Uint16Array(unc,16+2*count,newCount);
   // The packed concatenation may not end at a Float32-aligned offset.
   const uv=new Float32Array(unc.slice(16+2*count+2*newCount));
   const pNew=new Float32Array(newCount*3),nNew=new Float32Array(newCount*3),uv0New=new Float32Array(newCount*2);
   for(let v=0;v<newCount;v++){
    const original=parent[v];expect(original<oldCount&& (v>=oldCount||v===original),'Original vertex mapping changed '+id);
    pNew.set(positions.subarray(original*3,original*3+3),v*3);
    nNew.set(normal.subarray(original*3,original*3+3),v*3);uv0New.set(oldUv.subarray(original*2,original*2+2),v*2);
   }
   for(let k=0;k<count;k++)expect(newIdx[k]<newCount&&parent[newIdx[k]]===oldIndex[k],'Ordered triangle/pivot mapping changed '+id);
   expect([await h(pNew),await h(nNew),await h(uv),await h(Uint32Array.from(newIdx)),await h(uv0New)].every((hash,j)=>hash===[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv2Digest,c.expectedNewIndexU32Digest,c.expectedNewUv0Digest][j]),'Derived split payload mismatch '+id);
   const key=c.binary.shaRaw+'/'+[c.expectedNewPositionDigest,c.expectedNewNormalDigest,c.expectedNewUv0Digest,c.expectedNewIndexU32Digest].join('/')+'/'+JSON.stringify([g.groups,g.drawRange]);
   deriv=geometryCache.get(key);
   if(!deriv){
   deriv=new T.BufferGeometry();
   deriv.setAttribute('position',new T.BufferAttribute(pNew,3));
   deriv.setAttribute('normal',new T.BufferAttribute(nNew,3));
   deriv.setAttribute('uv',new T.BufferAttribute(uv0New,2));deriv.setAttribute('uv2',new T.BufferAttribute(uv,2));
   deriv.setIndex(new T.BufferAttribute(new oldIndex.constructor(newIdx),1));
   deriv.groups=g.groups.map(x=>({...x}));deriv.setDrawRange(g.drawRange.start,g.drawRange.count);
   deriv.boundingBox=g.boundingBox?.clone()??null;deriv.boundingSphere=g.boundingSphere?.clone()??null;
   if(!deriv.boundingBox)deriv.computeBoundingBox();if(!deriv.boundingSphere)deriv.computeBoundingSphere();
   geometryCache.set(key,deriv);}
   objects.push({id,c,m,oldG:g,oldM:m.material,deriv});selected.add(m);
  }catch(e){deriv?.dispose();held.push({id,reason:String(e.message??e)});}
 }
 expect(objects.length>0,'No pipe passed source and seam proof: '+JSON.stringify(held));
 let before=null;
 function keepSnapshot(){
  assembly.anchor.updateMatrixWorld(true);
  before=new Map();assembly.anchor.traverse(o=>{if(o.isMesh)before.set(o,{material:o.material,geometry:o.geometry,world:o.matrixWorld.elements.slice(),parent:o.parent,instance:o.instanceMatrix?.version});});
 }
 let ref=null,refAsset=null;
 async function getReference(){
  expect(referenceLoader,'Authored Blender reference mode available only in the detached test harness');
  if(ref)return ref;
  const desc=await J('direct-authored-reference.json'),bytes=await rawFetch(desc.file);
  expect((await h(bytes))===desc.sha256,'Authored Blender reference checksum changed');
  refAsset=await referenceLoader.parseAsync(bytes,assetBase.href);
  ref=new Map();
  for(const x of objects){
    const node=refAsset.scene.getObjectByName('Authored-'+x.id),r=node?.isMesh?node:node?.children?.find(o=>o.isMesh&&normalizeName(o.material.name)===normalizeName(existing.name)),g=r?.geometry;
    expect(g?.index?.count===x.c.triangles*3&&g.getAttribute('uv')?.count===g.getAttribute('position').count,'Invalid direct Blender pipe '+x.id);
    g.setAttribute('uv2',g.getAttribute('uv'));ref.set(x.id,g);
  }
  return ref;
 }
 function audit(){
  const data={checkedDraws:before?.size??0,targetChangedGeometry:0,targetChangedMaterial:0,outsideChanged:0,changedWorldTransforms:0,changedParents:0};if(!before)return data;
  assembly.anchor.updateMatrixWorld(true);
  for(const [o,x]of before){
    if(selected.has(o)){data.targetChangedGeometry+=Number(o.geometry!==x.geometry);data.targetChangedMaterial+=Number(o.material!==x.material);}
    else data.outsideChanged+=Number(o.geometry!==x.geometry||o.material!==x.material||o.instanceMatrix?.version!==x.instance);
    data.changedWorldTransforms+=Number(o.matrixWorld.elements.some((v,i)=>v!==x.world[i]));
    data.changedParents+=Number(o.parent!==x.parent);
  }
  return data;
 }
 async function set(mode){
   expect(['stock','compiled','reference'].includes(mode),'Invalid five-pipe review mode');
   if(!before)keepSnapshot();
   if(mode==='reference')await getReference();
   for(const m of objects){
    m.m.geometry=mode==='stock'?m.oldG:mode==='reference'?ref.get(m.id):m.deriv;
    m.m.material=mode==='stock'?m.oldM:existing;
   }
   current=mode;redraw();
   const a=audit(),expected=mode==='stock'?0:objects.length;
   expect(a.targetChangedGeometry===expected&&a.targetChangedMaterial===expected&&a.outsideChanged===0&&a.changedWorldTransforms===0&&a.changedParents===0,'Pipes changed something outside the reviewed contract: '+JSON.stringify(a));
   return a;
 }
 function dispose(){
  for(const a of objects){a.m.geometry=a.oldG;a.m.material=a.oldM;}for(const g of new Set(objects.map(a=>a.deriv)))g.dispose();
  refAsset?.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose();}});
  redraw();
 }
 return {set,audit,dispose,inspect:()=>({current,held,admitted:objects.map(x=>x.id),materialRosterEntryAdded:false,distinctSeamGeometries:geometryCache.size,totals:contract.totals,audit:audit()})};
}

return loadTwoCollars;
})();
const expected=['n364','n365','n366','n367','n402','n403','n412','n413','n418','n419','n431','n438','n439','n447','n448','n449','n450','n451','n452','n453','n454'];
const fail=(b,m)=>{if(!b)throw Error('Garage Right marked bronze held: '+m)};
async function prepareMarkedBronze({T,pair,manifest,map,pin,redraw=()=>{}}){
 fail(T.REVISION==='158'&&pair.stats.wallId==='garage-right'&&map.variant==='compact'&&pin==='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1'&&map.byWall['garage-right'].keeper.sha256==='c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5'&&map.byWall['garage-right'].fallback.sha256==='81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a','no exact compact bank match');
 let P,C,S,R,active=false, disposed=false;
 try{
  const settled=await Promise.allSettled([
   loadSeamPipes({T,assembly:pair,manifest,manifestPin:pin,redraw}),
   loadClipPetalSeams({T,assembly:pair,manifest,manifestPin:pin,redraw}),
   loadSmallPetalSeams({T,assembly:pair,manifest,manifestPin:pin,redraw}),
   loadTwoCollars({T,assembly:pair,manifest,manifestPin:pin,redraw})
  ]);
  [P,C,S,R]=settled.map(q=>q.status==='fulfilled'?q.value:null);
  const error=settled.find(q=>q.status==='rejected');
  if(error)throw error.reason;
  const ids=[...P.inspect().admitted,...C.inspect().admitted,...S.inspect().admitted,...R.inspect().admitted].sort(),held=[...P.inspect().held,...C.inspect().held,...S.inspect().held,...R.inspect().held];
  fail(ids.join(';')===expected.join(';')&&!held.length,JSON.stringify(held));
  return {
   prepare:true,ids,held,
   async set(on){
    fail(!disposed,'review disposed');if(active===on)return this.inspect();
    try {
     if(on){await P.set('compiled');await C.set('compiled');await S.set('compiled');await R.set('compiled');}
     else {await R.set('stock');await S.set('stock');await C.set('stock');await P.set('stock');}
     active=on;return this.inspect();
    }catch(e){this.dispose();throw e;}
   },
   inspect(){return {active,ids,held,source:'direct authored UV loop charts and existing Shared Bronze B',variant:'compact',pipes:P.inspect().admitted,clipsPetals:C.inspect().admitted,smallPetals:S.inspect().admitted,collars:R.inspect().admitted};},
   dispose(){if(disposed)return;disposed=true;R.dispose();S.dispose();C.dispose();P.dispose();active=false;redraw();}
  };
 }catch(e){R?.dispose();S?.dispose();C?.dispose();P?.dispose();throw e;}
}



 return {prepareMarkedBronze};
}
