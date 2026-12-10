import {N,RAW_R10_SHA256} from './r10-exact-pin.mjs';
import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {mountGarageRightRestoredGears} from '../r10-ar/garage-right-restored-gears.mjs?v=r12-assets';
import {prepareR9CGarageRightLowerPairFit} from '../r10-ar/quality/gr-lower-pair-fit-trial.mjs';
import {bindRealtimeGarageClock} from '../r10-ar/quality/realtime-garage-clock.mjs?v=r12-assets';
import {prepareGarageLeftRestoration} from '../r10-ar/garage-left-restoration.mjs?v=r12-assets';

const leasedRoots = new WeakSet();
const centralGear = {
 owner: {
  i: 4252, parent: 5004, name: 'GR09 | Central spoked gear - G7 catalog mesh',
  t: [0, 0.3361274003982544, 0.1600971519947052],
  q: [0.7071065902709961, 0, 0, 0.7071069478988647],
  s: [0.4853792190551758, 0.4967922866344452, 0.48537907004356384], p: [],
 },
 keeper: {
  i: 4251, parent: 4252, name: 'GR09 | Central spoked gear - G7 catalog mesh | approved keeper',
  t: [0, 0, 0], q: [-0.70710688829422, 0, 0, 0.7071066498756409],
  s: [1, 1, 1], p: [[5645, 16503]],
 },
 mesh: 2,
 dracoView: 2,
 dracoSHA256: 'e02c9b74de2caa1fed8e64d6894cfeb78a0cd40554a875b2f030f99c7fd15d92',
 degreesPerSecond: 22.5, // Authored V12 cadence, subsequently shipped in V16.
};
const sha256 = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
 .map(byte => byte.toString(16).padStart(2, '0')).join('');
// Detached runtime-only port: authored transforms from this GLB, historical rates/axes, no baseline pose overwrite.
export async function prepareR10GarageMotion(options={}){
 const {T,gltf,root,wall,verifiedOwnerSHA}=options;
 if(verifiedOwnerSHA!==RAW_R10_SHA256||T?.REVISION!=='158'||!['garage-left','garage-right'].includes(wall)) return null;
 const j=gltf?.parser?.json;
 if(!j||root?.userData?.wall!==wall||gltf.scene.children[0]!==root||leasedRoots.has(root))return null;
 leasedRoots.add(root);
 try{
  return await bindGarageMotion(options,j,()=>leasedRoots.delete(root));
 }catch(error){
  leasedRoots.delete(root);
  throw error;
 }
}
async function bindGarageMotion({
 T,gltf,root,wall,verifiedAssetSHA256,readBufferView,protectedIDs=[],signal,isCurrent=()=>true,
 clockNow,allowGarageLeftSteam=false,
},j,release){
 const native=new Set(protectedIDs);
 for(const a of j.animations??[]) for(const c of a.channels??[]) native.add(j.nodes[c.target?.node]?.extras?.sourceId);
 const near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=2e-6);
 const node=async (sid,p=N[sid])=>{
  const data=j.nodes[p.i];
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
 const Z=new T.Vector3(0,0,1),q=new T.Quaternion();
 if(wall==='garage-right'){
  if (verifiedAssetSHA256 === R10_PIN.sha256 && !native.has('n4/keeper-mesh')) {
   await hold('n4', async()=>{
    const owner = await node('n4', centralGear.owner);
    const keeper = await node('n4/keeper-mesh', centralGear.keeper);
    const keeperNode = j.nodes[centralGear.keeper.i];
    const primitive = j.meshes[keeperNode.mesh]?.primitives[0];
    const [vertices, indices] = centralGear.keeper.p[0];
    if (!owner.visible || !owner.matrixAutoUpdate || owner.children.length !== 1 ||
        keeper.parent !== owner || !keeper.visible || !keeper.matrixAutoUpdate ||
        !keeper.isMesh || keeper.isInstancedMesh || keeper.children.length !== 0 ||
        keeper.geometry.attributes.position.count !== vertices || keeper.geometry.index?.count !== indices ||
        keeperNode.mesh !== centralGear.mesh ||
        primitive?.extensions?.KHR_draco_mesh_compression?.bufferView !== centralGear.dracoView) {
     throw Error('Exact R10 central gear receiver mismatch');
    }
    if (typeof readBufferView !== 'function') throw Error('Missing pinned R10 central gear data reader');
    // Draco transfers its cached input to the worker. Read fresh bytes from the verified model.
    const packed = await readBufferView(centralGear.dracoView);
    if (await sha256(packed) !== centralGear.dracoSHA256) throw Error('Exact R10 central gear geometry mismatch');
    const period = 360 / centralGear.degreesPerSecond;
    const rate = T.MathUtils.degToRad(centralGear.degreesPerSecond);
    save('n4', owner, (t, _p, rest) => {
     owner.quaternion.copy(rest).premultiply(q.setFromAxisAngle(Z, (t % period) * rate)).normalize();
    });
   });
  }
  for(const [id,rate] of [['n6',-42],['n25',28]])await hold(id,async()=>{
   const o=await node(id);const child=await node(id+'/keeper-mesh');if(child.parent!==o||child.isInstancedMesh)throw Error('GR gear mismatch '+id);
   save(id,o,(t,_p,r)=>o.quaternion.copy(q.setFromAxisAngle(Z,(t*rate%360)*Math.PI/180)).multiply(r));
  });
 }else{
  for(const [id,spindle,seconds] of [['n699','n701',5.4],['n700','n702',6.6]])await hold(id,async()=>{
   const o=await node(id),s=await node(spindle);
   if(o.position.distanceTo(s.position)>2e-6)throw Error('GL needle-spindle alignment mismatch '+id);
   save(id,o,(t,_p,r)=>o.quaternion.copy(r).multiply(q.setFromAxisAngle(Z,(Math.PI/30)*.5*(1-Math.cos((t%seconds)*2*Math.PI/seconds)))));
  });
 }
 let clock=null;
 try{clock=await bindRealtimeGarageClock({T,wall,node,verifiedAssetSHA256,readBufferView,occupied:native,isCurrent,signal,clockNow});}
 catch(error){console.warn('Garage real-time clock held',error);}
 if(clock)owners.push(...clock.owners);
 let restored=null,lowerFit=null,leftRestored=null;
 if(wall==='garage-left'){
  try{leftRestored=await prepareGarageLeftRestoration({T,gltf,root,assetSHA256:verifiedAssetSHA256,
   readBufferView,protectedIDs:[...native,...owners],allowSteam:allowGarageLeftSteam,signal,isCurrent});}
  catch(error){console.warn('Garage Left motion and steam held',error);}
  if(leftRestored)owners.push(...leftRestored.owners);
 }
 if(wall==='garage-right'){
  try {restored=await mountGarageRightRestoredGears({T,gltf,root,assetSHA256:verifiedAssetSHA256,readBufferView,signal,isCurrent});}
  catch(error){console.warn('Garage Right bounded gear pair held',error);}
  if(restored)owners.push(...restored.owners);
 }
 if(wall==='garage-right'){
  try {
   lowerFit=await prepareR9CGarageRightLowerPairFit({T,gltf,root,verifiedAssetSHA256,readBufferView,
    protectedIDs:[...protectedIDs,...owners]});
   if(!isCurrent()||signal?.aborted){lowerFit?.dispose();lowerFit=null;}
  } catch(error){console.warn('Garage Right lower pair fit held',error);}
  if(lowerFit){owners.push(...lowerFit.owners);lowerFit.apply(0);}
 }
 const reset=()=>{positions.forEach(fn=>fn());restored?.reset();lowerFit?.apply(0);leftRestored?.reset();};
 return Object.freeze({owners:Object.freeze(owners),
  apply(t){if(closed)return;if(!Number.isFinite(t)||t<=0){reset();return;}time.forEach(fn=>fn(t));restored?.apply(t);lowerFit?.apply(t);leftRestored?.apply(t);},
  updateClock:()=>clock?.update(),
  resetSteam:()=>leftRestored?.resetSteam(),
  report:()=>({owners:[...owners],clock:clock?.report()??null,garageLeftRestore:leftRestored?.report()??null,lowerFit:lowerFit?{seatShift:lowerFit.seatShift,
   rateDegreesPerSecond:lowerFit.rateDegreesPerSecond,followerPhaseDegrees:lowerFit.followerPhaseDegrees}:null}),
  reset,dispose(){if(closed)return;reset();restored?.dispose();lowerFit?.dispose();leftRestored?.dispose();clock?.dispose();closed=true;release();},
 });
}
