import {GLTFLoader} from '../../v17/vendor/GLTFLoader.js';
import {R10_PIN,r12Asset} from '../r10-asset-pin.mjs?v=r12-assets';

const BASE='e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const CLOCK=Object.freeze({
  url:r12Asset('shared-garage-clock.glb'),
  sha:'1242ad074610d62b48d98c05380116761e4736ae2932a1f97dbc26b7823e8144',
  bytes:206884,
  triangles:2826,
});
const OWNER=Symbol('R10 Shared Garage Clock');
const SEATS={"garage-left":{"root":"n3960","case":{"node":623,"id":"n531","parent":782,"tris":2490,"view":120,"sha256":"8c373ef5c970ba8d8eb20b1534a433986f03ccba7ce81360f1d19701ad2f740a","rest":{"translation":[6.984919309616089e-10,-0.09230706095695496,-1.138892002927605e-07],"rotation":[1.7763568394002505e-15,0.0,-2.0816682952492678e-17,1.0],"scale":[0.9999999403953552,1.0,0.9999999403953552]}},"dial":{"node":634,"id":"n540","parent":782,"tris":446,"view":127,"sha256":"4788749b318f8f7c61a672da50012a6ede85efe01525c66ff07dc30f85372d33","rest":{"translation":[6.984919309616089e-10,-0.09187901020050049,-1.1392603482818231e-07],"rotation":[1.7763568394002505e-15,0.0,-2.0816682952492678e-17,1.0],"scale":[0.9999999403953552,1.0,0.9999999403953552]}},"position":[4.746127592211528e-11,-0.09475891515356474,0.16789510816956033]},"garage-right":{"root":"n470","case":{"node":4173,"id":"n297","parent":4213,"tris":6780,"view":315,"sha256":"5313050ca2e53c7f8ff89b264fa524851a898aa7bb9cd7186709a35d0b555fe0","rest":{"translation":[0.0,-0.03338276594877243,-4.954374333010492e-08],"rotation":[-2.4868997445669502e-14,0.0,0.0,1.0],"scale":[0.9999998807907104,0.9999999403953552,1.0]}},"dial":{"node":4211,"id":"n333","parent":4213,"tris":446,"view":344,"sha256":"b8cc92e2749af0c1b6e692263a3d057f29b1f124b2f254695249d60f256417f5","rest":{"translation":[0.0,-0.032275453209877014,-4.783534279795276e-08],"rotation":[-2.4868997445669502e-14,0.0,0.0,1.0],"scale":[0.9999998807907104,0.9999999403953552,1.0]}},"position":[0.0,-0.09475900019395571,0.16795368719228088]}};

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

async function stockPart(gltf,root,pin,readBufferView) {
  const parser=gltf.parser;
  const manifest=parser.json.nodes[pin.node];
  const mesh=parser.json.meshes[manifest?.mesh];
  check(manifest?.extras?.sourceId===pin.id && mesh?.primitives.length===1 &&
    parser.json.accessors[mesh.primitives[0].indices].count===3*pin.tris,
  'original '+pin.id+' geometry changed');
  const primitive=mesh.primitives[0];
  check(parser.json.nodes[pin.parent]?.children?.includes(pin.node)&&
    primitive.extensions?.KHR_draco_mesh_compression?.bufferView===pin.view,
    'original '+pin.id+' parent or packed view changed');
  const target=await parser.getDependency('node',pin.node);
  const near=(current,expected)=>current.every((v,i)=>Math.abs(v-expected[i])<2e-6);
  check(near(target.position.toArray(),pin.rest.translation)&&near(target.quaternion.toArray(),pin.rest.rotation)&&
    near(target.scale.toArray(),pin.rest.scale),'original '+pin.id+' fitted pose changed');
  const packed=await readBufferView(pin.view);
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',packed));
  check(Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')===pin.sha256,
    'original '+pin.id+' packed geometry changed');
  check(target?.isMesh&&target.visible&&target.children.length===0&&target.geometry.index.count===3*pin.tris,
    'original '+pin.id+' is no longer a visible static receiver');
  let ancestor=target.parent;
  while(ancestor&&ancestor!==root) ancestor=ancestor.parent;
  check(ancestor===root,'original '+pin.id+' left the garage root');
  return target;
}

export async function mountSharedGarageClock({T,gltf,root,wall,signal,isCurrent,readBufferView}) {
  const seat=SEATS[wall];
  if(!seat)return null;
  check(R10_PIN.sha256===BASE&&T.REVISION==='158'&&root===gltf.scene.children[0]&&
    root.userData.wall===wall&&root.userData.sourceId===seat.root&&!root[OWNER],
  'wall admission or ownership changed');
  const valid=()=>!signal?.aborted&&isCurrent();
  if(!valid())return null;
  const [oldCase,oldDial,bytes]=await Promise.all([
    stockPart(gltf,root,seat.case,readBufferView),stockPart(gltf,root,seat.dial,readBufferView),materializedBytes(signal),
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
    replacement.position.fromArray(seat.position);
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

