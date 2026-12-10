import {R10_PIN} from './r10-asset-pin.mjs';

// V16 source phase from packet d612966880a4803171382a106f6c79d7457b2879afd05acf445d77fd3a01b9eb.
// Current 18:18 seats use equal opposite motion about the measured V5 stock axes.
const ROOT = 5004;
const OWNER_Q = [.7071065902709961,0,0,.7071069478988647];
const SEATS = [
 {"id":"n16","node":4240,"t":[0.12083232402801514,0.36886513233184814,0.15333065390586853],"q":[0.7071065902709961,0,0,0.7071069478988647],"s":[0.16260793805122375,0.3513934910297394,0.16260789334774017],"leaf":4239,"lt":[0,0,0],"lq":[-0.70710688829422,0,0,0.7071066498756409],"ls":[1,1,1],"geom":[74,"fce5706106d145fe6ba7e3fc53f837d49e80cbf447d7957aa257683f225c7539",13923,4774]},
 {"id":"n17","node":4242,"t":[0.09937262535095215,0.33741509914398193,0.15744926035404205],"q":[0.7071065902709961,0,0,0.7071069478988647],"s":[0.09306523203849792,0.3513934910297394,0.09306520223617554],"leaf":4241,"lt":[0,0,0],"lq":[-0.70710688829422,0,0,0.7071066498756409],"ls":[1,1,1],"geom":[74,"fce5706106d145fe6ba7e3fc53f837d49e80cbf447d7957aa257683f225c7539",13923,4774]},
 {"id":"n18","node":4120,"t":[-0.30892038345336914,-0.1507522463798523,0.1745922565460205],"q":[0.4999999403953552,-0.5000000596046448,-0.4999998211860657,0.5000001788139343],"s":[0.2665245234966278,0.41296082735061646,0.2665245831012726],"leaf":4119,"lt":[-3.62962055078242e-7,-0.06601697206497192,4.76837158203125e-7],"lq":[-0.7071068286895685,-1.0048592258403219e-14,-1.2801843883777035e-14,0.7071067336835234],"ls":[0.9999998807907104,1.0000000000000089,0.4351633191108743],"geom":[74,"fce5706106d145fe6ba7e3fc53f837d49e80cbf447d7957aa257683f225c7539",13923,4774]},
 {"id":"n22","node":4248,"t":[-0.11826217174530029,0.36886513233184814,0.15333065390586853],"s":[0.16260793805122375,0.3513934910297394,0.16260789334774017],"leaf":4247,"lq":[0.70710688829422,0,0,0.7071066498756409],"ls":[-1,-1.0000001192092896,-1.0000001192092896],"geom":[74,"fce5706106d145fe6ba7e3fc53f837d49e80cbf447d7957aa257683f225c7539",13923,4774]},
 {"id":"n23","node":4250,"t":[-0.0968024730682373,0.33741509914398193,0.15744926035404205],"s":[0.09306523203849792,0.3513934910297394,0.09306520223617554],"leaf":4249,"lq":[0.70710688829422,0,0,0.7071066498756409],"ls":[-1,-1.0000001192092896,-1.0000001192092896],"geom":[74,"fce5706106d145fe6ba7e3fc53f837d49e80cbf447d7957aa257683f225c7539",13923,4774]},
];
const leased = new WeakSet();
const near = (a,b) => a?.length === b.length && a.every((v,i) => Math.abs(v-b[i]) < 2e-6);

export function sampleGarageRightRestoredGears(seconds) {
 const phase = 3.25*(1-Math.cos(.46*seconds))/2;
 const signed = Math.sin(.533*seconds);
 return {n16:-phase,n17:phase,n18:3.2*signed-3*signed*signed+1.8*signed*signed*signed,n22:phase,n23:-phase};
}

export async function mountGarageRightRestoredGears({T,gltf,root,assetSHA256,readBufferView,isCurrent,signal}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 const parser = gltf?.parser;
 if (T?.REVISION !== '158' || assetSHA256 !== R10_PIN.sha256 || !live() || !parser ||
     root?.userData?.wall !== 'garage-right' || root.userData.sourceId !== 'n470' ||
     gltf.scene.children[0] !== root || leased.has(root)) return null;
 if (typeof readBufferView !== 'function') throw Error('Missing restored gear data reader');
 leased.add(root);
 let mounted = false;
 try {
  const {json} = parser;
  const occupied = new Set((json.animations??[]).flatMap(clip => clip.channels.map(channel => channel.target.node)));
  if (await parser.getDependency('node',ROOT) !== root) throw Error('Wrong restored gear root');
  const views = new Map();
  const receivers = await Promise.all(SEATS.map(async seat => {
   const ownerDef = json.nodes[seat.node], leafDef = json.nodes[seat.leaf];
   const [owner,leaf] = await Promise.all([
    parser.getDependency('node',seat.node),parser.getDependency('node',seat.leaf),
   ]);
   const [view,sha,indexCount,positionCount] = seat.geom;
   const primitives = json.meshes[leafDef?.mesh]?.primitives;
   if (occupied.has(seat.node) || occupied.has(seat.leaf) ||
       ownerDef?.extras?.sourceId !== seat.id || leafDef?.extras?.sourceId !== seat.id+'/keeper-mesh' ||
       owner.parent !== root || owner.children.length !== 1 || leaf.parent !== owner || leaf.children.length ||
       !owner.visible || !leaf.visible || !leaf.isMesh || leaf.isInstancedMesh || !leaf.matrixAutoUpdate ||
       !near(owner.position.toArray(),seat.t) || !near(owner.quaternion.toArray(),seat.q??OWNER_Q) ||
       !near(owner.scale.toArray(),seat.s) || !near(leaf.position.toArray(),seat.lt??[0,0,0]) ||
       !near(leaf.quaternion.toArray(),seat.lq) || !near(leaf.scale.toArray(),seat.ls) ||
       leaf.geometry.attributes.position.count !== positionCount || leaf.geometry.index?.count !== indexCount ||
       primitives?.length !== 1 || primitives[0]?.extensions?.KHR_draco_mesh_compression?.bufferView !== view) {
    throw Error('Exact restored gear receiver mismatch '+seat.id);
   }
   if (!views.has(view)) views.set(view, (async () => {
    const bytes = await readBufferView(view);
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
     .map(byte => byte.toString(16).padStart(2,'0')).join('');
    if (digest !== sha) throw Error('Restored gear geometry changed '+seat.id);
   })());
   await views.get(view);
   return {seat,owner,leaf};
  }));
  if (!live()) return null;
  const handle = createController(T,receivers,() => leased.delete(root));
  mounted = true;
  return handle;
 } finally {
  if (!mounted) leased.delete(root);
 }
}

function createController(T,receivers,release) {
 const draws = receivers.map(({seat,owner,leaf}) => {
  owner.updateMatrix();
  leaf.updateMatrix();
  const rest = leaf.matrix.clone();
  // Both matrices are local to the anchored wall, so tracking changes do not change the gear axis.
  return {id:seat.id,leaf,rest,center:new T.Vector3().fromArray(seat.t),
   toOwner:owner.matrix.clone().invert(),fromDraw:owner.matrix.clone().multiply(rest)};
 });
 const rotation = new T.Matrix4(),offset = new T.Vector3(),rotated = new T.Vector3();
 let closed = false;
 function reset() {
  if (closed) return;
  for (const draw of draws) {
   draw.leaf.matrix.copy(draw.rest);
   draw.leaf.matrixAutoUpdate = true;
   draw.leaf.matrixWorldNeedsUpdate = true;
  }
 }
 return Object.freeze({
  owners:Object.freeze(draws.map(draw => draw.id)),
  reset,
  apply(seconds) {
   if (closed) return;
   if (!(seconds > 0) || !Number.isFinite(seconds)) { reset(); return; }
   const degrees = sampleGarageRightRestoredGears(seconds);
   for (const draw of draws) {
    rotation.makeRotationZ(T.MathUtils.degToRad(degrees[draw.id]));
    rotation.setPosition(offset.copy(draw.center).sub(rotated.copy(draw.center).applyMatrix4(rotation)));
    draw.leaf.matrixAutoUpdate = false;
    draw.leaf.matrix.multiplyMatrices(draw.toOwner,rotation).multiply(draw.fromDraw);
    draw.leaf.matrixWorldNeedsUpdate = true;
   }
  },
  dispose() {
   if (closed) return;
   reset();
   closed = true;
   release();
  },
 });
}
