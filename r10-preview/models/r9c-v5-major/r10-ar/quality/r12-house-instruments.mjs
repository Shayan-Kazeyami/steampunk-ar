const R12_SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const VALVE = 'n5112';
const GAUGE = 'n5113';
const WHEEL_RANGES = [[9910, 17363], [17986, 17993]]; // Half-open triangle spans from the exact decoded wheel component.
const sha = async array => [...new Uint8Array(await crypto.subtle.digest('SHA-256', array))]
 .map(byte => byte.toString(16).padStart(2, '0')).join('');

function requireFit(ok) {
 if (!ok) throw Error('R12 House gauge or valve receiver changed');
}

function selectGeometry(T, stock, indices) {
 const geometry = new T.BufferGeometry();
 for (const [name, attribute] of Object.entries(stock.attributes)) geometry.setAttribute(name, attribute);
 geometry.setIndex(new T.BufferAttribute(indices, 1));
 return geometry;
}

export async function bindR12HouseInstruments({T, gltf, root, assetSHA256, signal, isCurrent = () => true}) {
 if (assetSHA256 !== R12_SHA || signal?.aborted || !isCurrent()) return null;
 const json = gltf.parser.json;
 const [body, valve, needle, hub, gauge, housing] = await Promise.all(
  [6710, 6711, 6712, 6713, 6714, 6716].map(index => gltf.parser.getDependency('node', index))
 );
 const exact = (object, id, parent) => object?.userData.sourceId === id && object.parent === parent &&
  object.visible && object.matrixAutoUpdate;
 requireFit(exact(valve, VALVE, root) && exact(body, VALVE + '/keeper-mesh', valve) &&
  exact(gauge, GAUGE, root) && exact(hub, GAUGE + '/keeper-mesh', gauge) &&
  exact(needle, GAUGE + '/keeper-mesh/gr-canonical-needle', hub) && exact(housing, 'n5115', root) &&
  body.isMesh && !body.isInstancedMesh && body.children.length === 0 &&
  hub.isMesh && needle.isMesh && housing.isMesh &&
  Math.hypot(gauge.position.x - housing.position.x, gauge.position.y - housing.position.y) < 1e-7);
 const occupied = new Set([6710, 6711, 6712, 6713, 6714]);
 requireFit(!(json.animations ?? []).some(clip => clip.channels.some(({target}) => occupied.has(target.node))));
 const stock = body.geometry;
 const sourceIndex = stock.index?.array;
 requireFit(stock.attributes.position.count === 28020 && sourceIndex?.length === 53997 &&
  Array.isArray(body.material) === false && stock.groups.length === 0 && !stock.morphAttributes.position);
 const [positionHash, indexHash] = await Promise.all([
  sha(stock.attributes.position.array), sha(Uint32Array.from(sourceIndex)),
 ]);
 requireFit(positionHash === 'e2b7ec62c90f7f2f0a33302968da9dfb7af2163ef2373c3036e709e20cf208d7' &&
  indexHash === '93f63423b37de10cb6a1b96d0571d8414024b3b95010d926479ca28db2e701d3');
 if (signal?.aborted || !isCurrent()) return null;

 const wheelIndex = new Uint16Array(7460 * 3), fixedIndex = new Uint16Array(10539 * 3);
 let from = 0, wheelAt = 0, fixedAt = 0;
 for (const [first, end] of WHEEL_RANGES) {
  const start = first * 3, stop = end * 3;
  fixedIndex.set(sourceIndex.subarray(from, start), fixedAt);
  wheelIndex.set(sourceIndex.subarray(start, stop), wheelAt);
  fixedAt += start - from;
  wheelAt += stop - start;
  from = stop;
 }
 fixedIndex.set(sourceIndex.subarray(from), fixedAt);
 const fixed = selectGeometry(T, stock, fixedIndex);
 const wheelGeometry = selectGeometry(T, stock, wheelIndex);
 const wheel = new T.Mesh(wheelGeometry, body.material);
 wheel.name = 'House Valve.007 handwheel';
 wheel.userData.sourceId = VALVE + '/handwheel-runtime';
 wheel.castShadow = body.castShadow;
 wheel.receiveShadow = body.receiveShadow;
 wheel.renderOrder = body.renderOrder;
 wheel.layers.mask = body.layers.mask;
 wheel.visible = false;
 body.add(wheel);
 const gaugeRest = gauge.quaternion.clone();
 const axis = new T.Vector3(0, 1, 0); // Source valve stem and gauge spindle in glTF local coordinates.
 const delta = new T.Quaternion();
 const radians = Math.PI / 180;
 const ease = (t, period) => (1 - Math.cos(2 * Math.PI * (t % period) / period)) / 2;

 function reset() {
  gauge.quaternion.copy(gaugeRest);
  gauge.updateMatrix();
  body.geometry = stock;
  wheel.visible = false;
  wheel.quaternion.identity();
  wheel.updateMatrix();
 }
 return {
  owners: [GAUGE, VALVE],
  sample(t) {
   if (t === 0) { reset(); return; }
   // Private runtime timing. The V5 source defines the pivots and moving pieces.
   gauge.quaternion.copy(gaugeRest).multiply(delta.setFromAxisAngle(axis, 39 * radians * ease(t, 5.4)));
   body.geometry = fixed;
   wheel.visible = true;
   wheel.quaternion.setFromAxisAngle(axis, -32 * radians * ease(t, 7.2));
   gauge.updateMatrix();
   wheel.updateMatrix();
  },
  reset,
  dispose() { reset(); wheel.removeFromParent(); fixed.dispose(); wheelGeometry.dispose(); },
 };
}
