import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {createR38SteamDraw} from '../r10-ar/garage-right-projected-steam.mjs?v=r12-assets';

const COLLAR_VIEW = 89;
const COLLAR_SHA = 'b827c3af2f431fb4252bc2e292d2611dc869d5e6bc4d7898cec76a5ede94e568';
const collars = [
 {slot:23,node:284,face:65,indices:[86,84,87],origin:[.2609393018529625,.1650911488652914,.041681550386339895],
  position:[.2600388824939728,.16463631391525269,.025276703760027885],
  q:[.5082454085350037,-.491616427898407,-.4918880760669708,.5079823732376099],
  s:[.020865602418780327,.020865602418780327,.020861778408288956],
  vertices:[[.09205847978591919,.49243706464767456,-.017204806208610535],[-.000008165836334228516,.49999475479125977,-.09676690399646759],[-.03275826573371887,.49955201148986816,-.01718953251838684]]},
 {slot:7,node:268,face:299,indices:[383,382,384],origin:[-.42302465691024554,-.021104231423037224,.041699501024447354],
  position:[-.42448410391807556,-.02138441801071167,.025276729837059975],
  q:[.011335036717355251,-.7070159316062927,.011714652180671692,.7070097327232361],
  s:[.020865600556135178,.02086559496819973,.020861774682998657],
  vertices:[[.4995489716529846,-.032739996910095215,-.09678217023611069],[.4957166910171509,.06526601314544678,-.09676690399646759],[.5000069737434387,-.000005185604095458984,-.01718953251838684]]},
];
const active = new WeakSet();
const near = (a,b) => a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<2e-7);

export async function mountDrivewayProjectedSteam({T,gltf,root,assetSHA256,readBufferView,signal,isCurrent}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 const parser = gltf?.parser;
 if (!live() || T?.REVISION!=='158' || assetSHA256!==R10_PIN.sha256 ||
     root?.userData?.wall!=='driveway' || root.userData.sourceId!=='n18656' ||
     gltf?.scene.children[0]!==root || !parser || active.has(root)) return null;
 if (typeof readBufferView!=='function') throw Error('Missing Driveway collar buffer reader');
 active.add(root);
 let mounted = false;
 try {
  const json = parser.json;
  const [parent,group] = await Promise.all([
   parser.getDependency('node',576),parser.getDependency('node',575),
  ]);
  const primitive = json.meshes[37]?.primitives?.[1];
  if (parent.parent!==root || parent.userData.sourceId!=='n18841' || group.parent!==parent ||
      !near(root.position.toArray(),[0,-.8899999856948853,0]) ||
      primitive?.material!==0 || primitive.extensions?.KHR_draco_mesh_compression?.bufferView!==COLLAR_VIEW) {
   throw Error('Driveway smoke collar group changed');
  }
  for (const row of collars) {
   const slot = json.nodes[575];
   const seat = await parser.getDependency('node',row.node);
   const mesh = seat.children.find(child => parser.associations.get(child)?.primitives===1);
   if (slot.children[row.slot]!==row.node || slot.extras.sourceSeatIds[row.slot]!=='n18841/i'+row.slot ||
       seat.parent!==group || json.nodes[row.node].mesh!==37 || !near(seat.position.toArray(),row.position) ||
       !near(seat.quaternion.toArray(),row.q) || !near(seat.scale.toArray(),row.s) ||
       !mesh?.isMesh || mesh.isInstancedMesh || mesh.material?.name!=='Bronze' ||
       mesh.geometry.index?.count!==942 || mesh.geometry.attributes.position?.count!==395) {
    throw Error('Driveway smoke collar changed i'+row.slot);
   }
   for (const [i,index] of row.indices.entries()) {
    const v = new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,index);
    if (mesh.geometry.index.getX(3*row.face+i)!==index || !near(v.toArray(),row.vertices[i])) {
     throw Error('Driveway smoke directed contact changed i'+row.slot);
    }
   }
  }
  const bytes = await readBufferView(COLLAR_VIEW);
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
   .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  if (digest!==COLLAR_SHA) throw Error('Driveway smoke collar checksum changed');
  if (!live()) return null;
  const steam = createSteam(T,root,() => active.delete(root));
  mounted = true;
  return steam;
 } finally {
  if (!mounted) active.delete(root);
 }
}

// Driveway N3 R1 continuous low-pressure adaptation of R38, signed identity bases and .72 displacement.
function createSteam(T,root,release) {
 const {points,geometry,material,position,fade,size} = createR38SteamDraw(T,root,'Driveway | Two projected collar plumes');
 const timings = [
  {count:38,life:1.84,delay:0,phase:0,cycle:5.1,first:3.4,period:9.4,drift:.069},
  {count:26,life:1.64,delay:.025,phase:2.9,cycle:7.3,first:7.5,period:11.2,drift:-.048},
 ];
 let count = [0,0];
 let disposed = false;
 function reset() {
  if (disposed) return;
  count = [0,0];fade.fill(0);points.visible=false;
 }
 function step(seconds) {
  if (disposed) return;
  if (!(seconds>0) || !Number.isFinite(seconds)) { reset(); return; }
  const ramp = Math.min(1,Math.max(0,(seconds-.012)/.31));
  const startup = ramp*ramp*(3-2*ramp);
  count = [0,0];
  let offset = 0;
  for (const [j,p] of timings.entries()) {
   const last = p.first+Math.floor((seconds-p.first)/p.period)*p.period;
   const triggered = seconds>=p.first && seconds-last<2.95;
   const pulse = triggered?seconds-last:(seconds+p.phase)%p.cycle;
   const pressure = .21+.78*(1-Math.exp(-8*pulse))*Math.exp(-1.36*pulse);
   const [x,y,z] = collars[j].origin;
   for (let i=0;i<p.count;i++) {
    const k = offset+i;
    const life = seconds-p.life*i/p.count-p.delay;
    if (life<=0) { fade[k]=0;continue; }
    const age = life%p.life;
    const f = age/p.life;
    const angle = 2.39996*i+Math.floor(life/p.life)*1.217;
    const reach = 1-Math.exp(-3.7*age);
    const turb = f*f*(3-2*f);
    const rad = .024*f;
    const a = turb*(.014*Math.sin(6.2*age+angle)+.007*Math.sin(13.4*age-.75*angle));
    const b = turb*(.009*Math.sin(5.5*age-angle)+.004*Math.cos(11.1*age+.54*angle));
    const c = turb*(.012*Math.cos(5.1*age+angle)+.005*Math.sin(14.2*age+angle));
    position[3*k] = x+.72*(p.drift*reach+Math.cos(angle)*rad+a);
    position[3*k+1] = y+.72*(.092*f*f+Math.sin(angle)*rad+b);
    position[3*k+2] = z+.72*(.037*reach+Math.sin(1.41*angle)*rad+c);
    fade[k] = startup*pressure*(.82+.18*Math.sin(angle*1.21+1.2))*Math.min(1,14*f)*Math.pow(1-f,1.55);
    size[k] = .014+.108*f;
    if (fade[k]>0) count[j]++;
   }
   offset += p.count;
  }
  points.visible = count[0]+count[1]>0;
  if (points.visible) for (const attr of Object.values(geometry.attributes)) attr.needsUpdate=true;
 }
 return Object.freeze({step,reset,report:()=>({perValve:[...count],slots:64}),
  dispose(){
   if (disposed) return;
   reset();disposed=true;points.removeFromParent();geometry.dispose();material.dispose();release();
  },
 });
}
