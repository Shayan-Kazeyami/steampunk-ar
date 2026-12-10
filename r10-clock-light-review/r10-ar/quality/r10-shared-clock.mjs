import {GLTFLoader} from '../../v17/vendor/GLTFLoader.js';
import {R10_PIN} from '../r10-asset-pin.mjs';

const BASE='0547e57951f6f8b0cc4f88b50133c28e32431ed336b6ac0034a5d3ea9f4a7b5d';
const CLOCK=Object.freeze({
  url:new URL('./shared-garage-clock.glb',import.meta.url),
  sha:'e672fd01aa2791ce05d4b3dd6b5ec5764aabc443de93e9cbd50a790c7686f8fe',
  bytes:175032,
  triangles:2826,
});
const OWNER=Symbol('R10 Shared Garage Clock');
const SEATS={
  'garage-left': {root:'n3960',case:{node:623,id:'n531',tris:2490},dial:{node:634,id:'n540',tris:446}},
  'garage-right': {root:'n470',case:{node:4173,id:'n297',tris:6780},dial:{node:4211,id:'n333',tris:446}},
};

const check=(ok,msg)=>{if(!ok)throw new Error('Shared garage clock: '+msg);};
let verifiedBytes;

async function materializedBytes(signal) {
  if(verifiedBytes) return verifiedBytes;
  const response=await fetch(CLOCK.url,{signal,credentials:'same-origin',redirect:'error'});
  check(response.ok,'asset unavailable');
  const raw=await response.arrayBuffer();
  check(raw.byteLength===CLOCK.bytes,'asset length changed');
  const digest=await crypto.subtle.digest('SHA-256',raw);
  check(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===CLOCK.sha,
    'asset did not match the accepted bake');
  signal?.throwIfAborted();
  verifiedBytes=raw;
  return verifiedBytes;
}

function disposeModel(group) {
  const geometry=new Set(),materials=new Set(),textures=new Set(),images=new Set();
  group?.traverse(node=>{
    if(node.geometry) geometry.add(node.geometry);
    const material=node.material;
    if(material) {
      materials.add(material);
      for(const item of Object.values(material)) if(item?.isTexture) textures.add(item);
    }
  });
  for(const item of geometry) item.dispose();
  for(const item of materials) item.dispose();
  for(const texture of textures) {
    if(texture.image?.close) images.add(texture.image);
    texture.dispose();
  }
  for(const item of images) item.close();
}

async function stockPart(gltf,root,pin) {
  const parser=gltf.parser;
  const manifest=parser.json.nodes[pin.node];
  const mesh=parser.json.meshes[manifest?.mesh];
  check(manifest?.extras?.sourceId===pin.id && mesh?.primitives.length===1 &&
    parser.json.accessors[mesh.primitives[0].indices].count===3*pin.tris,
  'original '+pin.id+' geometry changed');
  const target=await parser.getDependency('node',pin.node);
  check(target?.isMesh&&target.visible&&target.children.length===0&&target.geometry.index.count===3*pin.tris,
    'original '+pin.id+' is no longer a visible static receiver');
  let ancestor=target.parent;
  while(ancestor&&ancestor!==root) ancestor=ancestor.parent;
  check(ancestor===root,'original '+pin.id+' left the garage root');
  return target;
}

export async function mountSharedGarageClock({T,gltf,root,wall,signal,isCurrent}) {
  const seat=SEATS[wall];
  if(!seat)return null;
  check(R10_PIN.sha256===BASE&&T.REVISION==='158'&&root===gltf.scene.children[0]&&
    root.userData.wall===wall&&root.userData.sourceId===seat.root&&!root[OWNER],
  'wall admission or ownership changed');
  const valid=()=>!signal?.aborted&&isCurrent();
  if(!valid())return null;
  const [oldCase,oldDial,bytes]=await Promise.all([
    stockPart(gltf,root,seat.case),stockPart(gltf,root,seat.dial),materializedBytes(signal),
  ]);
  if(!valid())return null;
  const manager=new T.LoadingManager();
  manager.setURLModifier(url=>{
    check(url.startsWith('blob:')||url.startsWith('data:'),'unpacked texture URL');
    return url;
  });
  const result=await new GLTFLoader(manager).parseAsync(bytes,CLOCK.url.href);
  const replacement=result.scene;
  let committed=false;
  try {
    if(!valid())return null;
    const [casing,dial]=replacement.children;
    check(replacement.children.length===2&&casing?.userData.sourceId==='r10-shared-clock/bronze-case'&&
      dial?.userData.sourceId==='r10-shared-clock/ivory-dial'&&
      casing.geometry.index.count===7470&&dial.geometry.index.count===1008,
    'unexpected shared assembly');
    for(const [mesh,strength] of [[casing,.42],[dial,.46]]){
      const map=mesh.material.aoMap;
      check(map?.isTexture&&map.colorSpace===T.NoColorSpace&&map.channel===0&&
        Math.abs(mesh.material.aoMapIntensity-strength)<1e-5&&mesh.geometry.attributes.uv,
      'missing or incorrectly encoded AO map');
    }

    // This datum is in wall-local metres. Retain the distinct original dial depths.
    replacement.name='Shared optimized garage clock with baked AO';
    replacement.position.set(0,-.094759,.21375270);
    if(wall==='garage-right'){
      casing.scale.set(.99951,.99951,1);
      casing.position.set(0,-.0000015,-.00000902);
      dial.position.z=.00153810;
    }
    root[OWNER]=replacement;
    root.add(replacement);
    oldCase.visible=false;
    oldDial.visible=false;
    committed=true;
    let disposed=false;
    return Object.freeze({
      report:()=>({
        sha256:CLOCK.sha,bytes:CLOCK.bytes,oldCaseAndDial:seat.case.tris+seat.dial.tris,
        sharedCaseAndDial:CLOCK.triangles,dialDepthOffsetMetres:dial.position.z,
        ao:[{width:casing.material.aoMap.image.width,strength:casing.material.aoMapIntensity},
            {width:dial.material.aoMap.image.width,strength:dial.material.aoMapIntensity}],
      }),
      dispose() {
        if(disposed)return;
        disposed=true;
        if(root[OWNER]===replacement){
          delete root[OWNER];
          oldCase.visible=true;
          oldDial.visible=true;
        }
        replacement.removeFromParent();
        disposeModel(replacement);
      },
    });
  } finally {
    if(!committed)disposeModel(replacement);
  }
}

