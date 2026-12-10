const ALLOWED_ASSETS = new Set([
  '16438d9f71aec483fedb90bf8401c3fe36443117b61b075b268969d6e9549101',
  'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389',
]);
const leases = new WeakSet();
const BORE_NODES = ['n28', 'n28/keeper-mesh', 'n29', 'n29/keeper-mesh'];
const REST_ROT = [0.7071065902709961, 0, 0, 0.7071069478988647];
const KEEPER_ROT = [-0.70710688829422, 0, 0, 0.7071066498756409];
const REST_SCALE = [0.3955349922180176, 0.395534873008728, 0.395534873008728];
const BASE_Z = 0.11233942210674286;
const SEAT_SHIFT = 0.01205;
const PERIOD_SECONDS = 16;
const N29_PHASE_RADIANS = 0.081 * Math.PI / 180;
const PROFILE = [
  [0, BASE_Z - 0.00002],
  [0.0055, BASE_Z - 0.00002],
  [0.0055, 0.11475],
  [0.0044, 0.1153],
  [0.0026, 0.116],
  [0.0026, 0.157],
  [0.0037, 0.1582],
  [0.0037, 0.1642],
  [0.0031, 0.16485],
  [0, 0.16485],
];
const ROTORS = [
  {id: 'n28', owner: 4128, keeper: 4127, name: '11 OPEN FRAME V2.017',
    center: [0.1384793519973755, -0.3412744998931885, 0.15396180748939514],
    sign: -1},
  {id: 'n29', owner: 4130, keeper: 4129, name: '11 OPEN FRAME V2.018',
    center: [0.23559653759002686, -0.28166651725769043, 0.15396177768707275],
    sign: 1},
];
const BASE_SHA = '8da5e6e2606282b42f1f2d10602357a395c4f28368e25eb7c24fa89f94dac57d';
const GEAR_SHA = '45e1fdc06211b85a4432c5652da62a5396af8c89cedd4d0e9d429d95c4eade12';

function requireExact(condition, subject) {
  if (!condition) throw new Error('Garage Right Lower Pair fit guard failed for ' + subject);
}

function near(actual, exact) {
  return actual.length === exact.length && exact.every((n, i) => Math.abs(actual[i]-n) <= 1e-6);
}

async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
}

function inspectPrimitive(doc, meshIndex, view, vertices, indices, label) {
  const primitives = doc.meshes?.[meshIndex]?.primitives;
  const p = primitives?.[0];
  requireExact(primitives?.length === 1 &&
    doc.accessors?.[p.attributes?.POSITION]?.count === vertices &&
    doc.accessors?.[p.indices]?.count === indices &&
    p.extensions?.KHR_draco_mesh_compression?.bufferView === view, label);
  return p;
}

async function bind(options) {
  const {T, root, gltf, readBufferView, protectedIDs} = options;
  const parser = gltf.parser;
  const doc = parser?.json;
  requireExact(T?.REVISION === '158' && doc?.nodes?.[5004]?.extras?.sourceId === 'n470' &&
    root?.userData?.sourceId === 'n470' && root.userData.wall === 'garage-right' &&
    gltf.scene.children[0] === root && await parser.getDependency('node', 5004) === root, 'wall root');
  requireExact(typeof readBufferView === 'function' && !leases.has(root), 'asset reader and ownership');

  const animated = new Set(protectedIDs);
  for (const clip of doc.animations ?? []) {
    for (const channel of clip.channels ?? []) animated.add(doc.nodes[channel.target?.node]?.extras?.sourceId);
  }
  requireExact(BORE_NODES.every(id => !animated.has(id)), 'animation ownership');
  const supportNode = doc.nodes[4964];
  const support = await parser.getDependency('node', 4964);
  requireExact(supportNode?.extras?.sourceId === 'n441' && supportNode.mesh === 320 &&
    support?.isMesh && support.parent === root &&
    support.position.z === BASE_Z && support.visible, 'support panel n441');
  inspectPrimitive(doc, 320, 401, 4, 6, 'support panel data');
  const gearPrimitive = inspectPrimitive(doc, 33, 75, 5887, 18159, 'shared gear data');
  requireExact(doc.materials?.[gearPrimitive.material]?.name === 'Bronze', 'Bronze rotor finish');
  requireExact(await digest(await readBufferView(401)) === BASE_SHA &&
    await digest(await readBufferView(75)) === GEAR_SHA, 'immutable support and shared tooth geometry');

  const records = [];
  for (const pin of ROTORS) {
    const ow = doc.nodes[pin.owner];
    const kw = doc.nodes[pin.keeper];
    requireExact(ow?.name === pin.name && ow.extras?.sourceId === pin.id &&
      ow.children?.length === 1 && ow.children[0] === pin.keeper &&
      doc.nodes[5004].children.includes(pin.owner) &&
      near(ow.translation ?? [], pin.center) && near(ow.rotation ?? [], REST_ROT) &&
      near(ow.scale ?? [], REST_SCALE), pin.id);
    requireExact(kw?.name === pin.name + ' | shared V01 mesh' &&
      kw.extras?.sourceId === pin.id + '/keeper-mesh' && kw.mesh === 33 &&
      near(kw.rotation ?? [], KEEPER_ROT) && near(kw.translation ?? [0, 0, 0], [0, 0, 0]) &&
      near(kw.scale ?? [1, 1, 1], [1, 1, 1]), kw?.name ?? pin.id);
    const [owner, keeper] = await Promise.all([
      parser.getDependency('node', pin.owner),
      parser.getDependency('node', pin.keeper),
    ]);
    requireExact(owner?.userData?.sourceId === pin.id && owner.parent === root &&
      owner.visible && owner.matrixAutoUpdate && owner.children.length === 1 &&
      keeper?.userData?.sourceId === pin.id + '/keeper-mesh' && keeper.parent === owner &&
      keeper.visible && keeper.matrixAutoUpdate && !keeper.isInstancedMesh &&
      keeper.isMesh && keeper.geometry.attributes.position.count === 5887 &&
      keeper.geometry.index?.count === 18159 && keeper.material?.name === 'Bronze' &&
      near(owner.position.toArray(), pin.center) && near(owner.quaternion.toArray(), REST_ROT) &&
      near(owner.scale.toArray(), REST_SCALE) && near(keeper.quaternion.toArray(), KEEPER_ROT) &&
      near(keeper.position.toArray(), [0, 0, 0]) && near(keeper.scale.toArray(), [1, 1, 1]),
      pin.id + ' decoded');
    records.push({owner, material: keeper.material, pin,
      position: owner.position.clone(), quaternion: owner.quaternion.clone()});
  }
  // Both receivers have one surface owner. The new support geometry is scoped and removable.
  requireExact(!leases.has(root), 'exclusive wall fit ownership');
  leases.add(root);
  const geometry = new T.LatheGeometry(PROFILE.map(([r,z]) => new T.Vector2(r,z)), 32);
  geometry.rotateX(Math.PI / 2);
  const task = new T.Group();
  task.name = 'Garage Right lower pair | private spindle fit';
  task.visible = false;
  for (const {position, material, pin} of records) {
    const spindle = new T.Mesh(geometry, material);
    spindle.name = pin.id + ' | lower pair bronze spindle';
    spindle.position.set(position.x, position.y, 0);
    spindle.castShadow = true;
    spindle.receiveShadow = true;
    task.add(spindle);
  }
  root.add(task);
  const axis = new T.Vector3(0, 0, 1);
  const rotation = new T.Quaternion();
  let disposed = false;

  const reset = () => {
    task.visible = false;
    for (const {owner, position, quaternion} of records) {
      owner.position.copy(position);
      owner.quaternion.copy(quaternion);
    }
  };
  return Object.freeze({
    owners: Object.freeze(ROTORS.map(r => r.id)),
    seatShift: SEAT_SHIFT,
    rateDegreesPerSecond: 360 / PERIOD_SECONDS,
    followerPhaseDegrees: 0.081,
    apply(seconds) {
      if (disposed) return;
      if (!Number.isFinite(seconds) || seconds < 0) { reset(); return; }
      task.visible = true;
      const angle = (seconds % PERIOD_SECONDS) * (2 * Math.PI / PERIOD_SECONDS);
      for (const {owner, position, quaternion, pin} of records) {
        owner.position.copy(position);
        owner.position.z += SEAT_SHIFT;
        owner.quaternion.copy(quaternion)
          .premultiply(rotation.setFromAxisAngle(axis, pin.sign * angle + (pin.id === 'n29' ? N29_PHASE_RADIANS : 0))).normalize();
      }
    },
    reset() { if (!disposed) reset(); },
    dispose() {
      if (disposed) return;
      reset();
      root.remove(task);
      geometry.dispose();
      leases.delete(root);
      disposed = true;
    },
  });
}

export async function prepareR9CGarageRightLowerPairFit(options = {}) {
  if (!ALLOWED_ASSETS.has(options.verifiedAssetSHA256)) return null;
  return bind(options);
}

