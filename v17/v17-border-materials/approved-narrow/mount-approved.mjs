import {loadNarrowBorderDonors} from './load-narrow-donors.mjs';

export async function mountApprovedBorders({T,assembly,manifest,map,wallId,assetRoot,signal,still,redraw}){
 const bankPins=map.byWall[wallId],bankSHA=bankPins.fallback.sha256;
 const common={T,assembly,manifest,sceneSHA:map.sceneSHA256,wallId,cameraOff:true,bankSHA,variant:map.variant,still,redraw,signal};
 let donors,rail,corners,disposed=false;
 const check=()=>{signal.throwIfAborted();if(!still())throw Error('Border wall switched');};
 const dispose=()=>{
  if(disposed)return;disposed=true;
  try{corners?.dispose();}finally{try{rail?.dispose();}finally{donors?.dispose();redraw();}}
 };
 try{
  if(wallId==='driveway'){
   const x=await import('./house-driveway/driveway-narrow.mjs');check();
   rail=await x.stageDrivewayPerimeterTrial({...common,banks:{fallback:bankSHA},assetsURL:assetRoot,stillCurrent:still});
  }else{
   donors=await loadNarrowBorderDonors({T,assetRoot,signal});check();
   if(wallId.startsWith('garage')){
    const x=await import('./garages/v17-garage-rail-finishes.mjs');check();
    rail=await x.prepareV17NarrowGarageBorders({...common,tiles:donors});
   }else if(wallId==='house'){
    const x=await import('./house-driveway/house-narrow.mjs');check();
    rail=await x.stageHouseNarrow({...common,dark:donors.dark,bronze:donors.bronze,bankPins,isCurrent:still,approvedReview:true});
   }else if(wallId==='left-side'||wallId==='right-side'){
    const [x,z]=await Promise.all([import('./side-rails/v17-side-rails-narrow.mjs'),import('./side-corners/v17-side-corner-finishes.mjs')]);check();
    rail=await x.stageSideRailFinishes({...common,assetsURL:assetRoot});check();
    corners=z.stageSideCornerFinishes({...common,bankSHA:bankPins.v07_sources.sha256,bronze:donors.cornerMaps,repeatPerWallUnit:1.043});
   }
  }
  check();
  if(!rail||((wallId==='left-side'||wallId==='right-side')&&!corners))throw Error('Approved border receiver not available');
  const mounted=rail.set(true), mountedCorners=corners?.set(true);
  redraw();
  return {dispose,report:()=>({wallId,mode:'approved-narrow',rail:rail.report?.()??mounted,corners:corners?.report?.()??mountedCorners})};
 }catch(e){dispose();throw e;}
}
