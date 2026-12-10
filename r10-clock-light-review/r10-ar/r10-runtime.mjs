import {mountR10RegisteredGlass} from './r10-xr-glass.mjs';
import {bindR5GarageSparks} from '../r10-preview/gr-sparks.mjs';
import {R10_LINEAGE,R10_PIN} from './r10-asset-pin.mjs';
import {prepareR10GarageMotion} from '../r10-preview/r10-garage-motion.mjs?v=r10-garage-gear-v2';
import {mountR5SideEffects} from '../r10-preview/r7-side-effects.mjs';
import {mountOriginalR5Cues} from '../r10-preview/pilot-fx/mount-original-r5-cues.mjs';
import {bindLegacyGears} from '../r10-preview/legacy-gear-motion.mjs';
import {mountR10TrackedHouseDrivewayFX} from '../r10-preview/r10-house-driveway-fx.mjs';
import {mountRestoredMotion} from './candidate-motion-and-features.mjs';
export async function mountR10Runtime({T,gltf,root,wall,assetSHA256,readBufferView,isCurrent,signal}={}){
 if(!isCurrent?.()||T?.REVISION!=='158'||root?.userData?.wall!==wall||gltf?.scene?.children?.[0]!==root||assetSHA256!==R10_PIN.sha256)return {};
 const out={}; let motion=null;
 const hold=(label,fn)=>{try{return fn();}catch(e){console.warn('R10 '+label+' held',e);return null;}};
 if(wall.startsWith('garage-')){
  out.glass=await mountR10RegisteredGlass({T,gltf,root,wall,assetSHA256,isCurrent,signal,authorizedRegisteredXR:true});
  if(!isCurrent()){out.glass?.dispose();return {};}
  try{motion=await prepareR10GarageMotion({T,gltf,root,wall,verifiedAssetSHA256:assetSHA256,readBufferView,verifiedOwnerSHA:'5cf2a096dfb678b45715c0ad3816ef0f8dd879f2f92aa751aa9b299f56b96155',protectedIDs:['n5']});}
  catch(e){console.warn('R10 archived garage motion held',e);}
  if(!isCurrent()){motion?.dispose();out.glass?.dispose();return {};}
  if(motion)out.archive={draw(t,frame){motion.apply(t);return frame();},dispose(){motion.dispose();}};
 }else if(['house','driveway','left-side','right-side'].includes(wall)){
  out.archive=hold('archived gear motion',()=>bindLegacyGears(T,root,wall,assetSHA256));
 }
 if(wall==='left-side'||wall==='right-side')out.effects=hold('side wall effects',()=>mountR5SideEffects(T,root,{includeSteam:true,validatedAssetSHA:assetSHA256}));
 if(wall==='garage-right'){
  const spark=hold('Garage Right sparks',()=>bindR5GarageSparks({T,gltf,json:gltf.parser.json,wall,verifiedSha:assetSHA256}));
  if(spark){let t=0;out.originalEffects={tick(x){if(x.tracked&&x.visible&&!x.reducedMotion){t+=x.dt;spark.frame(t);}},reset(){t=0;spark.reset();},dispose(){spark.dispose();},report(){return {signedGarageSparks:true};}};}
 }
 if(wall==='right-side'||wall==='narrow')out.originalEffects=hold('signed cues',()=>mountOriginalR5Cues({T,gltf,assetSHA256,authorized:true}));
 if(wall==='house'||wall==='driveway'){
  out.originalEffects=hold('House and Driveway cues',()=>mountR10TrackedHouseDrivewayFX({
   T,gltf,root,assetSHA256,geometryLineage:R10_LINEAGE,
  }));
 }
 if(wall==='house'||wall==='narrow'){
  const motion=await mountRestoredMotion({T,gltf,root,wall,isCurrent,signal});
  if(wall==='house')out.houseMotion=motion;
  if(wall==='narrow')out.narrowCorners=motion;
 }
 return out;
}
