import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

// Archived default Wheel09 rotor, retargeted to the measured V5 wall-local axle.
const CLOCK_SHA = '1242ad074610d62b48d98c05380116761e4736ae2932a1f97dbc26b7823e8144';
const PIVOT = [-4.6566128730773915e-10,-.09475906565785412,.17897023260593412];
const SEAT = .00016;
const RATE = .52;
const PERIOD = 2*Math.PI/RATE;
const PARTS = [
 {id:'n516',node:607,mesh:49,view:101,vertices:1188,indices:3204,material:0,z:.17897024750709534,
  scale:[.05708271265029907,.057082727551460266,.057082727551460266],sha:'8b889f4dcb2c48a42fe6f4d127c66b7b6575b8521987d7aa5f9fd02d550c61de'},
 {id:'n517',node:608,mesh:50,view:102,vertices:97,indices:348,material:21,z:.1825973093509674,
  scale:[.014305434189736843,.014305437915027142,.014305437915027142],sha:'14beaa7972fecf9c3d6b9bbdfe63c99f24998639dcc3772580746b6fdc1960d5'},
 {id:'n518',node:609,mesh:51,view:107,vertices:1056,indices:3744,material:0,z:.17899639904499054,
  scale:[.04413795843720436,.044137969613075256,.044137969613075256],sha:'22d68b6ab75972005ed5e0007b3581708a2483cca8afb6794e7974042009e27f'},
];
const near = (a,b) => a.length===b.length && a.every((value,i) => Math.abs(value-b[i]) < 5e-8);
const leases = new WeakSet();

export async function mountGarageLeftWheel09({
 T,gltf,root,assetSHA256,clockSHA256,readBufferView,isCurrent,signal,
}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 const parser = gltf?.parser;
 if (T?.REVISION !== '158' || assetSHA256 !== R10_PIN.sha256 || clockSHA256 !== CLOCK_SHA ||
     !live() || !parser || root?.userData?.wall !== 'garage-left' || root.userData.sourceId !== 'n3960' ||
     gltf.scene.children[0] !== root || leases.has(root)) return null;
 if (typeof readBufferView !== 'function') throw Error('Wheel09 verified data reader missing');
 leases.add(root);
 let mounted = false;
 try {
  const {json} = parser;
  if (await parser.getDependency('node',4108) !== root ||
      !near(root.position.toArray(),[0,1.149999976158142,0])) throw Error('Wheel09 wall frame changed');
  const occupied = new Set((json.animations??[]).flatMap(clip => clip.channels.map(channel => channel.target.node)));
  const entries = await Promise.all(PARTS.map(async part => {
   const definition = json.nodes[part.node];
   const primitives = json.meshes[part.mesh]?.primitives;
   const primitive = primitives?.[0];
   const mesh = await parser.getDependency('node',part.node);
   if (occupied.has(part.node) || !json.nodes[4108].children.includes(part.node) ||
       definition?.mesh !== part.mesh || definition.extras?.sourceId !== part.id ||
       primitives.length !== 1 || primitive.material !== part.material ||
       primitive.extensions?.KHR_draco_mesh_compression?.bufferView !== part.view ||
       mesh.parent !== root || !mesh.isMesh || mesh.isInstancedMesh || mesh.children.length ||
       !mesh.visible || !mesh.matrixAutoUpdate || !near(mesh.position.toArray(),[0,-.09475910663604736,part.z]) ||
       !near(mesh.quaternion.toArray(),[0,0,0,1]) || !near(mesh.scale.toArray(),part.scale) ||
       mesh.geometry.attributes.position.count !== part.vertices || mesh.geometry.index?.count !== part.indices ||
       mesh.material.name !== json.materials[part.material].name) throw Error('Wheel09 receiver changed '+part.id);
   const bytes = await readBufferView(part.view);
   const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
    .map(byte => byte.toString(16).padStart(2,'0')).join('');
   if (digest !== part.sha) throw Error('Wheel09 geometry changed '+part.id);
   return {mesh,material:mesh.material,geometry:mesh.geometry};
  }));
  if (!live()) return null;
  const lease = createController(T,root,entries,() => leases.delete(root));
  mounted = true;
  return lease;
 } finally {
  if (!mounted) leases.delete(root);
 }
}

function createController(T,root,entries,release) {
 const seated = new T.Matrix4().makeTranslation(0,0,SEAT);
 const pivot = new T.Matrix4().makeTranslation(...PIVOT);
 const inverse = pivot.clone().invert();
 const turn = new T.Matrix4();
 const delta = new T.Matrix4();
 for (const part of entries) {
  part.mesh.updateMatrix();
  part.rest = part.mesh.matrix.clone();
  part.mesh.matrixAutoUpdate = false;
 }
 let closed = false;
 function sample(t) {
  if (closed || !Number.isFinite(t) || t<0) return;
  if (entries.some(({mesh,material,geometry}) => mesh.parent!==root || mesh.material!==material || mesh.geometry!==geometry)) {
   dispose();
   return;
  }
  delta.copy(seated);
  if (t !== 0) delta.multiply(pivot).multiply(turn.makeRotationZ((t%PERIOD)*RATE)).multiply(inverse);
  for (const {mesh,rest} of entries) {
   mesh.matrix.multiplyMatrices(delta,rest);
   mesh.matrixWorldNeedsUpdate = true;
  }
 }
 function dispose() {
  if (closed) return;
  closed = true;
  for (const {mesh,rest} of entries) {
   mesh.matrix.copy(rest);
   mesh.matrixAutoUpdate = true;
   mesh.matrixWorldNeedsUpdate = true;
  }
  release();
 }
 sample(0);
 return Object.freeze({sample,dispose,report:() => ({owners:PARTS.map(p=>p.id),
  axialSeat:SEAT,rateRadiansPerSecond:RATE,periodSeconds:PERIOD})});
}
