import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

const GEARS = {
 'garage-right':{root:'n470',draws:[[4251,'n4',2,16503,true],[4110,'n6',32,13923,true],
  [4239,'n16',32,13923,true],[4241,'n17',32,13923,true],[4119,'n18',32,13923,true],
  [4247,'n22',32,13923,true],[4249,'n23',32,13923,true],[4123,'n25',32,13923,true]]},
 'left-side':{root:'n11194',draws:[[6765,'n5127',31,12282],[6766,'n5128',31,12282],
  [6768,'n5130',31,12282],[6780,'n5143',32,13923],[6785,'n5150',33,18159]]},
 house:{root:'n5118',draws:[[5005,'n4218',31,12282,true],[5007,'n4219',31,12282,true],
  [5009,'n4220',32,13923,true],[5011,'n4221',32,13923,true],[5013,'n4222',32,13923,true],[5015,'n5117',33,18159]]},
};
const COLOR = [.14793935418128967,.07257438451051712,.01467742957174778,1];
const leases = new WeakSet();

export async function mountGearBronzeResponse({T,gltf,root,wall,assetSHA256,isCurrent,signal}) {
 const live = () => isCurrent?.() && !signal?.aborted;
 const scope = GEARS[wall];
 if (T?.REVISION!=='158'||assetSHA256!==R10_PIN.sha256||!live()||!scope||
     root?.userData?.sourceId!==scope.root||root.userData.wall!==wall||
     gltf?.scene.children[0]!==root||leases.has(root)) return null;
 leases.add(root);
 let mounted = false;
 const materials = new Map();
 try {
  const {parser} = gltf;
  const {json} = parser;
  const raw = json.materials[0];
  const pbr = raw?.pbrMetallicRoughness;
  if (raw?.name!=='Bronze'||pbr?.metallicFactor!==.5||pbr.roughnessFactor!==.5||
      pbr.baseColorFactor.some((v,i)=>v!==COLOR[i])) throw Error('Source bronze material changed');
  const slots = await Promise.all(scope.draws.map(async ([node,id,index,indices,keeper]) => {
   const obj = await parser.getDependency('node',node);
   const definition = json.nodes[node];
   const material = obj.material;
   const inRoot=keeper?obj.parent?.parent===root&&obj.parent.userData.sourceId===id:obj.parent===root;
   if (definition?.mesh!==index||definition.extras?.sourceId!==(keeper?id+'/keeper-mesh':id)||
       json.meshes[index]?.primitives[0]?.material!==0||!inRoot||!obj.isMesh||obj.isInstancedMesh||
       obj.geometry.index?.count!==indices||material?.name!=='Bronze'||
       material.metalness!==.5||material.roughness!==.5||material.aoMap||material.map||
       material.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
       !material.color.toArray().every((v,i)=>Math.abs(v-COLOR[i])<1e-8)) {
    throw Error('Bronze gear trial receiver changed '+id);
   }
   return {obj,material};
  }));
  if (!live()) return null;
  for (const {obj,material} of slots) {
   if (!materials.has(material)) {
    const clone = material.clone();
    clone.metalness = .60;
    clone.roughness = .58;
    materials.set(material,clone);
   }
   obj.material = materials.get(material);
  }
  mounted = true;
  let disposed = false;
  return Object.freeze({
   report:()=>({wall,owners:scope.draws.map(([,id])=>id),metalness:.60,roughness:.58}),
   dispose() {
    if (disposed) return;
    disposed = true;
    for (const {obj,material} of slots) if (obj.material===materials.get(material)) obj.material=material;
    for (const clone of materials.values()) clone.dispose();
    leases.delete(root);
   },
  });
 } finally {
  if (!mounted) {
   leases.delete(root);
   for (const material of materials.values()) material.dispose();
  }
 }
}
