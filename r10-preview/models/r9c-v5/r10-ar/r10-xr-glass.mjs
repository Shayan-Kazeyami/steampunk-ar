import {mountR10TrackedGarageOptics} from './r10-signed-glass-core.mjs';
import {R10_OPTICS_MANIFEST} from './r10-optics-manifest.mjs';
export async function mountR10RegisteredGlass({
 T, gltf, root, wall, assetSHA256, isCurrent, signal,
 authorizedRegisteredXR=false, assetBase=new URL('../r5/glass/assets/',import.meta.url)
}={}){
 if(!authorizedRegisteredXR||!['garage-right','garage-left'].includes(wall)||
    gltf?.scene?.children?.length!==1||gltf?.scene?.children?.[0]!==root||
    assetSHA256!==R10_OPTICS_MANIFEST.sourceSha256||!isCurrent?.())return null;
 // Must be called while the exact validated GLTF root is still in its authored world.
 try{
  return await mountR10TrackedGarageOptics({T,root,wall,verifiedModelSHA:assetSHA256,
    signal,isCurrent,assetBase,manifest:R10_OPTICS_MANIFEST,scope:'r10-registered-xr-only'});
 }catch(error){
  if(isCurrent())console.warn('Signed R10 tracked optics held; retaining native glass.',error);
  return null;
 }
}

