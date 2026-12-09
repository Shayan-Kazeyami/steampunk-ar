const P={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","authoritySHA":"67e4892e0cf0ae969ce532fb3b0b966fbe804391ce43eee8342bddb2abe2a4fd","animationSHA":"fdf279fba784fcfa88775a3cc63e370b43145d36cb9aae97b3f7ae09f9ffcc78","originalName":"Bronze procedural · source-derived temporary swatch","bankPins":{"keeper":"9771c648a84c1e127ab79c315641e9cdd525a6622c42c4d4d4472166d8bc59ea","v07_sources":"893636b7170d81d3d00d6d61ec422be3be400b4da8403cbedb2bc6d9dd55a909","fallback":"b585bc91ad27e29764af57586dd77dcd96af3c8e1f8825e83b74023ed60e8105"},"nodes":{"n11271":{"id":"n11271","name":"capture_Industrial_Valve008_1 [n5662/row0]","parent":"n16905","pose":{"translation":[-0.036112189292907715,0.09343142062425613,0.005483047105371952],"rotation":[0,0,0,1],"scale":[0.07449223101139069,0.0744922012090683,0.0744922012090683]},"mesh":"m1603"},"n11272":{"id":"n11272","name":"capture_Industrial_Valve008_1 [n5662/row1]","parent":"n16905","pose":{"translation":[0.302386075258255,0.12692196667194366,0.005483025684952736],"rotation":[0,0,0,1],"scale":[0.07449223101139069,0.0744922012090683,0.0744922012090683]},"mesh":"m1603"}},"original":{"triangleCount":170624,"attributeSHA":{"POSITION":"f030e4933ac37946fda442ed8da53555de274bc9973a414bfd030a23b931df31","NORMAL":"c2bff2b16f5adad006ee78f687c06fb6ed10106cb07c5f8836fbaf7f234309dd","TEXCOORD_0":"cd01ca1ec050c103ce52b8818efd7a421deca5011d216e289c1a6f37e44d6fff"},"indexSHAU32":"480c80ac5b8bc89dcac4c223e505ad257eb43939dcff82581be251fca2668653","geometryBytes":6010656},"lower":{"triangleCount":42594,"attributeSHA":{"POSITION":"a65f81d080a0a44d4d156d925df90612cd1da5ea2c23fca3a1586fdfc2ded38b","NORMAL":"10616a580ad893cedc990903a027ff1f11bd3cf6ed0860c9df3f8c163e92c750","TEXCOORD_0":"128c7b0c3e99128240d33d049a37c4afbce0c76ffe8261c0b113929189ea2b81"},"indexSHAU32":"52c56646ec30eebb40a2a5c9b0d9d1cf77d478d4b3d25136caae412930188189","geometryBytes":1283020,"vertexCount":32108,"name":"RS008-010-SHARED-BRONZE-AUTHORED-BASE"},"glbSHA":"6912e438acae6b02f4d67cc50e4cc49ff9053df87a1a80b9385c5ba213cebe9a","glbBytes":1284340};
const ids=['n11271','n11272'], wheelIds=['n11269','n11270','n11273','n16904'];
const owners=new WeakMap();
const require=(v,m)=>{if(!v)throw Error('Right Side optimized body review: '+m)};
const equals=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function hash(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')}
async function geometryPins(g,p){
 require(g?.isBufferGeometry&&g.index?.count===p.triangleCount*3,'triangle roster changed');
 const names=['position','normal','uv'],keys=['POSITION','NORMAL','TEXCOORD_0'];
 const hashes=await Promise.all(names.map(k=>hash(g.getAttribute(k).array)));
 require(keys.every((k,i)=>hashes[i]===p.attributeSHA[k]),'vertex identity changed');
 require(await hash(new Uint32Array(g.index.array))===p.indexSHAU32,'winding/index identity changed');
}
const pose=object=>[...object.position.toArray(),...object.quaternion.toArray(),...object.scale.toArray()];
export async function applyRightValvePairReview({T,loader,assembly,manifest,animation,sceneSHA,authoritySHA,bankPins,variant,signal,owned,isCurrent,cameraOff,fetchBody}){
 const alive=()=>!signal?.aborted&&typeof isCurrent==='function'&&isCurrent()===true;
 require(T?.REVISION==='158'&&loader?.parseAsync&&owned==='explicit-right-side-3d-review'&&cameraOff===true&&
  variant==='compact'&&sceneSHA===P.sceneSHA&&authoritySHA===P.authoritySHA&&equals(bankPins,P.bankPins)&&alive(),'wrong review, graph, approval, bank or generation');
 require(assembly?.stats?.wallId==='right-side'&&typeof fetchBody==='function'&&!owners.has(assembly),'wrong wall or already leased');
 const wall=manifest.walls['right-side'],root=assembly.nodes.get('n16905');
 require(root?.isObject3D&&wall?.root==='n16905'&&wheelIds.every(id=>assembly.nodes.has(id))&&assembly.motion.clipIds.includes('a9'),'right root or signed moving wheels missing');
 const stem=assembly.nodes.get('n11274'),steam=stem?.children[0],steamGeometry=steam?.geometry,steamMaterial=steam?.material,steamPose=stem&&pose(stem);
 require(stem?.parent===root&&stem.children.length===1&&steam?.isMesh&&steamGeometry===assembly.resolvePrimitive('m1605',0,116).geometry,'exact steam receiver missing/already changed');
 const stock=ids.map(id=>{
  const n=assembly.nodes.get(id),row=wall.objects.find(o=>o.id===id),draw=n?.children[0],geo=draw?.geometry,mat=draw?.material;
  require(equals(row,P.nodes[id])&&n?.parent===root&&n.children.length===1&&draw?.isMesh&&draw.visible&&!draw.isInstancedMesh&&
    mat?.isMeshStandardMaterial&&mat.name===P.originalName&&!mat.map&&geo===assembly.resolvePrimitive('m1603',0,116).geometry,'stock owner changed: '+id);
  return {id,n,draw,geo,mat,pose:pose(n)};
 });
 require(stock[0].mat===stock[1].mat&&stock[0].geo===stock[1].geo&&stock.every(r=>r.draw!==steam),'stock holders are not the signed shared pair');
 const claim={};
 owners.set(assembly,claim);
 let parsed,candidate=null,committed=false,dead=false;const privateGeometries=new Set(),privateMaterials=new Set();
 function dispose(){
  if(dead)return null;dead=true;let restored=true;
  if(committed){
   for(const x of stock){
    if(x.draw.geometry===candidate)x.draw.geometry=x.geo;
    else if(x.draw.geometry!==x.geo)restored=false;
   }
  }
  for(const g of privateGeometries)g.dispose();
  for(const m of privateMaterials)m.dispose();
  if(owners.get(assembly)===claim)owners.delete(assembly);
  return restored;
 }
 try{
  require(await hash(new TextEncoder().encode(JSON.stringify(animation)))===P.animationSHA,'signed animations differ');
  require(alive(),'cancelled prior to body read');
  await geometryPins(stock[0].geo,P.original);
  require(alive(),'cancelled while checking originals');
  const bytes=await fetchBody(signal);
  require(bytes.byteLength===P.glbBytes&&await hash(bytes)===P.glbSHA,'sealed binary changed');
  require(alive(),'cancelled prior to decode');
  parsed=await loader.parseAsync(bytes,'');
  const leaves=[];
  parsed.scene?.traverse(o=>{if(!o.isMesh)return;leaves.push(o);privateGeometries.add(o.geometry);
   for(const m of Array.isArray(o.material)?o.material:[o.material])privateMaterials.add(m);
  });
  require(leaves.length===1&&leaves[0].name===P.lower.name&&!leaves[0].isInstancedMesh&&!leaves[0].isSkinnedMesh,'expected one static body payload only');
  candidate=leaves[0].geometry;
  await geometryPins(candidate,P.lower);
  require(alive()&&owners.get(assembly)===claim,'stale decode');
  require(stem.parent===root&&stem.children[0]===steam&&steam.geometry===steamGeometry&&steam.material===steamMaterial&&equals(pose(stem),steamPose),'steam receiver drifted during decode');
  require(stock.every(({n,draw,geo,mat,pose:p})=>n.parent===root&&n.children[0]===draw&&draw.geometry===geo&&draw.material===mat&&draw.visible&&equals(pose(n),p)),'stock body or transforms changed during decode');
  committed=true;for(const x of stock)x.draw.geometry=candidate;
  return Object.freeze({dispose,report:()=>({owners:[...ids],protectedSteam:'n11274',signedMotion:'a9',placedTrianglesRemoved:256060,
    originalTrianglesEach:P.original.triangleCount,reviewTrianglesEach:P.lower.triangleCount,
    addedGLBBytes:P.glbBytes,addedMaterials:0,addedTextures:0,meshCacheUnchanged:true,cameraOff:true,explicitReview:true})});
 }catch(e){dispose();throw e}
}
