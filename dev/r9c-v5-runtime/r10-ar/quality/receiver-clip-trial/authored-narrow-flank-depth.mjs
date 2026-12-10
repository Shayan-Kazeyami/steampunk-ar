import {AUTHORED_GARAGE_BORDER_ASSET_SHA} from '../authored-garage-border-pins.mjs';

const PIN = Object.freeze({
  root:7731, rootID:'n4190', node:7686, source:'n4136', mesh:531, material:4,
  dracoView:636, position:2958, indices:2961,
  scale:[1.003186583518982,1.0012037754058838,1],
  dracoSHA:'129f41070398b30e1a2062697e4fefaa321deb1e0d66e2f0b0a65c71db016c6d',
  positionSHA:'921d587ea59989cf623af1d68bfbd5d3028b699e2b4c0dc381a3fc0ff91fdfd2',
  indexSHA:'e5f54b3557f7a44d47333a520eeb4749545bc0625dc7fe2a576413f2d4782e7d',
});
const DEPTH_RENDER_ORDER = -10010;
const SCOPES = new Set(['camera-compositor','detached-review']);
const ACTIVE = new WeakSet();
const STOCK = Object.freeze({state:'stock',report:()=>({state:'stock'}),dispose(){}});
const ensure = (ok,message) => {
  if (!ok) throw Error('Authored Narrow flank depth: '+message);
};
const sha256 = async bytes => Array.from(
  new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),
  b=>b.toString(16).padStart(2,'0')
).join('');
const same = (values, expected) => values?.length === expected.length && expected.every((v,i)=>values[i]===v);

/** Keep the exact outward sides' stock depth while showing camera or preview background through them. */
export async function mountAuthoredNarrowFlankDepth({
  T,gltf,wall,scope,verifiedAssetSHA,readBufferView,signal,
  isCurrent=()=>true,enabled=false,
} = {}) {
  if (enabled !== true || wall !== 'narrow' || !SCOPES.has(scope)) return STOCK;
  const live = () => !signal?.aborted && isCurrent();
  if (!live()) return STOCK;
  ensure(verifiedAssetSHA===AUTHORED_GARAGE_BORDER_ASSET_SHA &&
    T?.REVISION==='158' && typeof readBufferView==='function','asset or renderer pin changed');
  const root = gltf?.scene?.children[0];
  const parser = gltf?.parser;
  const json = parser?.json;
  const rootDef = json?.nodes?.[PIN.root];
  const node = json?.nodes?.[PIN.node];
  const mesh = json?.meshes?.[PIN.mesh];
  const primitive = mesh?.primitives?.[0];
  ensure(root && gltf.scene.children.length===1 && root.userData.wall==='narrow' &&
    root.userData.sourceId===PIN.rootID && rootDef?.extras?.sourceId===PIN.rootID &&
    rootDef.extras.wall==='narrow' && rootDef.children.includes(PIN.node) &&
    parser.associations.get(root)?.nodes===PIN.root && !ACTIVE.has(root),
    'Narrow root changed or already mounted');
  ensure(node?.extras?.sourceId===PIN.source && node.name==='NW10 | Four outer side returns' &&
    node.mesh===PIN.mesh && !node.children?.length && !node.matrix && !node.rotation &&
    !node.translation && same(node.scale,PIN.scale) && !node.extensions &&
    mesh.primitives.length===1 && primitive?.material===PIN.material && primitive?.mode===4 &&
    json.materials[PIN.material]?.name==='Holdout' && json.materials[PIN.material].doubleSided===true &&
    primitive.attributes.POSITION===PIN.position && primitive.indices===PIN.indices &&
    primitive.extensions?.KHR_draco_mesh_compression?.bufferView===PIN.dracoView &&
    json.accessors[PIN.position]?.count===16 && json.accessors[PIN.indices]?.count===24 &&
    !json.animations?.some(clip=>clip.channels.some(channel=>channel.target.node===PIN.node)),
    'outward return source definition changed');

  ensure(await sha256(await readBufferView(PIN.dracoView))===PIN.dracoSHA,'compressed geometry changed');
  if (!live()) return STOCK;
  const draw = await parser.getDependency('node',PIN.node);
  const geom = draw?.geometry;
  const position = geom?.attributes.position;
  const index = geom?.index;
  const sourceMaterial = draw?.material;
  const renderOrder = draw?.renderOrder;
  const association = parser.associations.get(draw);
  ensure(draw?.isMesh && !draw.isSkinnedMesh && !draw.isInstancedMesh && draw.parent===root && draw.visible &&
    draw.userData.sourceId===PIN.source && association?.nodes===PIN.node &&
    association.meshes===PIN.mesh && association.primitives===0 &&
    same(draw.scale.toArray(),PIN.scale) && same(draw.position.toArray(),[0,0,0]) &&
    same(draw.quaternion.toArray(),[0,0,0,1]) && !Object.keys(geom.morphAttributes).length &&
    position?.count===16 && position.itemSize===3 && position.array instanceof Float32Array &&
    !position.isInterleavedBufferAttribute && index?.count===24 && index.itemSize===1 &&
    index.array.every(i=>i>=0&&i<16) && geom.drawRange.start===0 &&
    [24,Infinity].includes(geom.drawRange.count) && !geom.groups.length,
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
  ensure(positionSHA===PIN.positionSHA && indexSHA===PIN.indexSHA,'decoded outward positions or winding changed');
  if (!live()) return STOCK;
  ensure(!ACTIVE.has(root) && draw.parent===root && draw.geometry===geom &&
    draw.material===sourceMaterial && draw.renderOrder===renderOrder,'ownership changed during admission');

  const treatment = sourceMaterial.clone();
  treatment.name = 'Narrow | authored outer flank | colorless depth';
  treatment.colorWrite = false;
  const originalCompile = sourceMaterial.onBeforeCompile;
  const sourceProgram = sourceMaterial.customProgramCacheKey();
  treatment.onBeforeCompile = function (shader,renderer) { originalCompile.call(this,shader,renderer); };
  treatment.customProgramCacheKey = () => sourceProgram;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort',dispose);
    if (draw.material===treatment) draw.material = sourceMaterial;
    if (draw.renderOrder===DEPTH_RENDER_ORDER) draw.renderOrder = renderOrder;
    treatment.dispose();
    ACTIVE.delete(root);
  }
  ACTIVE.add(root);
  try {
    draw.material = treatment;
    draw.renderOrder = DEPTH_RENDER_ORDER;
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    state:'active',dispose,
    report:()=>({state:disposed?'disposed':'active',scope,wall,
      sourceSHA256:verifiedAssetSHA,source:PIN.source,node:PIN.node,triangles:8,
      colorWrite:false,depthWrite:true,addedDraws:0}),
  });
}
