import {N,RAW_R10_SHA256} from './r10-exact-pin.mjs';
// Detached runtime-only port: authored transforms from this GLB, historical rates/axes, no baseline pose overwrite.
export async function prepareR10GarageMotion({T,gltf,root,wall,verifiedOwnerSHA,protectedIDs=[]}={}){
 if(verifiedOwnerSHA!==RAW_R10_SHA256||T?.REVISION!=='158'||!['garage-left','garage-right'].includes(wall)) return null;
 const j=gltf?.parser?.json;
 if(!j||root?.userData?.wall!==wall||gltf.scene.children[0]!==root)return null;
 const native=new Set(protectedIDs);
 for(const a of j.animations??[]) for(const c of a.channels??[]) native.add(j.nodes[c.target?.node]?.extras?.sourceId);
 const near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=2e-6);
 const node=async sid=>{
  const p=N[sid],data=j.nodes[p.i];
  if(data?.extras?.sourceId!==(p.id??sid)||data.name!==p.name||data.matrix||
     !near(data.translation??[0,0,0],p.t)||!near(data.rotation??[0,0,0,1],p.q)||!near(data.scale??[1,1,1],p.s)||
     (p.parent!==null&&!j.nodes[p.parent]?.children?.includes(p.i)))throw Error('Exact R10 node mismatch '+sid);
  if(p.p.length){
   const prim=j.meshes?.[data.mesh]?.primitives??[];
   if(prim.length!==p.p.length||prim.some((q,i)=>j.accessors[q.attributes.POSITION]?.count!==p.p[i][0]||j.accessors[q.indices]?.count!==p.p[i][1]))throw Error('Exact R10 receiver geometry mismatch '+sid);
  }
  const o=await gltf.parser.getDependency('node',p.i);
  if(o.userData.sourceId!==(p.id??sid)||!near(o.position.toArray(),p.t)||!near(o.quaternion.toArray(),p.q)||!near(o.scale.toArray(),p.s))throw Error('Exact R10 decoded pose mismatch '+sid);
  if(p.parent===null?o!==root:o.parent!==await gltf.parser.getDependency('node',p.parent))throw Error('Exact R10 receiver parent mismatch '+sid);
  return o;
 };
 await node(wall==='garage-right'?'n470':'n3960');
 const time=[],owners=[],positions=new Map();let closed=false;
 const hold=async (id,setup)=>{
  if(native.has(id)||id==='n5')return;
  try{await setup();owners.push(id);}catch(e){console.warn(e);}
 };
 const save=(id,o,fn)=>{
  const restP=o.position.clone(),restQ=o.quaternion.clone();
  time.push(t=>fn(t,restP,restQ));
  positions.set(id,()=>{o.position.copy(restP);o.quaternion.copy(restQ);});
 };
 const Z=new T.Vector3(0,0,1),Y=new T.Vector3(0,1,0),q=new T.Quaternion(),v=new T.Vector3();
 if(wall==='garage-right'){
  for(const [id,rate] of [['n6',-42],['n25',28]])await hold(id,async()=>{
   const o=await node(id);const child=await node(id+'/keeper-mesh');if(child.parent!==o||child.isInstancedMesh)throw Error('GR gear mismatch '+id);
   save(id,o,(t,_p,r)=>o.quaternion.copy(q.setFromAxisAngle(Z,(t*rate%360)*Math.PI/180)).multiply(r));
  });
  for(const [id,seconds] of [['n303',60],['n304',3600],['n305',43200]])await hold(id,async()=>{
   await node('n335');await node('n306');await node('n333');const o=await node(id);
   save(id,o,(t,_p,r)=>o.quaternion.copy(r).multiply(q.setFromAxisAngle(Y,-(t%seconds)*2*Math.PI/seconds)));
  });
 }else{
  const pivot=new T.Vector3(-0.002125707789570501,0.111,0.8877385139490382);
  for(const [id,seconds] of [['n645',144],['n646',1728],['n648',2.4]])await hold(id,async()=>{
   await node('gl-host');await node('n647');const o=await node(id);
   save(id,o,(t,p,r)=>{q.setFromAxisAngle(Y,-(t%seconds)*2*Math.PI/seconds);o.position.copy(v.copy(p).sub(pivot).applyQuaternion(q).add(pivot));o.quaternion.copy(q).multiply(r);});
  });
  for(const [id,spindle,seconds] of [['n699','n701',5.4],['n700','n702',6.6]])await hold(id,async()=>{
   const o=await node(id),s=await node(spindle);
   if(o.position.distanceTo(s.position)>2e-6)throw Error('GL needle-spindle alignment mismatch '+id);
   save(id,o,(t,_p,r)=>o.quaternion.copy(r).multiply(q.setFromAxisAngle(Z,(Math.PI/30)*.5*(1-Math.cos((t%seconds)*2*Math.PI/seconds)))));
  });
 }
 const reset=()=>positions.forEach(fn=>fn());
 return Object.freeze({owners:Object.freeze(owners),apply(t){if(closed||!Number.isFinite(t)||t<=0){reset();return;}time.forEach(fn=>fn(t));},reset,dispose(){if(!closed)reset();closed=true;}});
}
