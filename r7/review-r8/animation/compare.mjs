import {grR5HandClips} from './gr-hands.mjs';
import {grR5ExteriorClips} from './gr-exterior.mjs';
import {prepareR5GarageLeftActuators} from './gl-actuators.mjs';
const exact='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const poses=Object.freeze({front:Object.freeze([0,0]),oblique:Object.freeze([.34,.18]),side:Object.freeze([Math.PI/2,0])});
export {poses as MOTION_COMPARE_POSES};
export async function loadStagedMotion({T,renderer,gltf,wall,assetSHA,isCurrent=()=>true}){
 if(assetSHA!==exact)throw Error('Unverified R7 asset.');
 const need=async(fn)=>{
  try{return await fn();}catch(err){held.push(String(err));return null;}
 };
 const held=[];
 const root=gltf.scene.children[0];
 if(root?.userData.wall!==wall)throw Error('Wrong wall root.');
 const hands=wall==='garage-right'?await need(()=>grR5HandClips(T,gltf,wall,assetSHA,{cameraOff:true})):null;
 const exterior=wall==='garage-right'?await need(()=>grR5ExteriorClips(T,gltf,wall,assetSHA,{cameraOff:true})):null;
 let actuators=wall==='garage-left'?await need(()=>prepareR5GarageLeftActuators({T,renderer,gltf,root,verifiedSha:assetSHA,cameraOff:true})):null;
 if(!isCurrent()){actuators?.dispose();return null;}
 function clipCase(clips,description){
  const mixer=new T.AnimationMixer(gltf.scene),actions=clips.map(v=>mixer.clipAction(v));
  for(const a of actions) a.setLoop(T.LoopRepeat,Infinity);
  return {description,count:clips.length,apply(seconds){
   for(const a of actions)if(!a.isScheduled())a.reset().play();
   mixer.setTime(seconds);
  },reset(){mixer.stopAllAction();},dispose(){mixer.stopAllAction();mixer.uncacheRoot(gltf.scene);}};
 }
 const modes={};
 if(hands?.length)modes['gr-clock-hands']=clipCase(hands,'Garage Right clock hands. Earlier recovered motion at clock rates.');
 if(exterior?.length)modes['gr-legacy-exterior']=clipCase(exterior,'Two Garage Right exterior gears at earlier published rates. Optical review only.');
 if(actuators)modes['gl-demo-actuators']={count:7,description:'Garage Left demo only: three hands, two needles, two wheels.',
  apply:actuators.apply,reset:actuators.reset,dispose:actuators.dispose};
 return {modes,held,dispose(){for(const v of Object.values(modes))v.dispose();}};
}
// Hosts pause their own animation/FX clock before entering comparison. No AR, asset
// replacements, competing animation writers, or camera fitting happens here.
export function createMotionCompare({pauseWriters,restoreStock,setPose,draw,variants}){
 let active=null,dead=false;
 function reset(){active?.reset?.();active=null;restoreStock();}
 return Object.freeze({
  sample({view='front',variant='rest',seconds=0}={}){
   if(dead||!Object.hasOwn(poses,view)||!Number.isFinite(seconds)||seconds<0)throw Error('Invalid compare request.');
   if(variant!=='rest'&&!Object.hasOwn(variants,variant))throw Error('Animation unavailable on this wall.');
   pauseWriters();reset();
   setPose(...poses[view]);active=variant==='rest'?null:variants[variant];
   // Archive can override only its render callback and must not share any signed/variant writer.
   if(active?.draw)return active.draw(seconds,draw);
   active?.apply(seconds);
   return draw();
  },
  dispose(){if(dead)return;dead=true;reset();},
 });
}

