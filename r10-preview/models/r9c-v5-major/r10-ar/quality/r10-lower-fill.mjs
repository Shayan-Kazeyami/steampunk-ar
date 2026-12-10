const PANELS = Object.freeze({
  driveway: ['n18656', ['n18667'],
    [-0.5003237734, -0.2192072358, -0.0021086140], [0.5003177196, 0.2214581870, 0.0274910778]],
  'garage-left': ['n3960', ['n472', 'n473', 'n474', 'n475'],
    [-0.5000007153, -0.4736866951, 0.1123389676], [0.4999992549, 0.4736816585, 0.1638356298]],
  'garage-right': ['n470', ['n0', 'n1', 'n2', 'n3'],
    [-0.5000025630, -0.4736914337, 0.1559816897], [0.4999959767, 0.4736843109, 0.1638372242]],
  house: ['n5118', ['n4217'],
    [-0.5002817512, -0.3231894374, -0.0074927621], [0.5005165339, 0.3231281638, 0.0757004321]],
  'left-side': ['n11194', ['n11193', 'n5122'],
    [-0.5003654380, -0.1961977951, -0.0018129665], [0.5003608451, 0.1961955716, 0.0318487771]],
  narrow: ['n4190', ['n4136'],
    [-0.5012412213, -2.3859148026, -0.0251519475], [0.5010380393, 2.3858527391, 0.3821806014]],
  'right-side': ['n16905', ['n11195'],
    [-0.5029198541, -0.2316903160, 0.0000000512], [0.5029196143, 0.2316877817, 0.0276485756]],
});
const activeRoots = new WeakSet();

// Mean added direct irradiance at the lower reference row on a front-facing plane.
export const R10_LOWER_FILL_DEFAULT_STRENGTH = 0.55;

function need(ok, message) {
  if (!ok) throw new Error('R10 lower fill held: ' + message);
}

function verifyStrength(value) {
  need(Number.isFinite(value) && value >= 0 && value <= 2, 'strength outside [0, 2]');
}

function structuralBounds(T, root, wall) {
  need(Object.hasOwn(PANELS, wall), 'unknown wall');
  const [id, anchorIds, expectedMin, expectedMax] = PANELS[wall];
  need(root.isObject3D && root.userData?.wall === wall &&
    root.userData.sourceId === id, 'wall root identity changed');
  const anchors = new Map();
  for (const anchorId of anchorIds) anchors.set(anchorId, []);
  root.traverse(node => anchors.get(node.userData?.sourceId)?.push(node));
  root.updateWorldMatrix(true, false);
  const inverseRoot = root.matrixWorld.clone().invert();
  const localTransform = new T.Matrix4();
  const transformed = new T.Box3();
  const bounds = new T.Box3();
  for (const [anchorId, nodes] of anchors) {
    need(nodes.length === 1 && nodes[0].parent === root, 'missing or ambiguous frame anchor ' + anchorId);
    let meshes = 0;
    nodes[0].traverse(object => {
      if (!object.isMesh) return;
      need(!object.isInstancedMesh && !object.isSkinnedMesh && object.geometry, 'changed frame geometry ' + anchorId);
      const { geometry } = object;
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      need(geometry.boundingBox?.isEmpty() === false, 'empty frame geometry ' + anchorId);
      object.updateWorldMatrix(true, false);
      localTransform.multiplyMatrices(inverseRoot, object.matrixWorld);
      bounds.union(transformed.copy(geometry.boundingBox).applyMatrix4(localTransform));
      meshes += 1;
    });
    need(meshes > 0, 'frame anchor has no mesh ' + anchorId);
  }

  const size = bounds.getSize(new T.Vector3());
  const tolerance = 5e-5 * Math.max(1, size.x, size.y, size.z);
  const near = (a, expected) => a.every((value, axis) => Math.abs(value - expected[axis]) <= tolerance);
  need(!bounds.isEmpty() && near(bounds.min.toArray(), expectedMin) &&
    near(bounds.max.toArray(), expectedMax), 'local structural bounds changed');
  return bounds;
}

function lightLayout(T, bounds) {
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const wide = size.x / size.y >= 0.7;
  const height = size.y;
  const front = bounds.max.z;
  const z = wide ? Math.max(0.72 * height, 0.38 * size.x) : 0.62 * height;
  const sourceY = bounds.min.y + height * (wide ? -0.08 : 0.08);
  const targetY = bounds.min.y + height * (wide ? 0.08 : 0.18);
  return (wide ? [-1, 1] : [0]).map(sign => ({
    position: new T.Vector3(center.x + sign * 0.36 * size.x, sourceY, front + z),
    target: new T.Vector3(center.x + sign * 0.29 * size.x, targetY, front),
    angle: T.MathUtils.degToRad(wide ? 70 : 50),
    penumbra: wide ? 0.74 : 0.86,
  }));
}

function makeReferences(T, bounds, layout) {
  const size = bounds.getSize(new T.Vector3());
  const point = new T.Vector3();
  const toPoint = new T.Vector3();
  const direction = new T.Vector3();
  return [0.18, 0.5, 0.82].flatMap(xFraction => {
    point.set(bounds.min.x + size.x * xFraction, bounds.min.y + size.y * 0.20, bounds.max.z);
    return layout.map(spec => {
      direction.subVectors(spec.target, spec.position).normalize();
      toPoint.subVectors(point, spec.position);
      const distanceSquared = toPoint.lengthSq();
      toPoint.normalize();
      const angleWeight = T.MathUtils.smoothstep(direction.dot(toPoint), Math.cos(spec.angle),
        Math.cos(spec.angle * (1 - spec.penumbra)));
      return { distanceSquared, weight: angleWeight * Math.max(0, -toPoint.z) / 3 };
    });
  });
}

function positiveUniformWorldScaleSquared(matrix) {
  const m = matrix.elements;
  const xx = m[0] ** 2 + m[1] ** 2 + m[2] ** 2;
  const yy = m[4] ** 2 + m[5] ** 2 + m[6] ** 2;
  const zz = m[8] ** 2 + m[9] ** 2 + m[10] ** 2;
  const result = (xx + yy + zz) / 3;
  const tolerance = result * 1e-5;
  const xy = m[0] * m[4] + m[1] * m[5] + m[2] * m[6];
  const yz = m[4] * m[8] + m[5] * m[9] + m[6] * m[10];
  const zx = m[8] * m[0] + m[9] * m[1] + m[10] * m[2];
  return Number.isFinite(result) && result > 1e-12 && result < 1e10 &&
    Math.max(Math.abs(xx - result), Math.abs(yy - result), Math.abs(zz - result),
      Math.abs(xy), Math.abs(yz), Math.abs(zx)) <= tolerance && matrix.determinant() > 0
    ? result : null;
}

// Three r158 inverse-square SpotLight attenuation uses a 0.01 floor.
// Normalization matches the mean reference row even when a tiny wall triggers that floor.
export function mountR10LowerFill({
  T, root, wall, signal, isCurrent, strength = R10_LOWER_FILL_DEFAULT_STRENGTH,
} = {}) {
  verifyStrength(strength);
  need(T?.REVISION === '158' && root?.isObject3D && typeof isCurrent === 'function' &&
    isCurrent() && !activeRoots.has(root), 'invalid renderer, stale wall, or duplicate mount');
  signal?.throwIfAborted();
  const bounds = structuralBounds(T, root, wall);
  const layout = lightLayout(T, bounds);
  const references = makeReferences(T, bounds, layout);
  const rig = new T.Group();
  rig.name = 'R10 lower wall fill';
  const lights = layout.map(spec => {
    const light = new T.SpotLight(0xffffff, 0, 0, spec.angle, spec.penumbra, 2);
    light.name = 'R10 neutral lower fill';
    light.position.copy(spec.position);
    light.target.position.copy(spec.target);
    light.castShadow = false;
    rig.add(light, light.target);
    return light;
  });
  let disposed = false;
  let currentScaleSquared = null;
  let lastStrength = null;

  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort', dispose);
    rig.removeFromParent();
    lights.forEach(light => light.dispose());
    activeRoots.delete(root);
  }

  function update() {
    if (disposed) return false;
    if (signal?.aborted || !isCurrent()) {
      dispose();
      return false;
    }
    root.updateWorldMatrix(true, false);
    const scaleSquared = positiveUniformWorldScaleSquared(root.matrixWorld);
    if (scaleSquared === null) {
      rig.visible = false;
      currentScaleSquared = null;
      return false;
    }
    const sameScale = currentScaleSquared !== null &&
      Math.abs(scaleSquared - currentScaleSquared) <= 1e-6 * scaleSquared;
    if (sameScale && strength === lastStrength) return true;
    currentScaleSquared = scaleSquared;
    lastStrength = strength;
    rig.visible = strength > 0;
    const response = references.reduce((sum, value) =>
      sum + value.weight / Math.max(value.distanceSquared * scaleSquared, 0.01), 0);
    lights.forEach(light => { light.intensity = strength / response; });
    return true;
  }

  activeRoots.add(root);
  root.add(rig);
  signal?.addEventListener('abort', dispose, { once: true });
  update();
  return Object.freeze({
    update,
    setStrength(value) {
      need(!disposed, 'lower fill already disposed');
      verifyStrength(value);
      strength = value;
      return update();
    },
    report() {
      return {
        wall, strength, active: !disposed && rig.visible, disposed,
        worldScale: currentScaleSquared === null ? null : Math.sqrt(currentScaleSquared),
        bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
        lights: lights.map(light => ({
          position: light.position.toArray(), target: light.target.position.toArray(),
          angle: light.angle, penumbra: light.penumbra, intensity: light.intensity,
        })),
      };
    },
    dispose,
  });
}

