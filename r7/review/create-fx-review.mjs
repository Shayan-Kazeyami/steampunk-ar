import {mountOriginalR5Cues} from './pilot-fx/mount-original-r5-cues.mjs';
import PIN from './pilot-fx/exact-r5-cue-pins.mjs';
export const NARROW_HANDWHEEL_CLIP='V15 signed motion | narrow | NW | Marked six-spoke handwheel';
const DESCRIPTIONS={
 'right-side':{id:'right-original-sparks',label:'Right Side: original sparks (4)',note:'S1, S3, S4 and S6. Turn off R6-B staged depth first: two receiver positions differ in that draft.'},
 narrow:{id:'narrow-original-puff',label:'Narrow: original steam puff',note:'One puff during the first three seconds of the signed handwheel. Reset signed motion to replay it.'}
};
// Standalone 3D review only. Caller has verified the exact R7 model digest and decoded exactly one wall.
export function createFXReview({T,gltf,wall,sha,render=()=>{}}){
 const spec=DESCRIPTIONS[wall],items=spec?[Object.freeze({...spec})]:[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const host=new AbortController();
 let lease=null,last=null,enabled=false,dead=false,state=spec?'off':'not-applicable',error=null;
 function reset(){last=null;lease?.reset();}
 function stop(){lease?.dispose();lease=null;last=null;}
 function stopAndReport(reason){reset();state=enabled?reason:state;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAndReport('hidden');},{signal:host.signal});
 reduced.addEventListener('change',()=>{if(reduced.matches)stopAndReport('reduced-motion');},{signal:host.signal});
 function set(id,value){
  if(dead||id!==spec?.id)return false;
  if(!value){enabled=false;state='off';error=null;stop();render();return true;}
  if(enabled&&lease)return true;
  try{
   if(sha!==PIN.assetSHA256||gltf?.scene?.children?.length!==1||gltf.scene.children[0]?.userData?.wall!==wall)throw Error('Wrong asset or wall identity');
   lease=mountOriginalR5Cues({T,gltf,assetSHA256:sha,authorized:true});
   enabled=true;state='ready';error=null;
  }catch(e){stop();enabled=false;state='held';error=String(e?.message??e);return false;}
  render();return true;
 }
 function tick(timeSeconds,playing,signed={}){
  if(dead||!enabled||!lease)return false;
  if(document.hidden||reduced.matches||!playing){
   const next=document.hidden?'hidden':reduced.matches?'reduced-motion':'paused';
   if(state!==next)stopAndReport(next);
   return false;
  }
  if(!Number.isFinite(timeSeconds)||timeSeconds<0)return false;
  // Prevent catch-up bursts after a background frame or an explicit timeline rewind.
  if(last!==null&&timeSeconds+1e-9<last)reset();
  const dt=last===null?0:Math.min(.1,Math.max(0,timeSeconds-last));
  last=timeSeconds;
  const h=signed.handwheel;
  const verified=wall!=='narrow'||(h?.clipName===NARROW_HANDWHEEL_CLIP&&typeof h?.playing==='boolean'&&Number.isFinite(h?.elapsed)&&h.elapsed>=0);
  if(!verified){if(state!=='waiting-for-signed-handwheel')stopAndReport('waiting-for-signed-handwheel');return false;}
  try{
   const ok=lease.tick({dt,tracked:true,visible:true,reducedMotion:false,
    handwheelSeconds:wall==='narrow'?h.elapsed:undefined,handwheelPlaying:wall==='narrow'?h.playing:false});
   state=ok?'running':wall==='narrow'&&h.elapsed>=3?'complete':'ready';
   return ok;
  }catch(e){stop();enabled=false;state='held';error=String(e?.message??e);return false;}
 }
 function report(){return {enabled,state,error,...(lease?.report()??{})};}
 function dispose(){if(dead)return;dead=true;enabled=false;state='disposed';host.abort();stop();}
 return Object.freeze({items:Object.freeze(items),set,tick,report,dispose});
}
