import pin from './house-motion-pin.mjs';
import {bindR12HouseInstruments} from './r12-house-instruments.mjs?v=r12-hn';
import {admitR10Motion} from './r10-motion-guard.mjs?v=r12-assets';

export async function mountR10RestoredHouseMotion(options = {}) {
 const admission = await admitR10Motion(pin, options);
 if (!admission) return null;
 const {T} = options;
 let instruments = null;
 try { instruments = await bindR12HouseInstruments(options); }
 catch (error) { console.warn('House instrument motion held', error); }
 if (!admission.isCurrent() || options.signal?.aborted) {
  instruments?.dispose();
  admission.release();
  return null;
 }
 const axis = new T.Vector3(0, 0, 1), q0 = new T.Quaternion();
 const q1 = new T.Quaternion(), delta = new T.Quaternion();
 const rows = admission.rows.map(({owner, motion}) => ({
  owner, motion, position: owner.position.clone(), quaternion: owner.quaternion.clone(),
  inverseOrigin: !motion.procedural && motion.rotation ? new T.Quaternion().fromArray(motion.rotation[0]).normalize().invert() : null
 }));
 let closed = false;
 function resetGears() {
  for (const {owner, position, quaternion} of rows) {
   owner.position.copy(position);
   owner.quaternion.copy(quaternion);
   owner.updateMatrix();
  }
 }
 function sample(t) {
  if (closed || !admission.isCurrent() || !Number.isFinite(t) || t < 0) return;
  resetGears();
  instruments?.sample(t);
  if (t === 0) return;
  const phase = (t % 16) * 2, k = Math.floor(phase), fraction = phase - k;
  for (const {owner, motion, quaternion, inverseOrigin} of rows) {
   if (inverseOrigin) {
    const origin = motion.translation[0], frame = motion.translation[k], next = motion.translation[k + 1];
    owner.position.x += frame[0] * (1 - fraction) + next[0] * fraction - origin[0];
    owner.position.y += frame[1] * (1 - fraction) + next[1] * fraction - origin[1];
    // The R10 receiver is already deeper than its historical rest. Keep its exact depth.
    q0.fromArray(motion.rotation[k]).normalize().slerp(q1.fromArray(motion.rotation[k + 1]).normalize(), fraction);
    delta.copy(inverseOrigin).multiply(q0);
   } else {
    delta.setFromAxisAngle(axis, motion.direction * 2 * Math.PI * (t % motion.durationSeconds) / motion.durationSeconds);
   }
   owner.quaternion.copy(quaternion).multiply(delta).normalize();
   owner.updateMatrix();
  }
 }
 function reset() { resetGears(); instruments?.reset(); }
 return Object.freeze({
  owners: Object.freeze([...pin.rows.map(row => row.owner), ...(instruments?.owners ?? [])]), sample, reset,
  dispose() { if (!closed) { resetGears(); instruments?.dispose(); closed = true; admission.release(); } }
 });
}
