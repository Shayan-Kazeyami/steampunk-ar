/** Camera-off Garage Right dial material trial for the exact R10 source receiver. */
export const R10_GARAGE_RIGHT_DIAL = Object.freeze({
  sha256: '0547e57951f6f8b0cc4f88b50133c28e32431ed336b6ac0034a5d3ea9f4a7b5d',
  wallNode: 5004,
  dialNode: 4211,
  dialMesh: 270,
  numeralNode: 4212,
  numeralMesh: 232,
  dialMaterial: 22,
  numeralMaterial: 29,
  dracoView: 344,
  dracoSHA: 'b8cc92e2749af0c1b6e692263a3d057f29b1f124b2f254695249d60f256417f5',
});

function requireIdentity(condition, detail) {
  if (!condition) throw new Error(`R10 Garage Right clock ivory: ${detail}`);
}

function isDescendant(object, ancestor) {
  for (let parent = object?.parent; parent; parent = parent.parent) {
    if (parent === ancestor) return true;
  }
  return false;
}

async function sha256(data) {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function prepareR10GarageRightClockIvory({T, gltf, wall, verifiedModelSHA, signal, readBufferView}) {
  const pin = R10_GARAGE_RIGHT_DIAL;
  const live = () => requireIdentity(!signal?.aborted, 'load canceled');
  live();
  requireIdentity(wall === 'garage-right' && T.REVISION === '158' && verifiedModelSHA === pin.sha256, 'route, Three revision or model pin changed');
  const {parser, scene} = gltf;
  const {nodes, materials, meshes, accessors} = parser.json;
  const rootNode = nodes[pin.wallNode];
  const dialNode = nodes[pin.dialNode];
  const numeralNode = nodes[pin.numeralNode];
  const dialPrimitives = meshes[pin.dialMesh]?.primitives;
  const dialPrimitive = dialPrimitives?.[0];
  const numeralPrimitive = meshes[pin.numeralMesh]?.primitives?.[0];
  const pbr = materials[pin.dialMaterial]?.pbrMetallicRoughness;
  requireIdentity(rootNode?.extras?.wall === wall && rootNode.extras.sourceId === 'n470'
    && dialNode?.name === 'GEAR WALL CLOCK.067' && dialNode.extras?.sourceId === 'n333' && dialNode.mesh === pin.dialMesh
    && numeralNode?.name === 'GR | Original 73T watch numbering' && numeralNode.extras?.sourceId === 'n334' && numeralNode.mesh === pin.numeralMesh,
  'wall, disc or numeral source ID changed');
  requireIdentity(dialPrimitives.length === 1 && dialPrimitive.material === pin.dialMaterial
    && dialPrimitive.extensions.KHR_draco_mesh_compression.bufferView === pin.dracoView
    && accessors[dialPrimitive.indices]?.count === 1338 && accessors[dialPrimitive.attributes.POSITION]?.count === 704
    && numeralPrimitive.material === pin.numeralMaterial && accessors[numeralPrimitive.indices]?.count === 219
    && materials[pin.numeralMaterial]?.alphaMode === 'BLEND',
  'disc or numeral primitive contract changed');
  requireIdentity(materials[pin.dialMaterial]?.name === 'White' && materials[pin.dialMaterial].doubleSided
    && pbr?.baseColorFactor?.every((value, index) => value === (index === 3 ? 1 : Math.fround(.8)))
    && pbr.baseColorFactor.length === 4 && pbr.metallicFactor === 0 && pbr.roughnessFactor === .5 && !pbr.baseColorTexture,
  'stock White base material changed');

  const [root, disc, numerals, compressed] = await Promise.all([
    parser.getDependency('node', pin.wallNode),
    parser.getDependency('node', pin.dialNode),
    parser.getDependency('node', pin.numeralNode),
    (readBufferView ?? (index => parser.getDependency('bufferView', index)))(pin.dracoView),
  ]);
  requireIdentity(await sha256(compressed) === pin.dracoSHA, 'compressed clock disc proof changed');
  live();
  requireIdentity(root.parent === scene && isDescendant(disc, root) && isDescendant(numerals, root)
    && disc.isMesh && !disc.isInstancedMesh && disc.geometry.index.count === 1338
    && numerals.isMesh && numerals !== disc && numerals.geometry.index.count === 219
    && numerals.material?.name === 'Copper numerals - supplied UVs' && numerals.material.transparent,
  'decoded clock ownership or disc/numeral separation changed');
  const original = disc.material;
  requireIdentity(original?.isMeshStandardMaterial && !original.isMeshPhysicalMaterial && original.name === 'White'
    && original.side === T.DoubleSide && original.depthWrite && original.depthTest && !original.transparent
    && original.color.r === Math.fround(.8) && original.color.g === Math.fround(.8) && original.color.b === Math.fround(.8)
    && original.metalness === 0 && original.roughness === .5 && !original.map && !original.normalMap && !original.aoMap
    && original.onBeforeCompile === T.Material.prototype.onBeforeCompile,
  'decoded stock White material changed');

  // The signed source ivory was [.56,.508,.421] in linear sRGB.
  // The print-match finish below was calibrated in the R10 renderer.
  // R10 has a separate sculpted White disc, so it needs no texture mask or shader branch.
  const authoredIvory = new T.MeshPhysicalMaterial({
    name: 'Garage Right | Source ivory on R10 clock disc',
    color: new T.Color().setRGB(Math.fround(.32), Math.fround(.247), Math.fround(.18), T.LinearSRGBColorSpace),
    metalness: 0,
    roughness: Math.fround(.47),
    ior: 1.5,
    specularIntensity: 2 * Math.fround(.35),
    side: original.side,
    depthWrite: original.depthWrite,
    depthTest: original.depthTest,
    toneMapped: original.toneMapped,
  });
  let active = false;
  let disposed = false;
  function set(next) {
    requireIdentity(!disposed && disc.material === (active ? authoredIvory : original)
      && isDescendant(disc, root) && root.parent === scene, 'disc lease changed');
    disc.material = next ? authoredIvory : original;
    active = next;
  }
  return Object.freeze({
    dialNode: pin.dialNode,
    apply() { live(); set(true); },
    rollback() { set(false); },
    dispose() {
      if (disposed) return;
      if (disc.material === authoredIvory) disc.material = original;
      authoredIvory.dispose();
      disposed = true;
    },
  });
}

