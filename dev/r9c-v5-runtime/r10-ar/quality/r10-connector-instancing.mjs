const BASELINE_SHA = '535e2674a98b2b3ee5074b37385740062606113e4d47a158905df6df1ad8405c';
const MESH = 37;
const MATERIALS = [5, 0];
const WALLS = Object.freeze({
  driveway: {root: 577, source: 'n18656', groups: [[575, 261, 314]]},
  'garage-left': {root: 4108, source: 'n3960', groups: [[4108, 3860, 248]]},
  'garage-right': {root: 5004, source: 'n470', groups: [
    [4703, 4655, 48], [4780, 4708, 72], [4825, 4789, 36],
    [4872, 4830, 42], [4922, 4886, 36], [4949, 4929, 20],
  ]},
  house: {root: 6750, source: 'n5118', groups: [[6750, 6692, 8]]},
  'left-side': {root: 7440, source: 'n11194', groups: [[7436, 6980, 456]]},
  narrow: {root: 7731, source: 'n4190', groups: []},
  'right-side': {root: 8466, source: 'n16905', groups: [[8459, 8031, 428]]},
});
const ACTIVE = Symbol('R10 bronze connector instancing');
const fail = (condition, message) => {
  if (!condition) throw Error('R10 connector instancing: ' + message);
};
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const flags = ['castShadow', 'receiveShadow', 'renderOrder', 'frustumCulled'];
const unchangedHooks = (o, T) => [
  'onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow',
].every(name => o[name] === T.Object3D.prototype[name]);

// Call once after legacy motion, effects and optics bind, before the first candidate render.
// For a differently pinned asset, the owning integration must explicitly admit its verified SHA.
export async function mountR10ConnectorInstancing({T, gltf, wall, verifiedAssetSHA,
    admittedAssetSHA = BASELINE_SHA, enabled = false, protectedObjects = [], isCurrent = () => true} = {}) {
  if (!enabled) return Object.freeze({placements: 0, batches: 0, dispose() {}});
  fail(T?.REVISION === '158', 'Three r158 required');
  fail(/^[a-f\d]{64}$/.test(admittedAssetSHA) && verifiedAssetSHA === admittedAssetSHA,
    'verified asset SHA mismatch');
  const plan = WALLS[wall];
  const scene = gltf?.scene;
  const root = scene?.children[0];
  const parser = gltf?.parser;
  const spec = parser?.json;
  const associations = parser?.associations;
  fail(plan && root && scene.children.length === 1 && root.userData.wall === wall &&
    root.userData.sourceId === plan.source && associations?.get(root)?.nodes === plan.root,
    'wall root identity mismatch');
  fail(!root[ACTIVE], 'wall already has an active mount');
  const jsonRoot = spec.nodes[plan.root];
  fail(jsonRoot?.extras?.sourceId === plan.source && jsonRoot.extras.wall === wall,
    'wall JSON identity mismatch');
  const mesh = spec.meshes[MESH];
  fail(mesh?.name === 'V10 Bronze Connector Source | 12 integrated heads' &&
    same(mesh.primitives.map(p => p.material), MATERIALS) &&
    same(mesh.primitives.map(p => spec.accessors[p.indices].count), [1440, 942]),
    'shared connector primitive contract changed');

  const primitiveIndices = mesh.primitives.map(p => p.indices);
  const hierarchy = new Map([[plan.root, null]]);
  for (const [i] of hierarchy) {
    for (const child of spec.nodes[i].children ?? []) {
      fail(!hierarchy.has(child), 'duplicate or cyclic JSON node ' + child);
      hierarchy.set(child, i);
    }
  }
  const connectorIDs = [...hierarchy.keys()].filter(i => spec.nodes[i].mesh === MESH);
  const parentIDs = plan.groups.map(([id]) => id);
  // r158 shares the mesh association record between clones. Use the parser's
  // node cache by the original node index, including when a shared-mesh clone
  // reports a different association.nodes value.
  const owners = new Map(await Promise.all([...new Set([...parentIDs, ...connectorIDs])]
    .map(async i => [i, await parser.getDependency('node', i)])));
  fail(isCurrent() && !root[ACTIVE], 'stale wall or active mount');
  const candidates = new Map(connectorIDs.map(i => [i, owners.get(i)]));
  const targetIDs = new Set((spec.animations ?? []).flatMap(a => a.channels.map(c => c.target.node)));
  const expected = new Set();
  const protectedSet = new Set(protectedObjects);
  const batches = [];
  const hidden = [];
  try {
    for (const [parentID, start, count] of plan.groups) {
      const parent = owners.get(parentID);
      fail(parent && !protectedSet.has(parent) && (parent === root || parent.parent),
        'missing or protected batch parent ' + parentID);
      const local = [];
      for (let i = start; i < start + count; i++) {
        expected.add(i);
        const group = candidates.get(i);
        const source = spec.nodes[i];
        // This exact collar retains its native draw so its signed projected-steam lease can track it.
        if (wall === 'garage-left' && i === 3987) {
          fail(source?.extras?.sourceId === 'n3813' && source.mesh === MESH &&
            group?.parent === parent && group.visible, 'Garage Left steam collar changed');
          continue;
        }
        fail(group?.parent === parent && source.mesh === MESH &&
          (spec.nodes[parentID].children ?? []).includes(i) &&
          !source.children?.length && source.skin === undefined && !source.weights &&
          !source.extensions && !source.matrix && group.visible && !group.isMesh &&
          group.children.length === 2 && group.matrixAutoUpdate && unchangedHooks(group, T) &&
          !protectedSet.has(group), 'connector leaf or parent changed at node ' + i);
        for (let k = i; k !== plan.root; k = hierarchy.get(k)) {
          fail(!targetIDs.has(k), 'animated connector ancestry ' + i);
        }
        let ancestor = group;
        while (ancestor !== root) {
          fail(ancestor && !protectedSet.has(ancestor), 'protected connector ancestry ' + i);
          ancestor = ancestor.parent;
        }
        fail(group.scale.toArray().every(v => Number.isFinite(v) && v > 0) &&
          group.position.toArray().every(Number.isFinite) &&
          Math.abs(group.quaternion.lengthSq() - 1) < 1e-5, 'unsupported transform at node ' + i);
        // Compose the same local matrix as Three does for the stock draw. Keeping each
        // batch under its original parent also preserves parent transforms.
        const matrix = new T.Matrix4().compose(group.position, group.quaternion, group.scale);
        const parts = group.children.map(child => {
          const k = associations.get(child)?.primitives;
          fail(k === 0 || k === 1, 'missing primitive association at node ' + i);
          fail(child.isMesh && !child.isInstancedMesh && child.visible && !child.children.length &&
           child.matrixAutoUpdate && unchangedHooks(child, T) && !protectedSet.has(child) &&
           !child.customDepthMaterial && !child.customDistanceMaterial &&
           child.geometry?.index?.count === spec.accessors[primitiveIndices[k]].count &&
           !Array.isArray(child.material) && child.material && !child.material.transparent &&
           !(child.material.transmission > 0) && !Object.keys(child.geometry.morphAttributes).length &&
           same(new T.Matrix4().compose(child.position, child.quaternion, child.scale).elements, identity),
           'unsupported connector primitive at node ' + i);
          return [k, child];
        }).sort((a, b) => a[0] - b[0]);
        fail(same(parts.map(([k]) => k), [0, 1]), 'duplicate primitive at node ' + i);
        local.push({group, matrix, parts: parts.map(([, child]) => child)});
      }
      for (let k = 0; k < 2; k++) {
        const reference = local[0].parts[k];
        fail(local.every(({parts}) => {
          const child = parts[k];
          return child.geometry === reference.geometry && child.material === reference.material &&
            child.layers.mask === reference.layers.mask && flags.every(key => child[key] === reference[key]);
        }), 'primitive rendering state differs under parent ' + parentID);
        const batch = new T.InstancedMesh(reference.geometry, reference.material, local.length);
        batch.name = 'R10 bronze connectors | ' + parentID + '/' + k;
        batch.layers.mask = reference.layers.mask;
        for (const key of flags) batch[key] = reference[key];
        for (const [i, {matrix}] of local.entries()) batch.setMatrixAt(i, matrix);
        batch.instanceMatrix.needsUpdate = true;
        batch.computeBoundingBox();
        batch.computeBoundingSphere();
        batches.push({batch, parent});
      }
      hidden.push(...local.map(({group}) => group));
    }
    fail(candidates.size === expected.size && [...candidates.keys()].every(i => expected.has(i)),
      'wall connector census changed');
  } catch (error) {
    for (const {batch} of batches) batch.dispose();
    throw error;
  }

  const token = {};
  root[ACTIVE] = token;
  const dispose = () => {
    if (root[ACTIVE] !== token) return;
    delete root[ACTIVE];
    for (const {batch} of batches) {
      batch.removeFromParent();
      batch.dispose();
    }
    for (const group of hidden) group.visible = true;
  };
  try {
    for (const {batch, parent} of batches) parent.add(batch);
    for (const group of hidden) group.visible = false;
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    placements: hidden.length, batches: batches.length,
    equivalentUnculledDrawsBefore: hidden.length * 2,
    equivalentUnculledDrawsAfter: batches.length,
    dispose,
  });
}
