import pin from './narrow-motion-pin.mjs';
import {admitR10Motion} from './r10-motion-guard.mjs?v=r12-assets';

export async function mountR10RestoredNarrowCorners(options = {}) {
 const admission = await admitR10Motion(pin, options);
 if (!admission) return null;
 const {T} = options;
 const rotation = new T.Matrix4();
 const rows = admission.rows.map(({owner, draw, motion}) => {
  const base = draw.matrix.clone();
  const pre = owner.matrix.clone().invert().multiply(new T.Matrix4().makeTranslation(...motion.center));
  const post = new T.Matrix4().makeTranslation(...motion.center.map(v => -v)).multiply(owner.matrix).multiply(base);
  return {draw, base, auto: draw.matrixAutoUpdate, pre, post, axis: new T.Vector3(...motion.axis).normalize(), rate: motion.rate};
 });
 let closed = false;
 function reset() {
  for (const row of rows) {
   row.draw.matrixAutoUpdate = row.auto;
   row.draw.matrix.copy(row.base);
   row.draw.matrixWorldNeedsUpdate = true;
  }
 }
 function sample(t) {
  if (closed || !admission.isCurrent() || !Number.isFinite(t) || t < 0) return;
  if (t === 0) { reset(); return; }
  for (const row of rows) {
   row.draw.matrixAutoUpdate = false;
   rotation.makeRotationAxis(row.axis, (t * row.rate) % (2 * Math.PI));
   row.draw.matrix.copy(row.pre).multiply(rotation).multiply(row.post);
   row.draw.matrixWorldNeedsUpdate = true;
  }
 }
 return Object.freeze({
  owners: Object.freeze(pin.rows.map(row => row.owner)), sample, reset,
  dispose() { if (!closed) { reset(); closed = true; admission.release(); } }
 });
}
