import {mountR10HistoricalHouseDrivewayFX} from './r10-house-driveway-fx.mjs?v=r12-hn';
import {bindR5GarageSparks} from './gr-sparks.mjs?v=r12-assets';
import {createCameraOffGarageOptics} from './camera-off-glass-hook.mjs?v=r12-assets';
import {R10_OPTICS_MANIFEST} from './r10-optics-manifest.mjs';
import {prepareR10GarageMotion} from './r10-garage-motion.mjs?v=r12-assets';
import {mountR5SideEffects} from './r7-side-effects.mjs?v=r12-assets';
import {mountOriginalR5Cues} from './pilot-fx/mount-original-r5-cues.mjs?v=r12-hn';
import {R10_LINEAGE} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {mountRestoredMotion, mountCandidateFeatures} from '../r10-ar/candidate-motion-and-features.mjs?v=r12-hn';
import {bindLegacyGears} from './legacy-gear-motion.mjs?v=r12-assets';
import {mountGarageRightProjectedSteam} from '../r10-ar/garage-right-projected-steam.mjs?v=r12-assets';
import {mountDrivewayProjectedSteam} from './driveway-projected-steam.mjs?v=r12-assets';
import {mountRightSideProjectedSteam} from './right-side-projected-steam.mjs?v=r12-assets';

const archiveWalls=new Set(['driveway','house','left-side','right-side']);
const handwheelName='V15 signed motion | narrow | NW | Marked six-spoke handwheel';

export function createPreviewLegacy({T,render,getScene,getSignedSeconds,advanceSigned,signal}){
 const optics=createCameraOffGarageOptics({T,manifest:R10_OPTICS_MANIFEST,assetBase:new URL('../r5/glass/assets/',import.meta.url),render,onStatus:info=>{if(active)active.glassStatus=info}});
 let playing=false;
 let active=null,gen=0,raf=0,last=null,elapsed=0,signedLast=0;
 function stop(){
  if(raf)cancelAnimationFrame(raf);raf=0;last=null;elapsed=0;signedLast=0;
  optics.step(0);active?.history?.reset();active?.garage?.reset();active?.sparks?.reset();active?.smoke?.reset();active?.side?.stop();active?.cues?.reset();active?.house?.reset();active?.corners?.sample(0);active?.features?.sampleMotion(0);
 }
 function release(){
  gen++;stop();optics.detach();
  if(active){active.features?.dispose();active.history?.dispose();active.garage?.dispose();active.sparks?.dispose();active.smoke?.dispose();active.side?.dispose();active.cues?.dispose();active.house?.dispose();active.corners?.dispose();active=null;}
 }
 function pause(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;}
 function schedule(){
  if(!raf&&active&&!signal.aborted&&!document.hidden&&playing)raf=requestAnimationFrame(step);
 }
 function step(now){
  raf=0;if(!active||signal.aborted||document.hidden||!playing)return;
  const dt=last===null?0:Math.max(0,Math.min(.1,(now-last)/1000));last=now;elapsed+=dt;
  advanceSigned(dt);
  const signed=getSignedSeconds();
  if(signed<signedLast)active.cues?.reset();
  optics.step(elapsed);active.history?.tick(elapsed,true);active.garage?.apply(elapsed);
  active.garage?.updateClock();
  active.sparks?.frame(elapsed);
  active.smoke?.step(elapsed);
  active.side?.update(elapsed,true);
  active.cues?.tick({dt,tracked:true,visible:true,reducedMotion:false,handwheelSeconds:signed,handwheelPlaying:active.hasHandwheel&&signed>signedLast});
  active.house?.sample(elapsed);active.corners?.sample(elapsed);signedLast=signed;
  active.features?.sampleMotion(elapsed);
  render();schedule();
 }
 function visibility(){pause();schedule();}
 document.addEventListener('visibilitychange',visibility,{signal});
 function admitted(label,fn){
  try{return fn();}catch(e){console.warn(label+' unavailable in this preview:',e);return null;}
 }
 return {
  async attach(gltf,key,sha,readBufferView){
   release();if(signal.aborted)return;
   const id=gen,root=gltf.scene.children[0];
   const a={features:null,history:null,isGarage:key.startsWith("garage-"),garage:null,glassStatus:null,sparks:null,smoke:null,side:null,cues:null,house:null,corners:null,archive:null,hasHandwheel:gltf.animations.some(c=>c.name===handwheelName)};
   const isCurrent=()=>id===gen&&!signal.aborted;
   active=a;
   if(key==='garage-right'){
    a.sparks=admitted('Garage Right signed sparks',()=>bindR5GarageSparks({T,gltf,json:gltf.parser.json,wall:key,verifiedSha:sha}));
   }
   const smokeMount=key==='garage-right'?mountGarageRightProjectedSteam:
    key==='driveway'?mountDrivewayProjectedSteam:
    key==='right-side'?mountRightSideProjectedSteam:null;
   if(smokeMount){
    try {
     const smoke=await smokeMount({T,gltf,root,assetSHA256:sha,readBufferView,signal,isCurrent});
     if(!isCurrent()){smoke?.dispose();return;}
     a.smoke=smoke;
    } catch(e) { console.warn('Projected steam held',key,e); }
    if(!isCurrent())return;
   }
   if(key==='left-side'||key==='right-side')a.side=admitted('Side effects',()=>mountR5SideEffects(T,root,{includeSteam:true,validatedAssetSHA:sha,cameraOff:true}));
   if(key==='right-side'||key==='narrow')a.cues=admitted('Original effects',()=>mountOriginalR5Cues({T,gltf,assetSHA256:sha,authorized:true}));
   if(archiveWalls.has(key))a.archive=admitted('Archived gears',()=>bindLegacyGears(T,root,key,sha));
   if(key==='house'||key==='driveway')a.history=admitted('Historical effects',()=>mountR10HistoricalHouseDrivewayFX({T,gltf,root,assetSHA256:sha,cameraOff:true,geometryLineage:R10_LINEAGE}));
   if(a.isGarage){
    try{const lease=await prepareR10GarageMotion({T,gltf,root,wall:key,verifiedAssetSHA256:sha,readBufferView,signal,isCurrent,
     allowGarageLeftSteam:true,verifiedOwnerSHA:'5cf2a096dfb678b45715c0ad3816ef0f8dd879f2f92aa751aa9b299f56b96155',protectedIDs:['n5']});if(!isCurrent()){lease?.dispose();return;}a.garage=lease;}
    catch(e){console.warn('R10 archive garage motion held:',e);}
    await optics.attach({root,wall:key,verifiedModelSHA:sha,signal});
   }
   const motion=await mountRestoredMotion({T,gltf,root,wall:key,signal,isCurrent});
   if(!isCurrent()){motion?.dispose();return;}
   if(key==='house')a.house=motion;
   if(key==='narrow')a.corners=motion;
   const features=await mountCandidateFeatures({T,gltf,root,wall:key,scope:'detached-review',signal,isCurrent,readBufferView,scene:getScene()});
   if(!isCurrent()){features.dispose();return;}
   a.features=features;
   schedule();
  },
  draw(drawFrame){active?.features?.update();return active?.archive?active.archive.draw(elapsed,drawFrame):drawFrame();},
  report(){return {elapsed,life:!!active,garage:!!active?.garage,garageMotion:active?.garage?.report()??null,glass:active?.glassStatus??null,paneTrials:optics.report(),sparks:!!active?.sparks,projectedSteam:active?.smoke?.report()??null,side:!!active?.side,cues:!!active?.cues,house:!!active?.house,archive:!!active?.archive,corners:!!active?.corners,quality:active?.features?.report()??null,history:active?.history?.report()??null};},
  setPlaying(on){playing=on;if(on){active?.garage?.updateClock();schedule();}else pause();},
  reset(){stop();schedule();},
  release,
 };
}

