import {mountOriginalR5Cues} from './pilot-fx/mount-original-r5-cues.mjs';
import {mountReviewFiveFX} from './pilot-fx/mount-review-five-fx.mjs';
import DEPTH from './pilot-fx/r6b-right-review-pin.mjs';
import PIN from './pilot-fx/exact-r5-cue-pins.mjs';
export const NARROW_HANDWHEEL_CLIP='V15 signed motion | narrow | NW | Marked six-spoke handwheel';
const DESCRIPTIONS={
 'right-side':{id:'right-original-sparks',label:'Preview effects: Right Side sparks',note:'Stock: four exact sparks. R6-B: two review-only sparks follow their translated contact surfaces; S4/S6 are held.'},
 narrow:{id:'narrow-original-puff',label:'Preview effects: Narrow steam puff',note:'Only with the real signed handwheel, for its first three seconds. Use Signed playback and Reset motion to replay.'}
};
export function createFXReview({T,gltf,wall,sha,render=()=>{}}){
 const spec=DESCRIPTIONS[wall],items=spec?[Object.freeze({...spec})]:[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),host=new AbortController();
 const root=gltf?.scene?.children?.[0],receivers=new Map();
 if(wall==='right-side')root?.traverse?.(o=>{const id=o.userData?.sourceId;if(!DEPTH.some(v=>v.sourceId===id))return;receivers.set(id,receivers.has(id)?null:o);});
 const near=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-8);
 const where=()=>{
  if(wall!=='right-side')return 'stock';
  const everything=k=>DEPTH.every(r=>{const o=receivers.get(r.sourceId);return o?.parent===root&&near(o.position.toArray(),r[k]);});
  return everything('before')?'stock':everything('after')?'r6b':'unverified';
 };
 let lease=null,last=null,layout=null,enabled=false,dead=false,state=spec?'off':'not-applicable',error=null,raf=0,previewAt=null,localPreview=false;
 function reset(){last=null;lease?.reset();}
 function stop(){lease?.dispose();lease=null;last=null;layout=null;}
 function stopPreview(){if(raf)cancelAnimationFrame(raf);raf=0;previewAt=null;localPreview=false;}
 function stopAndReport(reason){reset();state=enabled?reason:state;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview();stopAndReport('hidden');}},{signal:host.signal});
 reduced.addEventListener('change',()=>{if(reduced.matches){stopPreview();stopAndReport('reduced-motion');}},{signal:host.signal});
 function ensure(){
  const use=where();
  if(lease&&use===layout)return true;
  if(!lease&&use===layout&&state==='held')return false;
  stop();layout=use;
  try{
   if(use==='unverified'||sha!==PIN.assetSHA256||gltf?.scene?.children?.length!==1||root?.userData?.wall!==wall)throw Error('Unsupported asset or staged pose; exact FX held');
   const f=use==='r6b'?mountReviewFiveFX:mountOriginalR5Cues;
   lease=f({T,gltf,assetSHA256:sha,authorized:true,layout:use});state='ready';error=null;return true;
  }catch(e){state='held';error=String(e?.message??e);return false;}
 }
 function set(id,value){
  if(dead||id!==spec?.id)return false;
  if(!value){enabled=false;state='off';error=null;stopPreview();stop();render();return true;}
  enabled=true;const ok=ensure();if(ok)render();return ok;
 }
 function advance(timeSeconds,playing,signed={}){
  if(dead||!enabled)return false;
  if(!ensure())return false;
  if(document.hidden||reduced.matches||!playing){
   const next=document.hidden?'hidden':reduced.matches?'reduced-motion':'paused';
   if(state!==next)stopAndReport(next);
   return false;
  }
  if(!Number.isFinite(timeSeconds)||timeSeconds<0)return false;
  if(last!==null&&timeSeconds+1e-9<last)reset();
  const dt=last===null?0:Math.min(.1,Math.max(0,timeSeconds-last));last=timeSeconds;
  const h=signed.handwheel;
  const verified=wall!=='narrow'||(h?.clipName===NARROW_HANDWHEEL_CLIP&&typeof h?.playing==='boolean'&&Number.isFinite(h?.elapsed)&&h.elapsed>=0);
  if(!verified){if(state!=='waiting-for-signed-handwheel')stopAndReport('waiting-for-signed-handwheel');return false;}
  try{
   const ok=lease.tick({dt,tracked:true,visible:true,reducedMotion:false,handwheelSeconds:wall==='narrow'?h.elapsed:undefined,handwheelPlaying:wall==='narrow'?h.playing:false});
   state=ok?'running':wall==='narrow'&&h.elapsed>=3?'complete':'ready';
   return ok;
  }catch(e){stop();state='held';error=String(e?.message??e);return false;}
 }
 function tick(time,playing,signed){if(!localPreview)return advance(time,playing,signed);return false;}
 // Optional explicit button API for the host. A Right FX-only sample can run alongside archived/scrubbed geometry.
 // Narrow has no substitute clock: the caller must restore/restart the real signed action.
 function preview({restartSignedHandwheel}={}){
  if(!spec||dead||reduced.matches||document.hidden)return false;
  if(wall==='narrow'){
   if(typeof restartSignedHandwheel!=='function'){state='waiting-for-signed-handwheel';return false;}
   if(!set(spec.id,true))return false;
   reset();restartSignedHandwheel();return true;
  }
  localPreview=true;
  if(!set(spec.id,true)){stopPreview();return false;}
  if(raf)cancelAnimationFrame(raf);
  reset();previewAt=null;
  const frame=now=>{
   raf=0;
   if(!localPreview||dead||document.hidden||reduced.matches){stopPreview();reset();return;}
   previewAt??=now;const t=(now-previewAt)/1000;
   if(t>=8){stopPreview();stopAndReport('complete');render();return;}
   advance(t,true);render();raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);return true;
 }
 function report(){return {enabled,state,error,localPreview,layout,heldCues:layout==='r6b'?['spark-4','spark-6']:[],...(lease?.report()??{})};}
 function dispose(){if(dead)return;dead=true;enabled=false;state='disposed';host.abort();stopPreview();stop();}
 return Object.freeze({items:Object.freeze(items),set,tick,preview,report,dispose});
}
