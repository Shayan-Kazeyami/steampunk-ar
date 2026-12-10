import {R10_LINEAGE} from './r10-asset-pin.mjs?v=r12-assets';
import {mountR10RestoredHouseMotion} from './quality/r10-restored-house-motion.mjs?v=r12-assets';
import {mountR10RestoredNarrowCorners} from './quality/r10-restored-narrow-corners.mjs?v=r12-assets';
export {mountCandidateFeatures} from './candidate-features.mjs?v=r12-assets';

export async function mountRestoredMotion(options) {
  const mount = options.wall === 'house' ? mountR10RestoredHouseMotion :
    options.wall === 'narrow' ? mountR10RestoredNarrowCorners : null;
  if (!mount) return null;
  try {
    return await mount({...options,assetSHA256:R10_LINEAGE.assetSHA256,geometryLineage:R10_LINEAGE,optIn:true});
  } catch (error) {
    if (!options.signal?.aborted && options.isCurrent()) {
      console.warn('R10 candidate motion held', options.wall, error);
    }
    return null;
  }
}

