import {makeFourPlaneDepth,mountHoldoutWire,disposeHoldoutObject} from './four-plane-depth.mjs?v=r12-assets';
import {FOUR_PLANE_PROFILES} from './four-plane-profiles.mjs?v=r12-assets';

const ACTIVE = new WeakSet();
const AUTHORED_ASSET = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
  .map(value => value.toString(16).padStart(2,'0')).join('');
const need = (condition,message) => {
  if (!condition) throw Error('Authored four-plane holdout: '+message);
};

function geometryData(profile) {
  const positions = Float32Array.from(profile.positions), indices = Uint16Array.from(profile.indices);
  const perimeter = [], boundary = new Map();
  for (let i=0;i<indices.length;i+=3) {
    for (let j=0;j<3;j++) {
      const a=indices[i+j],b=indices[i+(j+1)%3],key=Math.min(a,b)*16+Math.max(a,b);
      if (boundary.has(key)) boundary.delete(key);
      else boundary.set(key,[a,b]);
    }
  }
  for (const [a,b] of boundary.values()) {
    perimeter.push(...positions.slice(3*a,3*a+3),...positions.slice(3*b,3*b+3));
  }
  return {positions,indices,perimeter:Float32Array.from(perimeter)};
}

export async function mountAuthoredWallFourPlane({
  T,gltf,root,wall,scope,signal,isCurrent,readBufferView,verifiedAssetSHA,showWire,
}) {
  const pin = FOUR_PLANE_PROFILES[wall];
  const live = () => !signal?.aborted && isCurrent();
  if (!pin || !live()) return null;
  need(verifiedAssetSHA===AUTHORED_ASSET && T.REVISION==='158' &&
    ['detached-review','camera-compositor'].includes(scope),'asset or scope changed');
  const parser = gltf.parser, json = parser.json, rootDef = json.nodes[pin.root];
  const def = json.nodes[pin.node];
  const prim = json.meshes[pin.mesh]?.primitives[0];
  need(gltf.scene.children[0]===root && gltf.scene.children.length===1 &&
    root.userData.wall===wall && root.userData.sourceId===pin.rootID &&
    parser.associations.get(root)?.nodes===pin.root && rootDef?.children.includes(pin.node) &&
    def?.extras?.sourceId===pin.sourceId && def.mesh===pin.mesh && prim?.material===4 &&
    json.materials[4]?.name==='Holdout' &&
    prim.extensions?.KHR_draco_mesh_compression?.bufferView===pin.view && !ACTIVE.has(root),
    'authored source or ownership changed');
  need(await digest(await readBufferView(pin.view))===pin.sha,'packed authored return changed');
  const source = await parser.getDependency('node',pin.node);
  need(source?.isMesh && source.parent===root && source.userData.sourceId===pin.sourceId &&
    parser.associations.get(source)?.nodes===pin.node && source.visible && source.material?.name==='Holdout',
    'authored live return changed');
  const superseded = [source];
  if (pin.oldHelper) {
    const [node,view,sha] = pin.oldHelper;
    const helper = await parser.getDependency('node',node);
    need(helper?.parent===root && helper.isMesh && helper.userData.helperRole==='steampunk.exteriorHoldout/v1' &&
      parser.associations.get(helper)?.nodes===node &&
      helper.material?.opacity===0 && helper.material?.alphaTest===.5 &&
      await digest(await readBufferView(view))===sha,'old inactive depth helper changed');
    superseded.push(helper);
  }
  if (!live()) return null;
  need(!ACTIVE.has(root),'duplicate wall depth');
  const {positions,indices,perimeter} = geometryData(pin);
  const mesh = makeFourPlaneDepth(T,positions,indices,wall==='narrow'?T.DoubleSide:T.FrontSide);
  const saved = superseded.map(draw => [draw,draw.visible]);
  let wire,disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    signal?.removeEventListener('abort',dispose);
    for (const [draw,visible] of saved) draw.visible=visible;
    disposeHoldoutObject(wire);
    disposeHoldoutObject(mesh);
    ACTIVE.delete(root);
  }
  ACTIVE.add(root);
  try {
    for (const draw of superseded) draw.visible=false;
    root.add(mesh);
    if (showWire&&scope==='detached-review') wire=mountHoldoutWire(T,root,perimeter);
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {dispose();throw error;}
  return {dispose,report:()=>({state:disposed?'disposed':'active',wall,scope,donorNode:pin.node,
    authoredTriangles:8,vertices:16,colorWrite:false,depthWrite:true,rearEndZ:pin.rearZ,
    priorDepthDrawsDisabled:superseded.length})};
}
