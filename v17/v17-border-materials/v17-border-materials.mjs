import {prepareGarageBorderFinish} from './garage/garage-border-review.mjs';
import {prepareHouseBorderFinish} from './house/house-border-finish.mjs';
import {prepareSideBorderFinish} from './sides/side-border-finish.mjs';
import {prepareRightSideSharedBorderTrial} from './sides/right-side-shared-border-trial.mjs';
import {stageDrivewayPerimeterTrial} from './driveway/driveway-perimeter-trial.mjs';
// V17 draft entry point. Call after Z and the existing Garage material leases.
export async function mountV17BorderMaterials({T,assembly,manifest,map,wallId,
 sharedTileParent,reviewOnly=false,cameraOff,allowSharedTrials=false,signal,still=()=>true,redraw=()=>{}}){
 if(reviewOnly!==true||cameraOff!==true||map?.variant!=='compact'||!still()||signal?.aborted)
   throw Error('V17 border materials require an active separate compact review');
 const b=map.byWall[wallId], fallback=b?.fallback?.sha256, scene=map.sceneSHA256;
 const common={T,assembly,manifest,wallId,cameraOff,signal,still,redraw};
 if(wallId==='narrow')
   return {report:()=>({wallId,mode:'preserve signed existing textures; patched liner is mounted by existing viewer'}),dispose(){}};
 if(!fallback)throw Error('Missing verified fallback bank');
 assembly.anchor.updateWorldMatrix(true,true);
 let lease,mode='authored';
 try{
  if(wallId==='garage-left'||wallId==='garage-right'){
   lease=await prepareGarageBorderFinish({...common,sceneSHA:scene,bankSHA:fallback,variant:'compact',lowerSheen:false});
   if(wallId==='garage-right')mode='existing authored finishes; no color adjustment';
  }else if(wallId==='house'){
   lease=await prepareHouseBorderFinish({...common,sceneSHA:scene,bankPins:b,variant:'compact',isCurrent:still,approvedReview:true});
  }else if(wallId==='left-side'){
   lease=await prepareSideBorderFinish({...common,verifiedSceneSHA256:scene,verifiedFallbackSHA256:fallback});
  }else if((wallId==='right-side'||wallId==='driveway')&&allowSharedTrials){
   const tile=new URL(sharedTileParent,location.href);
   if(!tile.href.endsWith('/')||tile.origin!==location.origin)throw Error('Expected current shared tile parent URL');
   mode='shared texture trial; no archived print parity claim';
   if(wallId==='right-side')lease=await prepareRightSideSharedBorderTrial({...common,verifiedSceneSHA256:scene,
      verifiedFallbackSHA256:fallback,assetsURL:new URL('narrow-middle-tile/',tile).href});
   else lease=await stageDrivewayPerimeterTrial({...common,sceneSHA:scene,banks:{fallback},
      assetsURL:tile.href,stillCurrent:still});
  }else{
   return {report:()=>({wallId,mode:'unchanged; review trial not selected'}),dispose(){}};
  }
  if(!still()||signal?.aborted)throw Error('V17 border build switched walls during mount');
  lease.set(true);redraw();
  return {report:()=>({wallId,mode,details:lease.report?.()}),dispose(){try{lease.dispose();}finally{redraw();}}};
 }catch(e){lease?.dispose();throw e;}
}
