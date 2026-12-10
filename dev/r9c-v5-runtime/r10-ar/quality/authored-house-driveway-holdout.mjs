import {extendAuthoredRearHoldout} from './rear-holdout-extension.mjs';

const ASSET_SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const PINS = Object.freeze({
  driveway:Object.freeze({
    root:577, rootID:'n18656', node:12, source:'n18667', mesh:5, material:4,
    name:'DW10 | Four perimeter returns', vertexCount:16, indexCount:24,
    dracoView:10, position:29, indices:32,
    scale:[1.0006446838378906,1.0012977123260498,1],
    dracoSHA:'5a64a8efaac0721c32829dab60a2e38fe2407cdc3a257e71d186a9ce50fb905a',
    positionSHA:'aef96f075bd570467ca184d53e2326a66e16811f4b57d3dd25f3f1a70ede72f7',
    indexSHA:'e5f54b3557f7a44d47333a520eeb4749545bc0625dc7fe2a576413f2d4782e7d',
  }),
  house:Object.freeze({
    root:6750, rootID:'n5118', node:6747, source:'n4217', mesh:374, material:4,
    name:'HS10 | Four perimeter returns', vertexCount:32, indexCount:48,
    dracoView:467, position:2003, indices:2006,
    scale:[1,1,1], unitScaleInDefinition:true,
    dracoSHA:'751d5c49bc40aca57aa19c1ace67355780a566afd010e3d56b46d4de60b626f7',
    positionSHA:'d4d56390b866b286bc53adc73830187e0696d6bc5da562cdf1c8b3a04471ef97',
    indexSHA:'e8c9cad0bd9086b6fb8f6e72e0e82f25a2fb3c4a7caa2ab3f57f2ca8ded58c2c',
  }),
});
const DEPTH_RENDER_ORDER = -10010;
const SCOPES = new Set(['camera-compositor','detached-review']);
const ACTIVE = new WeakSet();
const STOCK = Object.freeze({state:'stock',report:()=>({state:'stock'}),dispose(){}});
const ensure = (ok,message) => {
  if (!ok) throw Error('Authored Driveway/House perimeter holdout: '+message);
};
const sha256 = async bytes => Array.from(
  new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),
  b=>b.toString(16).padStart(2,'0')
).join('');
const same = (values, expected) => values?.length === expected.length && expected.every((v,i)=>values[i]===v);

/** Keep the exact outward sides' stock depth while showing camera or preview background through them. */
export async function mountAuthoredHouseDrivewayHoldout({
  T,gltf,wall,scope,verifiedAssetSHA,readBufferView,signal,
  isCurrent=()=>true,enabled=false,extendRear=false,
} = {}) {
  if (enabled !== true || !Object.hasOwn(PINS,wall) || !SCOPES.has(scope)) return STOCK;
  const pin = PINS[wall];
  const live = () => !signal?.aborted && isCurrent();
  if (!live()) return STOCK;
  ensure(verifiedAssetSHA===ASSET_SHA &&
    T?.REVISION==='158' && typeof readBufferView==='function','asset or renderer pin changed');
  const root = gltf?.scene?.children[0];
  const parser = gltf?.parser;
  const json = parser?.json;
  const rootDef = json?.nodes?.[pin.root];
  const node = json?.nodes?.[pin.node];
  const mesh = json?.meshes?.[pin.mesh];
  const primitive = mesh?.primitives?.[0];
  ensure(root && gltf.scene.children.length===1 && root.userData.wall===wall &&
    root.userData.sourceId===pin.rootID && rootDef?.extras?.sourceId===pin.rootID &&
    rootDef.extras.wall===wall && rootDef.children.includes(pin.node) &&
    parser.associations.get(root)?.nodes===pin.root && !ACTIVE.has(root),
    'wall root changed or already mounted');
  ensure(node?.extras?.sourceId===pin.source && node.name===pin.name &&
    node.mesh===pin.mesh && !node.children?.length && !node.matrix && !node.rotation &&
    !node.translation && (pin.unitScaleInDefinition ? node.scale===undefined : same(node.scale,pin.scale)) && !node.extensions &&
    mesh.primitives.length===1 && primitive?.material===pin.material && primitive?.mode===4 &&
    json.materials[pin.material]?.name==='Holdout' && json.materials[pin.material].doubleSided===true &&
    primitive.attributes.POSITION===pin.position && primitive.indices===pin.indices &&
    primitive.extensions?.KHR_draco_mesh_compression?.bufferView===pin.dracoView &&
    json.accessors[pin.position]?.count===pin.vertexCount && json.accessors[pin.indices]?.count===pin.indexCount &&
    !json.animations?.some(clip=>clip.channels.some(channel=>channel.target.node===pin.node)),
    'outward return source definition changed');

  ensure(await sha256(await readBufferView(pin.dracoView))===pin.dracoSHA,'compressed geometry changed');
  if (!live()) return STOCK;
  const draw = await parser.getDependency('node',pin.node);
  const geom = draw?.geometry;
  const position = geom?.attributes.position;
  const index = geom?.index;
  const sourceMaterial = draw?.material;
  const renderOrder = draw?.renderOrder;
  const association = parser.associations.get(draw);
  ensure(draw?.isMesh && !draw.isSkinnedMesh && !draw.isInstancedMesh && draw.parent===root && draw.visible &&
    draw.userData.sourceId===pin.source && association?.nodes===pin.node &&
    association.meshes===pin.mesh && association.primitives===0 &&
    same(draw.scale.toArray(),pin.scale) && same(draw.position.toArray(),[0,0,0]) &&
    same(draw.quaternion.toArray(),[0,0,0,1]) && !Object.keys(geom.morphAttributes).length &&
    position?.count===pin.vertexCount && position.itemSize===3 && position.array instanceof Float32Array &&
    !position.isInterleavedBufferAttribute && index?.count===pin.indexCount && index.itemSize===1 &&
    index.array.every(i=>i>=0&&i<pin.vertexCount) && geom.drawRange.start===0 &&
    [pin.indexCount,Infinity].includes(geom.drawRange.count) && !geom.groups.length,
    'live outward return geometry or binding changed');
  ensure(sourceMaterial?.isMeshStandardMaterial && sourceMaterial.name==='Holdout' &&
    sourceMaterial.side===T.DoubleSide && sourceMaterial.transparent===false &&
    sourceMaterial.opacity===1 && sourceMaterial.alphaTest===0 &&
    sourceMaterial.colorWrite && sourceMaterial.depthWrite && sourceMaterial.depthTest &&
    sourceMaterial.depthFunc===T.LessEqualDepth && !sourceMaterial.polygonOffset &&
    !sourceMaterial.stencilWrite && !draw.customDepthMaterial && !draw.customDistanceMaterial,
    'stock material depth contract changed');

  const [positionSHA,indexSHA] = await Promise.all([
    sha256(position.array),sha256(Uint16Array.from(index.array)),
  ]);
  ensure(positionSHA===pin.positionSHA && indexSHA===pin.indexSHA,'decoded outward positions or winding changed');
  if (!live()) return STOCK;
  ensure(!ACTIVE.has(root) && draw.parent===root && draw.geometry===geom &&
    draw.material===sourceMaterial && draw.renderOrder===renderOrder,'ownership changed during admission');

  const treatment = sourceMaterial.clone();
  treatment.name = wall+' | authored perimeter | colorless depth';
  treatment.colorWrite = false;
  const originalCompile = sourceMaterial.onBeforeCompile;
  const sourceProgram = sourceMaterial.customProgramCacheKey();
  treatment.onBeforeCompile = function (shader,renderer) { originalCompile.call(this,shader,renderer); };
  treatment.customProgramCacheKey = () => sourceProgram;
  let rear=null;
  try {
    if (extendRear) rear=extendAuthoredRearHoldout(T,geom,wall);
  } catch (error) {
    treatment.dispose();
    throw error;
  }
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort',dispose);
    if (rear && draw.geometry===rear.geometry) draw.geometry=geom;
    if (draw.material===treatment) draw.material = sourceMaterial;
    if (draw.renderOrder===DEPTH_RENDER_ORDER) draw.renderOrder = renderOrder;
    treatment.dispose();
    rear?.geometry.dispose();
    ACTIVE.delete(root);
  }
  ACTIVE.add(root);
  try {
    draw.material = treatment;
    if (rear) draw.geometry=rear.geometry;
    draw.renderOrder = DEPTH_RENDER_ORDER;
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    state:'active',dispose,
    report:()=>({state:disposed?'disposed':'active',scope,wall,
      sourceSHA256:verifiedAssetSHA,source:pin.source,node:pin.node,triangles:pin.indexCount/3,
      colorWrite:false,depthWrite:true,addedDraws:0,
      rear:rear?{sourceZ:rear.sourceRearZ,targetZ:rear.extendedRearZ,addedTriangles:rear.addedTriangles}:null}),
  });
}
