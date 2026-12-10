import {bindR5GarageSparks} from './gr-sparks.mjs';
import {mountR5SideEffects} from './r7-side-effects.mjs';
import {mountOriginalR5Cues} from './pilot-fx/mount-original-r5-cues.mjs';
import {stageNarrowCorners} from './narrow-corners.mjs';
import {prepareR5HouseMotion} from './house-r5-motion.mjs';
import {bindLegacyGears} from './legacy-gear-motion.mjs';

const archiveWalls=new Set(['driveway','house','left-side','right-side']);
const handwheelName='V15 signed motion | narrow | NW | Marked six-spoke handwheel';

export function createPreviewLegacy({T,render,getSignedSeconds,signal}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=null,gen=0,raf=0,last=null,elapsed=0,signedLast=0;
 function stop(){
  if(raf)cancelAnimationFrame(raf);raf=0;last=null;elapsed=0;signedLast=0;
  active?.sparks?.reset();active?.side?.stop();active?.cues?.reset();active?.house?.reset();active?.corners?.sample(0);
 }
 function release(){
  gen++;stop();
  if(active){active.sparks?.dispose();active.side?.dispose();active.cues?.dispose();active.house?.dispose();active.corners?.dispose();active=null;}
 }
 function schedule(){
  if(!raf&&active&&!signal.aborted&&!document.hidden&&!reduced.matches&&(active.sparks||active.side||active.cues||active.house||active.corners||active.archive))raf=requestAnimationFrame(step);
 }
 function step(now){
  raf=0;if(!active||signal.aborted||document.hidden||reduced.matches)return;
  const dt=last===null?0:Math.max(0,Math.min(.1,(now-last)/1000));last=now;elapsed+=dt;
  const signed=getSignedSeconds();
  if(signed<signedLast)active.cues?.reset();
  active.sparks?.frame(elapsed);
  active.side?.update(elapsed,true);
  active.cues?.tick({dt,tracked:true,visible:true,reducedMotion:false,handwheelSeconds:signed,handwheelPlaying:active.hasHandwheel&&signed>signedLast});
  active.house?.sample(elapsed);active.corners?.sample(elapsed);signedLast=signed;
  render();schedule();
 }
 function visibility(){stop();render();schedule();}
 document.addEventListener('visibilitychange',visibility,{signal});
 reduced.addEventListener('change',visibility,{signal});
 function admitted(label,fn){
  try{return fn();}catch(e){console.warn(label+' unavailable in this preview:',e);return null;}
 }
 return {
  async attach(gltf,key,sha){
   release();if(signal.aborted)return;
   const id=gen,root=gltf.scene.children[0];
   const a={sparks:null,side:null,cues:null,house:null,corners:null,archive:null,hasHandwheel:gltf.animations.some(c=>c.name===handwheelName)};
   active=a;
   if(key==='garage-right')a.sparks=admitted('Garage Right signed sparks',()=>bindR5GarageSparks({T,gltf,json:gltf.parser.json,wall:key,verifiedSha:sha}));
   if(key==='left-side'||key==='right-side')a.side=admitted('Side effects',()=>mountR5SideEffects(T,root,{includeSteam:true,validatedAssetSHA:sha}));
   if(key==='right-side'||key==='narrow')a.cues=admitted('Original effects',()=>mountOriginalR5Cues({T,gltf,assetSHA256:sha,authorized:true}));
   if(key==='narrow')a.corners=admitted('Narrow corner motion',()=>stageNarrowCorners(T,root,sha));
   if(archiveWalls.has(key))a.archive=admitted('Archived gears',()=>bindLegacyGears(T,root,key,sha));
   if(key==='house')try{
    const lease=await prepareR5HouseMotion({T,root,assetSHA256:sha,isCurrent:()=>id===gen&&!signal.aborted});
    if(id!==gen||signal.aborted){lease?.dispose();return;}a.house=lease;
   }catch(e){if(id===gen&&!signal.aborted)console.warn('House motion unavailable in this preview:',e);}
   if(id===gen&&!signal.aborted)schedule();
  },
  draw(drawFrame){return active?.archive?active.archive.draw(elapsed,drawFrame):drawFrame();},
  release,
 };
}

