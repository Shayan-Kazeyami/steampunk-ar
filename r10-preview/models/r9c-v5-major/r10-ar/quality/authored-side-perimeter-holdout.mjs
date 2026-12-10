const ASSET_SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const PINS = Object.freeze({
  'left-side': Object.freeze({
    root:7440, rootID:'n11194', node:6974, source:'n5122', mesh:396, material:4,
    name:'Pass10 | Left Side | Four border returns | Top',
    dracoView:500, position:2135, indices:2138,
    scale:[1.000725507736206,1.0014480352401733,1],
    dracoSHA:'4d4f0fdbc03a8203ecf54cdf2048b887799790d65c26731d58b08857c4f4668d',
    positionSHA:'3b6383245707c2397fb2215b754cc047e950762c9b09399aa2ce332b914e4182',
  }),
  'right-side': Object.freeze({
    root:8466, rootID:'n16905', node:7986, source:'n11195', mesh:590, material:4,
    name:'RS | Pass 10 | four measured perimeter returns',
    dracoView:696, position:3202, indices:3205,
    scale:[1.005839228630066,1.0063574314117432,1],
    dracoSHA:'e73b7d64f486b60b36414a1331d7bbae8f5790e1504564b34d20da6a0d1a7ac9',
    positionSHA:'9ce61993bc2a2bb888729874015aec8cf3f0041c9770d338103e27f90813d7fc',
  }),
});
const INDEX_SHA = 'e5f54b3557f7a44d47333a520eeb4749545bc0625dc7fe2a576413f2d4782e7d';
const DEPTH_RENDER_ORDER = -10010;
const SCOPES = new Set(['camera-compositor','detached-review']);
const ACTIVE = new WeakSet();
const STOCK = Object.freeze({state:'stock',report:()=>({state:'stock'}),dispose(){}});
const ensure = (ok,message) => {
  if (!ok) throw Error('Authored Side perimeter holdout: '+message);
};
const sha256 = async bytes => Array.from(
  new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),
  b=>b.toString(16).padStart(2,'0')
).join('');
const same = (values, expected) => values?.length === expected.length && expected.every((v,i)=>values[i]===v);

/** Keep the exact outward sides' stock depth while showing camera or preview background through them. */
export async function mountAuthoredSidePerimeterHoldout({
  T,gltf,wall,scope,verifiedAssetSHA,readBufferView,signal,
  isCurrent=()=>true,enabled=false,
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
    'Side root changed or already mounted');
  ensure(node?.extras?.sourceId===pin.source && node.name===pin.name &&
    node.mesh===pin.mesh && !node.children?.length && !node.matrix && !node.rotation &&
    !node.translation && same(node.scale,pin.scale) && !node.extensions &&
    mesh.primitives.length===1 && primitive?.material===pin.material && primitive?.mode===4 &&
    json.materials[pin.material]?.name==='Holdout' && json.materials[pin.material].doubleSided===true &&
    primitive.attributes.POSITION===pin.position && primitive.indices===pin.indices &&
    primitive.extensions?.KHR_draco_mesh_compression?.bufferView===pin.dracoView &&
    json.accessors[pin.position]?.count===16 && json.accessors[pin.indices]?.count===24 &&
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
  ensure(positionSHA===pin.positionSHA && indexSHA===INDEX_SHA,'decoded outward positions or winding changed');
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
      sourceSHA256:verifiedAssetSHA,source:pin.source,node:pin.node,triangles:8,
      colorWrite:false,depthWrite:true,addedDraws:0}),
  });
}
