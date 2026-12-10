import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

const EXACT_R10 = '535e2674a98b2b3ee5074b37385740062606113e4d47a158905df6df1ad8405c';
const claimed = new WeakSet();
const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
 .map(byte => byte.toString(16).padStart(2, '0')).join('');
const near = (matrix, expected) => matrix.elements.every((v, i) => Math.abs(v - expected[i]) <= 1e-9);

export async function admitR10Motion(pin, {T, gltf, root, assetSHA256, geometryLineage, isCurrent = () => true, optIn = false} = {}) {
 const admitted = assetSHA256 === EXACT_R10 || (
  /^[a-f0-9]{64}$/.test(assetSHA256 ?? '') && geometryLineage?.assetSHA256 === assetSHA256 &&
  geometryLineage.sourceSHA256 === EXACT_R10 && (geometryLineage.geometryUnchanged === true ||
   assetSHA256 === R10_PIN.sha256 && geometryLineage.qualifiedMotionWalls?.includes(pin.wall))
 );
 if (optIn !== true || !admitted || !isCurrent() || T?.REVISION !== '158' ||
     gltf?.scene?.children?.length !== 1 || gltf.scene.children[0] !== root ||
     root?.userData?.wall !== pin.wall || root.userData.sourceId !== pin.rootId || claimed.has(root)) return null;

 claimed.add(root);
 try {
  root.updateWorldMatrix(true, true);
  if (!near(root.matrix, pin.rootMatrix)) throw Error('R10 motion root pose changed: ' + pin.wall);
  const wanted = new Set(pin.rows.flatMap(row => [row.owner, row.draw]));
  const objects = new Map();
  root.traverse(o => {
   const id = o.userData.sourceId;
   if (!wanted.has(id)) return;
   if (objects.has(id)) throw Error('Duplicate R10 motion object: ' + id);
   objects.set(id, o);
  });
  const json = gltf.parser.json;
  for (const clip of json.animations ?? []) {
   if (clip.channels.some(ch => wanted.has(json.nodes[ch.target.node]?.extras?.sourceId))) {
    throw Error('R10 motion would override an embedded channel: ' + clip.name);
   }
  }
  const rows = await Promise.all(pin.rows.map(async row => {
   const owner = objects.get(row.owner), draw = objects.get(row.draw);
   const geometry = draw?.geometry, position = geometry?.attributes?.position, index = geometry?.index;
   if (owner?.parent !== root || !owner.matrixAutoUpdate || !draw?.isMesh || draw.isInstancedMesh ||
       !draw.visible || !draw.matrixAutoUpdate || (owner !== draw && (draw.parent !== owner || owner.children.length !== 1)) ||
       !near(owner.matrix, row.ownerMatrix) || !near(draw.matrix, row.drawMatrix) ||
       position?.count !== row.verts || index?.count !== row.indices) {
    throw Error('R10 motion receiver changed: ' + row.owner);
   }
   const [positionSHA256, indexSHA256] = await Promise.all([digest(position.array), digest(index.array)]);
   if (positionSHA256 !== row.positionSHA256 || indexSHA256 !== row.indexSHA256) {
    throw Error('R10 motion receiver geometry changed: ' + row.owner);
   }
   return {owner, draw, motion: row.motion};
  }));
  if (!isCurrent()) {
   claimed.delete(root);
   return null;
  }
  return {rows, isCurrent, release: () => claimed.delete(root)};
 } catch (error) {
  claimed.delete(root);
  throw error;
 }
}
