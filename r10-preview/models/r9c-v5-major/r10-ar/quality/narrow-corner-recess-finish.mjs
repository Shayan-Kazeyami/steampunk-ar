const SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const ROOT = 7731;
const STOCK_SLOT = 0;
const IRON_SLOT = 14;
const IRON_NAME = 'V15 | Perimeter Dark Metal';
const POS_SHA = 'aad94f7bff7af2288d7655c2236374c1ffbf4842f6b1fddeffb3ba4baa74ec04';
const IDX_SHA = '5887cb8b684ff55ebc77d7314dc47387ad04bd7094c409abc13db99fd9f23fc5';
const FIELD_START = 126 * 3;
const FIELD_COUNT = 8 * 3;
const TRIANGLE_COUNT = 155;
const INDEX_COUNT = TRIANGLE_COUNT * 3;
const VERTEX_COUNT = 465;
const PALETTE = [0.017292000353336334,0.010329999960958958,0.006808000151067972,1];
const METALNESS = 0.7799999713897705;
const ROUGHNESS = 0.6800000071525574;
const TARGETS = [
  {node:7716,mesh:559,source:'n4179',pos:3045,view:664,sha:'83f1ea69b1e82d191b3973065347c33679de03ca7b6b1a9bcee30129c6c8677e'},
  {node:7720,mesh:561,source:'n4182',pos:3059,view:666,sha:'8595b468bf3548123759c8f97fb8ebdeeb3a00ed2782e662234dd903e1e0b567'},
  {node:7724,mesh:563,source:'n4185',pos:3071,view:668,sha:'dce101bcc5c0c3f4ca27f8c00ec3452287f94013b7f9a40d222670c0460c7208'},
  {node:7728,mesh:565,source:'n4188',pos:3083,view:670,sha:'cb30c08a49b6bcbd03e050f2ba5d67b22d4a6d6f45a174328a8ff16e10c82238'},
];
const SCOPES = new Set(['camera-compositor','detached-review']);
const ACTIVE = new WeakSet();
const STOCK = Object.freeze({state:'stock',report:()=>({state:'stock'}),dispose(){}});
const ensure = (ok,message) => {
  if (!ok) throw Error('Narrow authored corner recess: ' + message);
};
const same = (a,b) => a?.length===b.length && b.every((x,i)=>x===a[i]);
const sha = async bytes => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),
  b=>b.toString(16).padStart(2,'0')).join('');

function reorganizeIndices(T, stock) {
  // Preserve the original triangle order within each material. Only the index
  // order used for these four draws changes; vertex, normal and UV data are shared.
  const original = Uint16Array.from(stock.index.array);
  const end = FIELD_START + FIELD_COUNT;
  const indices = new Uint16Array(INDEX_COUNT);
  indices.set(original.subarray(0,FIELD_START));
  indices.set(original.subarray(end),FIELD_START);
  indices.set(original.subarray(FIELD_START,end),INDEX_COUNT-FIELD_COUNT);

  const out = new T.BufferGeometry();
  for (const [name,attribute] of Object.entries(stock.attributes)) out.setAttribute(name,attribute);
  out.setIndex(new T.BufferAttribute(indices,1));
  out.boundingBox = stock.boundingBox;
  out.boundingSphere = stock.boundingSphere;
  out.addGroup(0,INDEX_COUNT-FIELD_COUNT,0);
  out.addGroup(INDEX_COUNT-FIELD_COUNT,FIELD_COUNT,1);
  return out;
}

async function receiver({pin,parser,root,rootDefinition,readBufferView}) {
  const json = parser.json;
  const definition = json.nodes[pin.node];
  const primitives = json.meshes[pin.mesh]?.primitives;
  const p = primitives?.[0];
  ensure(definition?.extras?.sourceId===pin.source && definition.mesh===pin.mesh &&
    rootDefinition.children.includes(pin.node) && !definition.children?.length &&
    json.nodes.filter(n=>n.mesh===pin.mesh).length===1 &&
    primitives.length===1 && p?.mode===4 && p.material===STOCK_SLOT &&
    json.materials[STOCK_SLOT]?.name==='Bronze' && p.attributes.POSITION===pin.pos &&
    p.indices===3051 && p.extensions?.KHR_draco_mesh_compression?.bufferView===pin.view &&
    json.accessors[pin.pos]?.count===VERTEX_COUNT && json.accessors[p.indices]?.count===INDEX_COUNT &&
    !json.animations?.some(a=>a.channels.some(c=>c.target.node===pin.node)),
    'source casing definition changed for '+pin.source);
  ensure(await sha(await readBufferView(pin.view))===pin.sha,'compressed seat geometry changed for '+pin.source);
  const draw = await parser.getDependency('node',pin.node);
  const stock = draw?.geometry;
  const position = stock?.attributes.position;
  const index = stock?.index;
  const material = draw?.material;
  const mapping = parser.associations.get(draw);
  ensure(draw?.isMesh && !draw.isSkinnedMesh && !draw.isInstancedMesh && draw.visible && draw.parent===root &&
    !draw.children.length && draw.userData.sourceId===pin.source && mapping?.nodes===pin.node &&
    mapping.meshes===pin.mesh && mapping.primitives===0 && position?.itemSize===3 &&
    position.count===VERTEX_COUNT && position.array instanceof Float32Array &&
    !position.isInterleavedBufferAttribute && index?.itemSize===1 && index.count===INDEX_COUNT &&
    index.array.every(i=>i>=0&&i<VERTEX_COUNT) && !stock.groups.length &&
    stock.drawRange.start===0 && [Infinity,INDEX_COUNT].includes(stock.drawRange.count) &&
    !Object.keys(stock.morphAttributes).length &&
    material?.isMeshStandardMaterial && material.name==='Bronze' &&
    material.transparent===false && material.depthWrite && material.depthTest,
    'live plate mesh or bronze changed for '+pin.source);
  const [pHash,iHash] = await Promise.all([sha(position.array),sha(Uint16Array.from(index.array))]);
  ensure(pHash===POS_SHA && iHash===IDX_SHA,'decoded plate topology or winding changed for '+pin.source);
  return {pin,draw,stock,material};
}

/** Restore the dark flat fields of the four Narrow corner casings. */
export async function mountNarrowCornerRecessFinish({
  T,gltf,wall,scope,verifiedAssetSHA,readBufferView,signal,
  isCurrent=()=>true,enabled=false,
} = {}) {
  if (enabled!==true || wall!=='narrow' || !SCOPES.has(scope)) return STOCK;
  const live=()=>!signal?.aborted && isCurrent();
  if (!live()) return STOCK;
  ensure(verifiedAssetSHA===SHA && T?.REVISION==='158' && typeof readBufferView==='function',
    'bare asset or renderer pin changed');
  const root=gltf?.scene?.children[0];
  const parser=gltf?.parser;
  const rootDefinition=parser?.json?.nodes?.[ROOT];
  ensure(root && gltf.scene.children.length===1 &&
    root.userData.wall==='narrow' && root.userData.sourceId==='n4190' &&
    rootDefinition?.extras?.sourceId==='n4190' && rootDefinition.extras.wall==='narrow' &&
    parser.associations.get(root)?.nodes===ROOT && !ACTIVE.has(root),
    'Narrow root pin changed or a finish is already mounted');
  const ironDef=parser.json.materials[IRON_SLOT];
  const pbr=ironDef?.pbrMetallicRoughness;
  ensure(ironDef?.name===IRON_NAME && ironDef.doubleSided===true &&
    same(pbr?.baseColorFactor,PALETTE) && pbr.metallicFactor===METALNESS &&
    pbr.roughnessFactor===ROUGHNESS,'authored dark iron palette changed');

  const [ironSource,rows]=await Promise.all([
    parser.getDependency('material',IRON_SLOT),
    Promise.all(TARGETS.map(pin=>receiver({pin,parser,root,rootDefinition,readBufferView}))),
  ]);
  if (!live()) return STOCK;
  ensure(!ACTIVE.has(root) && gltf.scene.children[0]===root &&
    rows.every(row=>row.draw.parent===root && row.draw.geometry===row.stock && row.draw.material===row.material),
    'wall or primitive changed during admission');
  ensure(ironSource?.isMeshStandardMaterial && ironSource.name===IRON_NAME &&
    same(ironSource.color.toArray(),PALETTE.slice(0,3)) && ironSource.roughness===ROUGHNESS &&
    ironSource.metalness===METALNESS && ironSource.side===T.DoubleSide &&
    ironSource.transparent===false && ironSource.depthTest && ironSource.depthWrite,
    'live dark iron palette changed');

  const iron=ironSource.clone();
  iron.name='Narrow | source dark iron corner fields';
  let disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    signal?.removeEventListener('abort',dispose);
    for (const row of rows) {
      if (row.replacement && row.draw.geometry===row.replacement) row.draw.geometry=row.stock;
      if (row.combo && row.draw.material===row.combo) row.draw.material=row.material;
      row.replacement?.dispose();
    }
    iron.dispose();
    ACTIVE.delete(root);
  }

  ACTIVE.add(root);
  try {
    for (const row of rows) {
      row.replacement=reorganizeIndices(T,row.stock);
      row.combo=[row.material,iron];
      row.draw.geometry=row.replacement;
      row.draw.material=row.combo;
    }
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    state:'active',dispose,
    report:()=>({state:disposed?'disposed':'active',scope,wall,sourceSHA256:SHA,
      drawNodes:TARGETS.map(pin=>pin.node),recoloredTriangles:32,additionalDraws:4,
      addedIndexBytes:4*INDEX_COUNT*2,palette:IRON_NAME}),
  });
}
