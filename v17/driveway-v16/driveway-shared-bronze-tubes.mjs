const SCENE='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const FALLBACK='798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89';
const PREFIX='DW V80 | Tube | V80 Driveway | Pipe-';
const IDS=Object.freeze(Array.from({length:42},(_,i)=>'n'+(18724+i)));
const PARAMS=Object.freeze({
 baseLinear:Object.freeze([0.4515545070171356,0.23780769109725952,0.04432166367769241]),
 metalness:0.6800000071525574,roughness:0.550000011920929,ior:1.4500000476837158
});
const MAPS=['map','metalnessMap','roughnessMap','normalMap','bumpMap','emissiveMap','envMap','aoMap','alphaMap','lightMap','clearcoatMap'];
const leases=new WeakMap();
function assert(value,why){if(!value)throw Error('Driveway Shared Bronze review: '+why);}
export function prepareDrivewaySharedBronzeReview({T,scope,cameraOff,variant,assembly,sceneSHA,bankPins,isCurrent}={}){
 if(scope!=='v16-compact-driveway-authored-tube-finish'||cameraOff!==true||variant!=='compact')return null;
 assert(T?.REVISION==='158'&&sceneSHA===SCENE&&bankPins?.fallback?.sha256===FALLBACK&&typeof isCurrent==='function','wrong pinned scene/renderer/bank');
 const root=assembly?.nodes?.get('n18656');
 assert(root?.isObject3D&&assembly?.stats?.wallId==='driveway'&&isCurrent()&&!leases.has(root),'not an idle current Driveway');
 const seats=IDS.map(id=>{
  const owner=assembly.nodes.get(id),m=owner?.children?.[0],g=m?.geometry,orig=m?.material;
  assert(owner?.parent===root&&owner.name.startsWith(PREFIX)&&owner.children.length===1&&m.isMesh&&m.visible&&m.parent===owner&&!m.isInstancedMesh&&!m.isSkinnedMesh,id+' wrong rigid tube seat');
  assert(g?.index?.count%3===0&&g?.attributes?.position?.itemSize===3&&g?.attributes?.normal?.itemSize===3
   &&Object.keys(g.attributes).length===2&&g.drawRange.start===0&&g.drawRange.count===Infinity&&g.groups.length===0&&Object.values(g.morphAttributes).every(v=>!v.length),id+' unexpected geometry');
  assert(orig?.isMeshPhysicalMaterial&&orig.name==='Bronze procedural.022'&&orig.color.toArray().every(x=>x===1)&&orig.metalness===1&&orig.roughness===1
   &&orig.side===T.DoubleSide&&!orig.transparent&&orig.opacity===1&&orig.depthWrite&&orig.colorWrite&&MAPS.every(k=>!orig[k]),id+' no longer original white-washed fallback');
  return {id,owner,m,g,orig};
 });
 assert(seats.reduce((n,s)=>n+s.g.index.count/3,0)===73776&&new Set(seats.map(s=>s.orig)).size===1,'runtime receiver population changed');
 const authorized=new Set(seats.map(s=>s.m)),orig=seats[0].orig;
 root.traverseVisible(m=>{if(m.isMesh&&m.material===orig)assert(authorized.has(m),'unlisted original material receiver found')});
 // User-approved Driveway capped T-joint bodies only. Do not shade any other
 // draw using the same stock atlas pointer. The tube lease stays valid if this
 // independent pair fails its exact-position/geometry admission.
 const teeRefs=[
  ['n18682','DW P04A-A | Capped Tee | c957','m3401',[-0.286540687084198,0.03217875957489014,0.028216125443577766]],
  ['n18683','DW P04A-B | Capped Tee | c4939','m3402',[0.36288565397262573,0.007832527160644531,0.028216125443577766]],
 ];
 const teeCandidates=teeRefs.map(([id,name,asset,p])=>{
  const owner=assembly.nodes.get(id),m=owner?.children?.[0],g=m?.geometry,orig=m?.material;
  const resolved=assembly.resolvePrimitive(asset,0,200);
  if(owner?.parent!==root||owner.name!==name||!owner.position.toArray().every((x,i)=>Math.abs(x-p[i])<1e-8)||owner.children.length!==1||
     !m?.isMesh||!m.visible||m.isInstancedMesh||m.parent!==owner||g!==resolved.geometry||orig!==resolved.material||
     g.index.count!==9096||!['position','normal','uv','uv1'].every(k=>g.hasAttribute(k))||orig?.isMeshStandardMaterial!==true||
     orig.name!=='Driveway_Mobile_Atlas.001'||orig.map?.name!=='761534fdb7538ea4a6a6a36cc2c9edc9953ab06edbb6c268efd879bf3012ca85'||
     orig.side!==T.DoubleSide||orig.transparent||!orig.depthWrite||!orig.colorWrite)return null;
  return {id,owner,m,g,orig};
 });
 const tees=teeCandidates.every(Boolean)?teeCandidates:[];
 const all=[...seats,...tees];
 const swatch=new T.MeshPhysicalMaterial({
  name:'V15 | Shared Bronze - Driveway tubes',
  color:new T.Color().setRGB(...PARAMS.baseLinear,T.LinearSRGBColorSpace),
  ior:PARAMS.ior,metalness:PARAMS.metalness,roughness:PARAMS.roughness,side:orig.side,
  specularIntensity:1,clearcoat:0,transparent:false,opacity:1
 });
 let phase='ready',closed=false;
 const unchanged=(slot)=>all.every(s=>assembly.nodes.get(s.id)===s.owner&&s.owner.parent===root&&s.owner.children.length===1&&s.m.parent===s.owner&&s.m.geometry===s.g&&s.m.material===(slot==='candidate'?swatch:s.orig));
 const c={
  apply(){assert(!closed&&phase==='ready'&&!leases.has(root)&&isCurrent()&&unchanged('original'),'stale receiver; no changes made'); for(const s of all)s.m.material=swatch;leases.set(root,c);phase='review';return c.status();},
  checked(){if(phase==='review'&&(!isCurrent()||!unchanged('candidate')))c.release();return c.status();},
  status(){return {phase,count:42,teeCount:tees.length,teeIds:tees.map(s=>s.id),teeAdmission:tees.length===2?'exact':'held',originalTriangles:73776,replacementMaterialCount:1,nativeInputs:PARAMS,authoredSharedBronze:true,notOriginalProceduralWear:true};},
  release(){if(closed)return {restored:false,released:true};const good=phase!=='review'||unchanged('candidate');for(const s of all)if(s.m.material===swatch)s.m.material=s.orig;if(leases.get(root)===c)leases.delete(root);phase='released';closed=true;swatch.dispose();return {restored:good&&unchanged('original'),released:true};}
 };
 return Object.freeze(c);
}
