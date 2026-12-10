import {mountAuthoredHouseDrivewayHoldout} from './quality/authored-house-driveway-holdout.mjs';
import {mountLeftDarkRailReflection} from './quality/r10-left-dark-rail-reflection.mjs';
import {mountSharedGarageClock} from './quality/r10-shared-clock.mjs';
import {mountR10LowerFill} from './quality/r10-lower-fill.mjs';
import {R10_PIN} from './r10-asset-pin.mjs';
import {mountR10ConnectorInstancing} from './quality/r10-connector-instancing.mjs';
import {mountR10GarageHoldout} from './quality/r10-garage-holdout.mjs';
import {mountNarrowContactAo} from './quality/narrow-contact-ao.mjs';
import {prepareR10GarageRightClockIvory} from './quality/r10-garage-right-clock-ivory.mjs';
import {mountPrintMaterials} from './quality/r10-print-materials.mjs';
import {mountLeftSideContactAO} from './quality/left-side-contact-ao.mjs';
import {mountGarageRightSurfaceGlareAB} from './quality/garage-right-glare-ab.mjs';
import {mountGarageLeftWheel09} from './quality/garage-left-wheel09.mjs';
import {mountAuthoredV5GarageRearClip,mountAuthoredV5GarageRearDepth} from './quality/receiver-clip-trial/authored-garage-rear-clip.mjs';
import {mountGearBronzeResponse} from './quality/gear-bronze-response.mjs';
import {mountAuthoredNarrowFlankDepth} from './quality/receiver-clip-trial/authored-narrow-flank-depth.mjs';
import {mountGarageRightFrontClockTrial} from './quality/gr-clock-relief/gr-front-clock-trial.mjs';
import {mountNarrowCornerRecessFinish} from './quality/narrow-corner-recess-finish.mjs';
import {mountAuthoredSidePerimeterHoldout} from './quality/authored-side-perimeter-holdout.mjs';

const LOWER_FILL=Object.freeze({
  'garage-right':.82,'garage-left':.60,'left-side':.39,'right-side':.38,
  house:.37,narrow:.25,driveway:.22,
});
const privateGarageQuery = new URLSearchParams(globalThis.location?.search);
const garageRearMode = privateGarageQuery.get('garageRearHoldout');
const compareAuthoredGarage = garageRearMode === 'source' || garageRearMode === 'extended';
const replaceGarageDepth = garageRearMode === 'depth-replace';
const compareGarageDepth = replaceGarageDepth ||
  garageRearMode === 'depth-source' || garageRearMode === 'depth-extended';
export async function mountCandidateFeatures({T,gltf,wall,root,scope,signal,isCurrent,readBufferView,scene}) {
  const leases = [];
  let lowerFill,wheel09,frontClock,legacyGarageHoldout;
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
  if (wall === 'garage-right') {
    await begin('Garage Right glare trial', () => mountGarageRightSurfaceGlareAB({
      ...shared,scene,readBufferView,assetSHA256:R10_PIN.sha256,expectedAssetSHA256:R10_PIN.sha256,enabled:['frame'],
    }));
  }
  if (wall === 'garage-right') {
    await begin('Garage Right gear bronze response', () => mountGearBronzeResponse({...shared,assetSHA256:R10_PIN.sha256}));
  }
  if (wall === 'left-side' || wall === 'house') {
    await begin('Side gear bronze response', () => mountGearBronzeResponse({...shared,assetSHA256:R10_PIN.sha256}));
  }
  if (wall === 'left-side') {
    await begin('Left Side brick baked AO', () => mountLeftSideContactAO({
      ...shared,assetSHA256:R10_PIN.sha256,
    }));
  }
  if (wall === 'left-side' || wall === 'right-side') {
    await begin('Authored Side perimeter holdout', () => mountAuthoredSidePerimeterHoldout({
      ...shared,...pins,readBufferView,enabled:true,
    }));
  }
  if (wall.startsWith('garage-')) {
    await begin('shared garage clock', () => mountSharedGarageClock({...shared,readBufferView}));
  }
  if (wall === 'garage-right' &&
      reports['shared garage clock']) {
    await begin('Garage Right front clock', async () => {
      frontClock=await mountGarageRightFrontClockTrial({...shared,readBufferView,
        assetSHA256:R10_PIN.sha256,clockSHA256:reports['shared garage clock'].sha256});
      return frontClock;
    });
  }
  if (wall === 'garage-left' && reports['shared garage clock']) {
    await begin('Garage Left clock Wheel09', async () => {
      wheel09 = await mountGarageLeftWheel09({...shared,readBufferView,
        assetSHA256:R10_PIN.sha256,clockSHA256:reports['shared garage clock'].sha256});
      return wheel09;
    });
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
    await begin('Narrow authored flank', () => mountAuthoredNarrowFlankDepth({
      ...shared,...pins,readBufferView,enabled:true,
    }));
    await begin('Narrow corner recess finish', () => mountNarrowCornerRecessFinish({
      ...shared,...pins,readBufferView,enabled:true,
    }));
  }
  if (wall.startsWith('garage-')) {
    await begin('exterior holdout', async () => {
      legacyGarageHoldout = await mountR10GarageHoldout({...shared,...pins,enabled:true});
      return legacyGarageHoldout;
    }, lease => ({triangles:lease.exteriorTriangles,historicallyHeld:lease.historicallyHeld,depthActive:true}));
  }
  if (compareGarageDepth && wall.startsWith('garage-')) {
    await begin('Authored Garage four plane depth', () => mountAuthoredV5GarageRearDepth({
      ...shared,...pins,readBufferView,extendRear:replaceGarageDepth || garageRearMode === 'depth-extended',
      showWire:privateGarageQuery.get('garageHoldoutWire') === '1',
    }));
    if (replaceGarageDepth && reports['Authored Garage four plane depth']?.state === 'active' && legacyGarageHoldout) {
      legacyGarageHoldout.suspendHelperDepth();
      reports['exterior holdout'].depthActive = false;
    }
  }
  if ((!reports['Authored Garage four plane depth'] && wall === 'garage-right') ||
      (wall === 'garage-left' && compareAuthoredGarage)) {
    await begin(wall === 'garage-right' ? 'Garage Right rear receiver clip' : 'Garage Left rear receiver clip',
      () => mountAuthoredV5GarageRearClip({
      ...shared,...pins,readBufferView,enabled:true,extendRear:garageRearMode === 'extended',
      showWire:compareAuthoredGarage && privateGarageQuery.get('garageHoldoutWire') === '1',
    }));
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
  if (wall === 'house' || wall === 'driveway') {
    await begin('Authored House and Driveway perimeter', () => mountAuthoredHouseDrivewayHoldout({
      ...shared,...pins,readBufferView,enabled:true,extendRear:true,
    }));
  }
  return {
    update: () => lowerFill?.update(),
    sampleMotion: seconds => {wheel09?.sample(seconds);frontClock?.sample(seconds);},
    report: () => ({applied:{...reports,...(lowerFill?{'lower-wall lighting':lowerFill.report()}:null)},failures}),
    dispose() {
      for (const lease of leases.splice(0).reverse()) lease.dispose();
    },
  };
}


