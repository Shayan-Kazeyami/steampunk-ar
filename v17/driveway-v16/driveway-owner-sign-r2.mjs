const sig='ef2f05edaefbc551cfbb59ed5e6ce3f2433d300dcfdd8352e71ee2f8e3ef4d29';
const v16='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const exactFallback='798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89';
const ensure=(test,msg)=>{if(!test)throw Error('Owner sign R2 held: '+msg)};
const glbURL=new URL('./Driveway Sign - Optimized Relief R2.glb',import.meta.url);
const mounted=new WeakSet();
const pinPosition=[0.0017030593007802963,0.036403313279151917,0.02932252734899521];
const eq=(z,b)=>z?.length===b.length&&b.every((v,i)=>Object.is(v,z[i]));
const md=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
export async function mountDrivewayOwnerSignR2({T,GLTFLoader,assembly,manifest,map,wallId,mode,isCurrent=()=>true,signal}){
 ensure(T?.REVISION==='158'&&mode==='camera-off-preview'&&wallId==='driveway'&&map.variant==='compact'&&map.sceneSHA256===v16&&map.byWall.driveway.fallback.sha256===exactFallback,'wrong scene, package or mode');
 const row=manifest.walls.driveway.objects.find(x=>x.id==='n18833'),src=manifest.assets[row?.mesh];
 const H=assembly.nodes.get('n18833'),root=assembly.nodes.get('n18656'),stock=H?.children[0];
 ensure(row?.name==='mobile_Backplate'&&row.parent==='n18656'&&row.mesh==='m3493'&&src?.sourceMeshIndex===3493&&src.primitives.length===1&&src.primitives[0].material===200&&eq(row.pose.translation,pinPosition)&&eq(row.pose.rotation,[0,0,0,1])&&eq(row.pose.scale,[1,1,1]),'wrong signed wall seat');
 const expected=new T.Matrix4().makeTranslation(...pinPosition),I=new T.Matrix4();
 function stockReady(){
  return isCurrent()&&H.parent===root&&H.children.length===1&&H.children[0]===stock&&stock.isMesh&&!stock.isInstancedMesh&&stock.visible&&stock.matrix.equals(I)&&H.matrix.equals(expected)&&stock.geometry.index.count===837714&&stock.material?.name==='Driveway_Mobile_Atlas.001';
 }
 ensure(stock?.isMesh&&stockReady()&&!mounted.has(assembly),'sign was replaced, moved or stale');
 const resp=await fetch(glbURL,{cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
 ensure(resp.ok,'owner GLB not found');
 const buffer=await resp.arrayBuffer();ensure(buffer.byteLength===2306020&&await md(buffer)===sig,'owner GLB bytes changed');
 const model=await new GLTFLoader().parseAsync(buffer,new URL('./',glbURL).href);
 const owned=model.scene.children[0],g=owned?.geometry,m=owned?.material;
 let active=false,disposed=false;const oldg=stock.geometry,oldm=stock.material;
 const textures=new Set([m?.map,m?.normalMap,m?.metalnessMap,m?.roughnessMap].filter(Boolean));
 function dispose(){
  if(disposed)return;
  if(active){
   if(stock.geometry===g&&stock.material===m){stock.geometry=oldg;stock.material=oldm;}
   mounted.delete(assembly);active=false;
  }
  g?.dispose();m?.dispose();for(const t of textures){t.dispose();t.source?.data?.close?.();}
  disposed=true;
 }
 try{
  ensure(model.scene.children.length===1&&owned?.isMesh&&!owned.isInstancedMesh&&owned.children.length===0&&owned.matrix.equals(I)&&model.animations.length===0,'extra geometry, donor transform or clip');
  ensure(g.index.count===70788&&g.attributes.position.count===12965&&g.attributes.uv.count===12965&&g.attributes.normal.count===12965&&Object.keys(g.attributes).sort().join()==='normal,position,uv','wrong UV or triangle topology');
  ensure(m.side===T.DoubleSide&&m.map.colorSpace===T.SRGBColorSpace&&m.normalMap.colorSpace===T.NoColorSpace&&m.roughnessMap===m.metalnessMap&&m.roughnessMap.colorSpace===T.NoColorSpace&&textures.size===3
  &&Array.from(textures).every(x=>x.image.width===1280&&x.image.height===457&&x.channel===0)&&!m.emissiveMap&&!m.aoMap,'wrong owner material or texture channels');
  oldg.computeBoundingBox();g.computeBoundingBox();
  const ref=oldg.boundingBox.clone(),changed=g.boundingBox.clone(),limits=[];
  for(const k of ['min','max'])for(const j of ['x','y','z'])limits.push(Math.abs(ref[k][j]-changed[k][j]));
  ensure(Math.max(...limits)<0.00013,'seat-local board limits changed');
  ensure(stockReady()&&!mounted.has(assembly),'stale unsigned or moved target after decode');
  stock.updateWorldMatrix(true,false);
  const frame=stock.matrixWorld.toArray();
  stock.geometry=g;stock.material=m;active=true;mounted.add(assembly);
  return {node:'n18833',oldTriangles:279238,newTriangles:23596,delta:-255642,slot:0,stockMaterial:oldm.name,ownerMaterial:m.name,usedTextureCount:3,decodedImageSize:[1280,457],oldEmissiveMap:!!oldm.emissiveMap,ownerEmissiveMap:false,ownerOcclusionMap:false,
    oldBounds:[ref.min.toArray(),ref.max.toArray()],newBounds:[changed.min.toArray(),changed.max.toArray()],maxEdgeDelta:Math.max(...limits),matrixWorld:frame,signSha256:sig,assetBytes:buffer.byteLength,dispose};
 }catch(e){dispose();throw e;}
}
