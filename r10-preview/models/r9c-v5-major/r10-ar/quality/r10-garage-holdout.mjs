import { BASELINE_SHA, GARAGE_PINS } from './r10-garage-holdout-pins.mjs';

const ACTIVE = Symbol('R10 garage exterior holdout');
const HELPER_ROLE = 'steampunk.exteriorHoldout/v1';
const DEPTH_ORDER = -10000;
const fail = (condition, message) => {
  if (!condition) throw Error('R10 garage holdout: ' + message);
};
const inactive = Object.freeze({state: 'stock', exteriorTriangles: 0, historicallyHeld: 0, dispose() {}});

async function hash(array) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', array);
  return [...new Uint8Array(bytes)].map(n => n.toString(16).padStart(2, '0')).join('');
}

function identity(mesh) {
  return mesh.position.toArray().every(v => v === 0) &&
    mesh.quaternion.toArray().every((v, i) => v === (i === 3 ? 1 : 0)) &&
    mesh.scale.toArray().every(v => v === 1) && mesh.matrixAutoUpdate;
}

function verifyRuntimeShape({mesh, root, pin, parser, protectedSet}) {
  const node = parser.json.nodes[pin.node];
  const meshSpec = parser.json.meshes[pin.mesh];
  const geometry = mesh?.geometry;
  const material = mesh?.material;
  const position = geometry?.attributes.position;
  const index = geometry?.index;
  fail(mesh?.parent === root && mesh.isMesh && !mesh.isInstancedMesh && !mesh.isSkinnedMesh &&
    !mesh.children.length && mesh.visible && !protectedSet.has(mesh) && identity(mesh),
    'receiver transform or ownership changed for ' + pin.sourceID);
  fail(node?.mesh === pin.mesh && node.extras?.sourceId === pin.sourceID &&
    mesh.userData.sourceId === pin.sourceID && meshSpec?.primitives?.length === 1 &&
    meshSpec.primitives[0].material === pin.material && !node.children?.length &&
    (parser.associations.get(mesh)?.primitives ?? 0) === 0 &&
    !node.matrix && !node.translation && !node.rotation && !node.scale,
    'receiver JSON or source identity changed for ' + pin.sourceID);
  fail(material && !Array.isArray(material) && material.name === pin.materialName &&
    !material.transparent && material.depthTest && material.depthWrite &&
    !(material.transmission > 0) && !mesh.customDepthMaterial && !mesh.customDistanceMaterial,
    'receiver material contract changed for ' + pin.sourceID);
  fail(position?.itemSize === 3 && position.array instanceof Float32Array &&
    !position.isInterleavedBufferAttribute && position.count === pin.vertices && index?.itemSize === 1 &&
    index.count === 3 * pin.triangles && !Object.keys(geometry.morphAttributes).length &&
    geometry.drawRange.start === 0 &&
    [index.count, Infinity].includes(geometry.drawRange.count) &&
    (geometry.groups.length === 0 || geometry.groups.length === 1 && geometry.groups[0].start === 0 &&
      geometry.groups[0].count === index.count && geometry.groups[0].materialIndex === 0),
    'receiver geometry contract changed for ' + pin.sourceID);
  return {geometry, material, position, index};
}

export async function mountR10GarageHoldout({T, gltf, wall, verifiedAssetSHA,
    admittedAssetSHA = BASELINE_SHA, enabled = false, scope,
    isCurrent = () => true, protectedObjects = []} = {}) {
  const plan = Object.hasOwn(GARAGE_PINS, wall) ? GARAGE_PINS[wall] : null;
  if (!enabled || !plan) return inactive;
  fail(scope === 'detached-review' || scope === 'camera-compositor', 'explicit preview or compositor scope required');
  fail(T?.REVISION === '158', 'Three r158 required');
  fail(/^[a-f\d]{64}$/.test(admittedAssetSHA) && verifiedAssetSHA === admittedAssetSHA, 'verified asset SHA required');
  const parser = gltf?.parser;
  const root = gltf?.scene?.children[0];
  const rootNode = parser?.json.nodes[plan.root];
  const protectedSet = new Set(protectedObjects);
  fail(root && gltf.scene.children.length === 1 && root.userData.wall === wall &&
    root.userData.sourceId === plan.rootID && rootNode?.extras?.sourceId === plan.rootID &&
    rootNode.extras.wall === wall && parser.associations.get(root)?.nodes === plan.root &&
    !protectedSet.has(root), 'wall root identity changed');
  fail(isCurrent() && !root[ACTIVE], 'stale wall or duplicate mount');
  const pins = [plan.helper, ...plan.receivers];
  const targetNodes = new Set((parser.json.animations ?? []).flatMap(a => a.channels.map(c => c.target.node)));
  fail(pins.every(pin => rootNode.children.includes(pin.node) && !targetNodes.has(pin.node)),
    'receiver is no longer a static wall child');

  const objects = await Promise.all(pins.map(pin => parser.getDependency('node', pin.node)));
  const checked = await Promise.all(pins.map(async (pin, i) => {
    const match = verifyRuntimeShape({mesh: objects[i], root, pin, parser, protectedSet});
    const indexArray = i === 0 ? Uint16Array.from(match.index.array) : Uint32Array.from(match.index.array);
    const [ps, ix] = await Promise.all([hash(match.position.array), hash(indexArray)]);
    fail(ps === pin.positionSHA256 && ix === pin.indexSHA256, 'decoded geometry SHA changed for ' + pin.sourceID);
    return {mesh: objects[i], pin, ...match};
  }));
  fail(isCurrent() && !root[ACTIVE], 'stale wall or duplicate mount');
  for (const item of checked) {
    fail(item.mesh.parent === root && item.mesh.geometry === item.geometry &&
      item.mesh.material === item.material && identity(item.mesh) &&
      item.mesh.visible && !item.mesh.children.length, 'receiver changed during admission');
  }
  const [helper, ...receivers] = checked;
  fail(root.children.filter(x => x.userData.helperRole === HELPER_ROLE).length === 1 &&
    helper.mesh.userData.helperRole === HELPER_ROLE &&
    helper.mesh.userData.triangles === plan.exteriorTriangles &&
    helper.material.side === T.FrontSide && helper.material.opacity === 0 &&
    helper.material.alphaTest === 0.5, 'stock helper is no longer the invisible R10 mask');

  const prepared = [];
  let depth;
  try {
    for (const item of receivers) {
      const {mesh, pin, geometry, material, index} = item;
      fail(material.alphaTest === 0 && material.side === T.DoubleSide,
        'stock surface needs opaque two-sided rendering for ' + pin.sourceID);
      const outside = new Set(pin.outsideFaces);
      const rest = [];
      const mask = [];
      for (let i = 0; i < index.count; i += 3) {
        const output = outside.has(i / 3) ? mask : rest;
        output.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
      }
      fail(mask.length === 3 * outside.size && mask.length + rest.length === index.count,
        'face remap exceeds receiver range for ' + pin.sourceID);
      const stockRetained = geometry.clone();
      const reverseGeometry = geometry.clone();
      stockRetained.clearGroups();
      reverseGeometry.clearGroups();
      stockRetained.setIndex(rest);
      reverseGeometry.setIndex(mask);
      stockRetained.setDrawRange(0, rest.length);
      reverseGeometry.setDrawRange(0, mask.length);

      const reverseMaterial = material.clone();
      reverseMaterial.side = T.BackSide;
      const reverse = new T.Mesh(reverseGeometry, reverseMaterial);
      reverse.name = 'R10 garage holdout | preserved reverse | ' + pin.sourceID;
      reverse.renderOrder = mesh.renderOrder;
      reverse.layers.mask = mesh.layers.mask;
      reverse.frustumCulled = mesh.frustumCulled;
      reverse.castShadow = mesh.castShadow;
      reverse.receiveShadow = mesh.receiveShadow;
      prepared.push({mesh, geometry, stockRetained, reverseGeometry, reverseMaterial, reverse});
    }
    depth = new T.MeshBasicMaterial({colorWrite: false, depthWrite: true, depthTest: true, side: T.FrontSide});
  } catch (error) {
    for (const item of prepared) {
      item.stockRetained.dispose();
      item.reverseGeometry.dispose();
      item.reverseMaterial.dispose();
    }
    throw error;
  }

  const token = {};
  const stockHelperOrder = helper.mesh.renderOrder;
  const stockHelperVisible = helper.mesh.visible;
  root[ACTIVE] = token;
  const dispose = () => {
    if (root[ACTIVE] !== token) return;
    delete root[ACTIVE];
    for (const item of [...prepared].reverse()) {
      if (item.mesh.geometry === item.stockRetained) item.mesh.geometry = item.geometry;
      item.reverse.removeFromParent();
      item.stockRetained.dispose();
      item.reverseGeometry.dispose();
      item.reverseMaterial.dispose();
    }
    if (helper.mesh.material === depth) {
      helper.mesh.material = helper.material;
      helper.mesh.renderOrder = stockHelperOrder;
      helper.mesh.visible = stockHelperVisible;
    }
    depth.dispose();
  };
  try {
    for (const item of prepared) {
      item.mesh.geometry = item.stockRetained;
      item.mesh.add(item.reverse);
    }
    helper.mesh.material = depth;
    helper.mesh.renderOrder = DEPTH_ORDER;
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    state: 'active', exteriorTriangles: plan.exteriorTriangles,
    suspendHelperDepth() {
      if (root[ACTIVE] === token && helper.mesh.material === depth) helper.mesh.visible = false;
    },
    historicallyHeld: plan.historicallyHeld, dispose,
  });
}
