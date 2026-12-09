/* Detached House G036 corner finish recovery. No textures fetched or transformed geometry. */
const SCENE='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const BANKS={"keeper": "e57c15f8cde9c9131d242c41cf1d11f9167416fee925a52e60554cf574820eae", "v07_sources": "02204f4595f9205449e7403006bcd0701221f4f58d7a9fa70d94a916818683d6", "fallback": "fb57505e74d431f49d51b31b80c5f5f3d6d1cd3e949477bedbbbaa52e5c20702"};
const BINDINGS=['n4240','n4241','n4242','n4243'].map(id=>id+'/keeper-mesh/0');
const ROLES=['map','roughnessMap','metalnessMap','normalMap'];
function ok(condition,message){if(!condition)throw Error(message);}
function primitive(assembly, manifestById, assets, node, assetId, slot, materialSlot, count){
 const a=assets[assetId], p=assembly.nodes.get(node)?.children.filter(c=>c.isMesh);
 ok(manifestById.get(node)?.mesh===assetId&&p?.length===a?.primitives.length&&a.primitives[slot]?.material===materialSlot&&p[slot]?.geometry.index?.count===3*count,
    'Exact receiver or source identity changed: '+node+':'+slot);
 return p[slot];
}
function chart(T,m){
 const g=m.geometry, a=g.attributes.position, uv=g.attributes.uv, ix=g.index, w=m.matrixWorld;
 ok(a.count===1247&&uv?.count===a.count&&ix.count===1289*3,'G036 source/chart layout changed');
 const lo=[Infinity,Infinity], hi=[-Infinity,-Infinity];
 for(let i=0;i<uv.count;i++){
  const row=[uv.getX(i),uv.getY(i)];
  row.forEach((v,k)=>{ok(Number.isFinite(v),'Bad G036 UV0');lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);});
 }
 const t=Array.from({length:3},()=>new T.Vector3()), ab=new T.Vector3(), ac=new T.Vector3();
 let surfaceArea=0, uvArea=0, collapsedArea=0, degenerate=0;
 for(let p=0;p<ix.count;p+=3){
  const [i,j,k]=[ix.getX(p),ix.getX(p+1),ix.getX(p+2)];
  [i,j,k].forEach((id,n)=>t[n].fromBufferAttribute(a,id).applyMatrix4(w));
  const area=ab.subVectors(t[1],t[0]).cross(ac.subVectors(t[2],t[0])).length()/2;
  const ua=Math.abs((uv.getX(j)-uv.getX(i))*(uv.getY(k)-uv.getY(i))-(uv.getY(j)-uv.getY(i))*(uv.getX(k)-uv.getX(i)))/2;
  if(area<=1e-13){degenerate++;continue;}
  surfaceArea+=area;
  if(ua<1e-12)collapsedArea+=area;else uvArea+=ua;
 }
 const density=Math.sqrt(uvArea/surfaceArea);
 ok(degenerate===0&&collapsedArea===0&&Number.isFinite(density)&&Math.abs(density-4.788497)<1e-4&&
    [0.010570822283625603,0.029465913772583008,0.9811622500419617,0.9776344299316406].every((v,i)=>Math.abs(v-[...lo,...hi][i])<1e-8),'Not the exact signed G036 UV0 shape/range '+JSON.stringify({lo,hi,degenerate,collapsedArea,density}));
 return {lo,hi,surfaceArea,uvArea,density,collapsedArea,degenerate};
}
export function prepareHouseCornerFinish({T,assembly,manifest,sceneSHA,banks,cameraOff,redraw=()=>{},still=()=>true}){
 ok(T.REVISION==='158'&&cameraOff&&sceneSHA===SCENE&&assembly.anchor.name==='house | tracking anchor'&&still()&&
    Object.keys(banks).length===3&&Object.entries(BANKS).every(([k,z])=>banks[k]?.sha256===z),'Not the approved exact camera-free House banks: '+JSON.stringify({three:T.REVISION,cameraOff,sceneSHA,anchor:assembly.anchor.name,still:still(),banks:Object.fromEntries(Object.entries(banks).map(([k,v])=>[k,v.sha256]))}));
 const ids=new Map(manifest.walls.house.objects.map(o=>[o.id,o])), assets=manifest.assets;
 ok(assets['v07-g036-plate']?.sourceMeshIndex===6&&assets['v07-g036-plate']?.bank==='v07_sources'&&assets.m1499?.bank==='fallback','Wrong exact House source mesh');
 assembly.anchor.updateMatrixWorld(true);
 const donor=assembly.nodes.get('n5117')?.children.filter(c=>c.isMesh)[0]?.material;
 ok(ids.get('n5117')?.mesh==='m1499'&&assets.m1499.primitives[0].material===189&&donor?.name==='STEAMPUNK | Shared Bronze B'&&
    ROLES.every(k=>donor[k]?.channel===2&&donor[k].image?.width===128&&donor[k].image?.height===128&&donor[k].wrapS===T.RepeatWrapping&&donor[k].wrapT===T.RepeatWrapping),'Wrong exact Shared Bronze B source');
 const rows=BINDINGS.map(id=>{
  const mesh=primitive(assembly,ids,assets,id,'v07-g036-plate',0,5,1289);
  const p1=primitive(assembly,ids,assets,id,'v07-g036-plate',1,6,136);
  const gear=primitive(assembly,ids,assets,id.replace(/0$/,'1'),'kg02',0,1,5501);
  ok(mesh.material.name==='Bronze procedural.003'&&ROLES.every(k=>!mesh.material[k])&&!mesh.isInstancedMesh&&
  p1.material.name==='Bronze Rugged Cast Metal'&&gear.material.name.includes('G7 Spoked'),'Corner mesh finish was already changed or differs');
  return {id,mesh,stock:mesh.material,chart:chart(T,mesh)};
 });
 ok(new Set(rows.map(r=>r.mesh.geometry)).size===1&&rows.every(r=>Math.abs(r.chart.density-rows[0].chart.density)<1e-5),'Expected four linked House positions sharing exact G036 geometry and scale');
 // Match the existing Garage Right material gate. Apply via the texture transform only, never UV buffer rewrites.
 const {density,lo}=rows[0].chart;
 const scale=47.73929138136803/density, off=lo.map(v=>-v*scale);
 const paint=donor.clone(), patches=new Map();
 paint.name='Shared Bronze B | G036 UV0';
 function textureKey(t){return [t.image?.width,t.image?.height,t.name,t.colorSpace,t.flipY,t.wrapS,t.wrapT,t.magFilter,t.minFilter].join('/');}
 for(const k of ROLES){
  const src=donor[k], key=textureKey(src);
  if(!patches.has(key)){
   const x=src.clone();x.channel=0;x.repeat.set(scale,scale);x.center.set(0,0);x.offset.set(...off);
   x.rotation=0;x.matrixAutoUpdate=true;x.updateMatrix();x.needsUpdate=true;patches.set(key,x);
  }
  paint[k]=patches.get(key);
 }
 const stockMat=new Map(rows.map(x=>[x.mesh,x.stock]));
 let on=false,dead=false;
 function set(enabled){
  ok(!dead&&(!enabled||still()),'House assignment outlived its exact generation');
  for(const {mesh,stock} of rows)mesh.material=enabled?paint:stock;
  on=enabled;redraw();
  return {count:enabled?rows.length:0, ids:BINDINGS};
 }
 return {set, report:()=>({on,patches:rows.map(r=>({node:r.id,material:'Shared Bronze B',primitive:0,triangles:1289,chart:r.chart})),source:'n5117/m1499:p0',textureTransforms:{scale,offset:off,channel:0,mapHandles:patches.size,networkBytes:0},protected:'p1 Rugged Cast, separate G7 insert, all geometry, borders, FX and transforms'}),dispose(){if(dead)return;set(false);dead=true;for(const x of patches.values())x.dispose();paint.dispose();}};
}

