import {createR38SteamDraw} from '../r10-ar/garage-right-projected-steam.mjs?v=r12-assets';
import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {makeLampFlicker,mountFixtureBloom} from '../r10-ar/quality/r10-lamp-flicker-bloom.mjs';
import {registeredLampBloom} from '../r10-ar/quality/optical-trials.mjs?v=r12-assets';
export const EXACT_FX_SHA="535e2674a98b2b3ee5074b37385740062606113e4d47a158905df6df1ad8405c";
// R12 pipe collars. The signed historic mouth points rebase to these outward
// triangles within 0.61 mm. Decoded vertex and placement checks bind the exact seam.
const HOUSE_SEAMS = [
 {"id":"T1","owner":"n5107","index":6701,"child":6700,"face":34,"indices":[42,44,43],"vertices":[[-0.04484979063272476,0.1799984723329544,0.0431581512093544],[-0.05980058014392853,0.1799984723329544,0.034524597227573395],[-0.04484979063272476,0.15970702469348907,0.0431581512093544]],"barycentric":[0.035579034741897386,0.9644209652581013,1.3023511136793117e-15],"direction":[-0.22,0.77,0.72],"offset":[1.5673907893809513e-08,0.0002602601364757595,0.0004506940505190349],"pose":{"translation":[-0.2665252685546875,-0.17364399135112762,0.07643492519855499],"rotation":[-0.5000001192092896,0.4999999403953552,-0.5000001192092896,0.4999998211860657],"scale":[0.829562246799469,0.829562246799469,0.8295625448226929]},"phase":3.18,"count":38,"life":1.84,"delay":0.0,"firstPulse":3.4,"pulsePeriod":9.4},
 {"id":"T2","owner":"n5108","index":6703,"child":6702,"face":726,"indices":[444,446,445],"vertices":[[-0.014951258897781372,0.020001517608761787,0.06041915714740753],[-4.6938657760620117e-07,0.020001517608761787,0.06905271112918854],[-4.6938657760620117e-07,0.04029296711087227,0.06905271112918854]],"barycentric":[1.9984014443252818e-15,0.9999961686641313,3.831335866672881e-06],"direction":[0.21,0.77,0.72],"offset":[-7.503497184702113e-08,5.559306764935101e-10,0.000599560962003004],"pose":{"translation":[-0.3814678192138672,0.08375205099582672,0.07643476128578186],"rotation":[0,0.7071065902709961,-0.7071070075035095,5.8820233128642485e-09],"scale":[0.8295624256134033,0.8295621275901794,0.8295621275901794]},"phase":3.71,"count":26,"life":1.64,"delay":0.16,"firstPulse":7.5,"pulsePeriod":11.2}
];
const near = (a,b) => a?.length === b.length && a.every((x,i) => Math.abs(x-b[i]) < 2e-6);

function houseSeam(T, root, owner, child, row, json) {
 const p = json.nodes[row.index];
 const k = json.nodes[row.child];
 const primitive = json.meshes[k?.mesh]?.primitives?.[0];
 const index = child.geometry?.index;
 const position = child.geometry?.attributes?.position;
 if (root.userData.sourceId !== 'n5118' || owner.parent !== root || child.parent !== owner ||
     !owner.visible || !child.visible || !child.isMesh || child.isInstancedMesh ||
     p?.extras?.sourceId !== row.owner || p.children?.length !== 1 || p.children[0] !== row.child ||
     k?.extras?.sourceId !== row.owner+'/keeper-mesh' || primitive?.extensions?.KHR_draco_mesh_compression?.bufferView !== 24 ||
     position?.count !== 749 || index?.count !== 3456 ||
     !near(owner.position.toArray(),row.pose.translation) || !near(owner.quaternion.toArray(),row.pose.rotation) ||
     !near(owner.scale.toArray(),row.pose.scale) || !near(child.position.toArray(),k.translation) ||
     !near(child.quaternion.toArray(),k.rotation) || !near(child.scale.toArray(),k.scale)) {
  throw Error('R10 FX House receiver changed '+row.owner);
 }
 owner.updateMatrix();child.updateMatrix();
 const model = owner.matrix.clone().multiply(child.matrix);
 const vertices = row.indices.map((i,j) => {
  const vertex = new T.Vector3().fromBufferAttribute(position,i);
  if (index.getX(row.face*3+j) !== i || !near(vertex.toArray(),row.vertices[j])) {
   throw Error('R10 FX House seam triangle changed '+row.owner);
  }
  return vertex.applyMatrix4(model);
 });
 const normal = new T.Triangle(...vertices).getNormal(new T.Vector3());
 const direction = new T.Vector3(...row.direction).normalize();
 if (normal.z < .8 || normal.dot(direction) < .6) throw Error('R10 FX House seam faces inward '+row.owner);
 const contact = new T.Vector3();
 for (const [i,vertex] of vertices.entries()) contact.addScaledVector(vertex,row.barycentric[i]);
 const offset = new T.Vector3(...row.offset);
 if (offset.dot(normal) <= 0 || offset.z <= 0) throw Error('R10 FX House seam origin faces inward '+row.owner);
 const origin = contact.clone().add(offset);
 const flow = new T.Quaternion().setFromUnitVectors(new T.Vector3(.069,.092,.037).normalize(),direction);
 return {row,normal,origin,flow};
}

function mountHouseSteam(T,root,seams) {
 const {points,geometry,material,position,fade,size} = createR38SteamDraw(T,root,'House | Two projected pipe seam plumes');
 const counts = seams.map(() => 0);
 const particle = new T.Vector3();
 const displacement = .72;
 function reset() {
  counts.fill(0);fade.fill(0);size.fill(0);position.fill(0);points.visible=false;
 }
 function step(seconds) {
  if (!(seconds > 0)) { reset();return; }
  const ramp = Math.min(1,Math.max(0,(seconds-.012)/.31));
  const startup = ramp*ramp*(3-2*ramp);
  counts.fill(0);
  let offset = 0;
  for (const [j,{row,origin,normal,flow}] of seams.entries()) {
   // Keep the two historical House phases. R38's stronger first pulses and repeats ride above a low-pressure leak.
   const last = row.firstPulse+Math.floor((seconds-row.firstPulse)/row.pulsePeriod)*row.pulsePeriod;
   const pulseAge = seconds >= row.firstPulse ? seconds-last : Infinity;
   const phase = pulseAge < 2.95 ? pulseAge : (seconds+row.phase)%5.1;
   const pressure = .21+.78*(1-Math.exp(-8*phase))*Math.exp(-1.36*phase);
   for (let i=0;i<row.count;i++) {
    const k = offset+i;
    const elapsed = seconds-row.delay-row.life*i/row.count;
    if (elapsed <= 0) { fade[k]=0;continue; }
    const age = elapsed%row.life;
    const life = age/row.life;
    const seed = 2.39996*i+Math.floor(elapsed/row.life)*1.217;
    const reach = 1-Math.exp(-3.7*age);
    const spread = .024*life;
    const ease = life*life*(3-2*life);
    const dx = ease*(.014*Math.sin(6.2*age+seed)+.007*Math.sin(13.4*age-.75*seed));
    const dy = ease*(.009*Math.sin(5.5*age-seed)+.004*Math.cos(11.1*age+.54*seed));
    const dz = ease*(.012*Math.cos(5.1*age+seed)+.005*Math.sin(14.2*age+seed));
    particle.set(.069*reach+Math.cos(seed)*spread+dx,.092*life*life+Math.sin(seed)*spread+dy,
     .037*reach+Math.sin(1.41*seed)*spread+dz).applyQuaternion(flow).multiplyScalar(displacement);
    if (particle.z < 0 || particle.dot(normal) < 0) { fade[k]=0;continue; }
    particle.add(origin).toArray(position,k*3);
    fade[k]=startup*pressure*(.82+.18*Math.sin(seed*1.21+1.2))*Math.min(1,14*life)*Math.pow(1-life,1.55);
    size[k]=displacement*(.014+.108*life);
    if (fade[k]>0) counts[j]++;
   }
   offset += row.count;
  }
  points.visible = counts.some(count => count > 0);
  if (points.visible) for (const a of Object.values(geometry.attributes)) a.needsUpdate=true;
 }
 return {
  reset,step,
  report:() => seams.map(({row,origin},i) => ({name:'House-R10-'+row.id,visible:counts[i]>0,wallPosition:origin.toArray(),activePuffs:counts[i]})),
  dispose(){reset();points.removeFromParent();geometry.dispose();material.dispose();},
 };
}
export function stockLampStep(previous,t,i,dt){
  const phase=t*(.59+i*.073)+i*2.399;
  const wave=.5+.5*Math.sin(phase+.65*Math.sin(phase*.43+i));
  const dip=Math.pow(wave,10);
  const desired=.95-.67*dip;
  return previous+(desired-previous)*(1-Math.exp(-dt/.22));
}

const claimedRoots = new WeakSet();

function admitsModel(assetSHA256, geometryLineage, wall) {
 if (assetSHA256 === EXACT_FX_SHA) return true;
 // Supply lineage only after the host has verified its pinned asset bytes.
 return /^[a-f0-9]{64}$/.test(assetSHA256 ?? '') &&
  geometryLineage?.assetSHA256 === assetSHA256 &&
  geometryLineage.sourceSHA256 === EXACT_FX_SHA &&
  (geometryLineage.geometryUnchanged === true ||
   assetSHA256 === R10_PIN.sha256 && geometryLineage.unchangedEffectWalls?.includes(wall));
}

export function mountR10HistoricalHouseDrivewayFX({
 T, gltf, root, assetSHA256, cameraOff = false, registeredXR = false, geometryLineage
} = {}) {
 const wall = root?.userData?.wall;
 const authorized = (cameraOff === true && registeredXR === false) ||
                    (cameraOff === false && registeredXR === true);
 if (!authorized || T?.REVISION !== '158' ||
     !admitsModel(assetSHA256, geometryLineage, wall) ||
     gltf?.scene?.children?.length !== 1 || gltf.scene.children[0] !== root ||
     !['house', 'driveway'].includes(wall) || claimedRoots.has(root)) return null;
 const j=gltf.parser.json,lamps=[];
 let steam=null,dead=false,last=0,lampTime=0;
 const check=(flag,msg)=>{if(!flag)throw Error('R10 FX '+msg)};
 const by=id=>{const a=[];root.traverse(o=>{if(o.userData.sourceId===id)a.push(o);});check(a.length===1,'missing or duplicated '+id);return a[0];};
 if(wall==='house'){
  const seams=HOUSE_SEAMS.map(row=>houseSeam(T,root,by(row.owner),by(row.owner+'/keeper-mesh'),row,j));
  steam=mountHouseSteam(T,root,seams);
 }else if(wall==='driveway'){
  check(root.userData.sourceId==='n18656','Driveway root');
  for(let i=0;i<4;i++){
   const fixture=by('n18838/i'+i);by('n'+(18834+i));
   const children=fixture.children.filter(x=>x.isMesh&&!x.isInstancedMesh);
   check(children.map(x=>x.geometry.index.count).join(',')==='12516,5988,1290','Driveway fixture geometry '+i);
   const bulb=children[2],m=bulb.material;
   check(m.isMeshPhysicalMaterial&&m.name.startsWith('Bulb | warm envelope')&&m.emissiveIntensity===12&&near(m.emissive.toArray(),[1,.5400000214576721,.12999999523162842]),'Driveway bulb '+i);
   lamps.push({id:'n18838/i'+i,bulb,m,local:null,gain:1});
  }
 }
 const usingBloom=lamps.length>0&&(cameraOff||registeredLampBloom);
 const flickers=usingBloom?lamps.map(({id})=>makeLampFlicker(wall,id)):null;
 const bloom=usingBloom?mountFixtureBloom(T,root,lamps.map(({bulb,m})=>({mesh:bulb,material:m}))):null;
 claimedRoots.add(root);
 function reset() {
  last = lampTime = 0;
  bloom?.setVisible(false);
  steam?.reset();
  for (const l of lamps) {
   if (l.local) {
    if (l.bulb.material === l.local) l.bulb.material = l.m;
    l.local.dispose();
    l.local = null;
   }
   l.gain = 1;
  }
 }
 function tick(t,active=true){
  if(dead)return;
  if(!active||!Number.isFinite(t)||t<last){reset();return;}
  const dt=Math.min(.1,Math.max(0,t-last));last=t;lampTime+=dt;
  steam?.step(t);
  if(dt)bloom?.setVisible(true);
  if(dt)lamps.forEach((l,i)=>{
   if(!l.local){l.local=l.m.clone();l.local.onBeforeCompile=l.m.onBeforeCompile;l.local.customProgramCacheKey=l.m.customProgramCacheKey;l.bulb.material=l.local;}
   l.gain=flickers?flickers[i](lampTime):stockLampStep(l.gain,lampTime,i,dt);
   l.local.emissiveIntensity=12*l.gain;bloom?.setGain(i,l.gain);
  });
 }
 function dispose() {
  if (dead) return;
  reset();
  dead = true;
  bloom?.dispose();
  claimedRoots.delete(root);
  steam?.dispose();
 }
 function report() {
  return {
   steam: steam?.report()??[],
   lampGains: lamps.map(l => l.gain),
   bloom:!!bloom,
  };
 }
 return Object.freeze({tick, reset, report, dispose});
}

export function mountR10TrackedHouseDrivewayFX(options) {
 const fx = mountR10HistoricalHouseDrivewayFX({...options, registeredXR: true});
 if (!fx) return null;
 let elapsed = 0, closed = false, inactive = false;
 function reset() {
  elapsed = 0;
  fx.reset();
 }
 return Object.freeze({
  tick({dt = 0, tracked = false, visible = false, reducedMotion = false} = {}) {
   if (closed) return;
   if (!tracked || !visible || reducedMotion) {
    if (!inactive) reset();
    inactive = true;
    return;
   }
   if (!Number.isFinite(dt) || dt < 0) return;
   inactive = false;
   elapsed += Math.min(dt, .1);
   fx.tick(elapsed);
  },
  reset,
  report: fx.report,
  dispose() {
   if (closed) return;
   closed = true;
   fx.dispose();
  }
 });
}
