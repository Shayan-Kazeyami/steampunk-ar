import {mountLeftDarkRailReflection} from './quality/r10-left-dark-rail-reflection.mjs';
import {mountSharedGarageClock} from './quality/r10-shared-clock.mjs';
import {mountR10LowerFill} from './quality/r10-lower-fill.mjs';
import {R10_PIN} from './r10-asset-pin.mjs';
import {mountR10ConnectorInstancing} from './quality/r10-connector-instancing.mjs';
import {mountR10GarageHoldout} from './quality/r10-garage-holdout.mjs';
import {mountNarrowContactAo} from './quality/narrow-contact-ao.mjs';
import {prepareR10GarageRightClockIvory} from './quality/r10-garage-right-clock-ivory.mjs';
import {mountPrintMaterials} from './quality/r10-print-materials.mjs';

const LOWER_FILL=Object.freeze({
  'garage-right':.82,'garage-left':.60,'left-side':.39,'right-side':.38,
  house:.37,narrow:.25,driveway:.22,
});
export async function mountCandidateFeatures({T,gltf,wall,root,scope,signal,isCurrent,readBufferView,scene}) {
  const leases = [];
  let lowerFill;
  const reports = {};
  const failures = [];
  const pins = {verifiedAssetSHA:R10_PIN.sha256,admittedAssetSHA:R10_PIN.sha256};
  const shared = {T,gltf,wall,root,scope,signal,isCurrent};
  const live = () => !signal?.aborted && isCurrent();

  async function begin(name, mount, observe = lease => lease.report?.() ?? true) {
    if (!live()) return;
    try {
      const lease = await mount();
      if (!lease) return;
      if (!live()) {
        lease.dispose();
        return;
      }
      leases.push(lease);
      reports[name] = observe(lease);
    } catch (error) {
      if (live()) {
        failures.push({feature:name,reason:error.message});
        console.warn('R10 candidate feature held', name, error);
      }
    }
  }

  await begin('print materials', () => mountPrintMaterials({...shared,assetSHA256:R10_PIN.sha256}));
  if (wall.startsWith('garage-')) {
    await begin('shared garage clock', () => mountSharedGarageClock({...shared,readBufferView}));
  }
  if (wall === 'garage-right' && !reports['shared garage clock']) {
    await begin('ivory clock disc', () => prepareR10GarageRightClockIvory({...shared,verifiedModelSHA:R10_PIN.sha256,readBufferView}), lease => {
      lease.apply();
      return {dialNode:lease.dialNode};
    });
  }
  if (wall === 'narrow') {
    await begin('narrow liner baked AO', () => mountNarrowContactAo({...shared,
      assetSHA256:R10_PIN.sha256,expectedAssetSHA256:R10_PIN.sha256,strength:.35}));
  }
  if (wall.startsWith('garage-')) {
    await begin('exterior holdout', () => mountR10GarageHoldout({...shared,...pins,enabled:true}),
      lease => ({triangles:lease.exteriorTriangles,historicallyHeld:lease.historicallyHeld}));
  }
  if (wall !== 'narrow') {
    await begin('connector instances', () => mountR10ConnectorInstancing({...shared,...pins,enabled:true}),
      lease => ({placements:lease.placements,batches:lease.batches}));
  }
  if (wall === 'left-side' && scope === 'detached-review') {
    await begin('Left Side dark rail reflection', () => mountLeftDarkRailReflection({
      ...shared, scene, assetSHA256:R10_PIN.sha256,
    }));
  }
  await begin('lower-wall lighting', () => {
    lowerFill=mountR10LowerFill({...shared,strength:LOWER_FILL[wall]});
    return lowerFill;
  });
  return {
    update: () => lowerFill?.update(),
    report: () => ({applied:{...reports,...(lowerFill?{'lower-wall lighting':lowerFill.report()}:null)},failures}),
    dispose() {
      for (const lease of leases.splice(0).reverse()) lease.dispose();
    },
  };
}


