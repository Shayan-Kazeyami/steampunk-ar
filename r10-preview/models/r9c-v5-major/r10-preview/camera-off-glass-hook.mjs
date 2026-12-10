import {mountSignedMergedGarageOptics} from './r8-merged-signed-optics.mjs?v=r12-assets';
import {R9C_OPTICS_MANIFEST} from './r9c-optics-manifest.mjs';

const accepted = new Set(['garage-left','garage-right']);

// Camera-off route only. Existing signed-motion/effects continue to own clocks.
export function createCameraOffGarageOptics({
 T, manifest=R9C_OPTICS_MANIFEST, assetBase = new URL('../r5/glass/assets/', import.meta.url),
 onStatus = ()=>{}, render = ()=>{}
}) {
 let generation=0, lease=null, pending=null;
 function detach(){
  generation++;
  pending?.abort();pending=null;
  lease?.dispose();lease=null;
 }
 async function attach({root,wall,verifiedModelSHA,signal}){
  detach();
  if(!accepted.has(wall))return null;
  if(verifiedModelSHA!==manifest?.sourceSha256){
   onStatus('held','The glass shader was not admitted for these model bytes.');
   return null;
  }
  const mine=generation, controller=pending=new AbortController();
  const forwardAbort=()=>controller.abort(signal?.reason);
  if(signal?.aborted) forwardAbort();
  else signal?.addEventListener('abort',forwardAbort,{once:true});
  const scoped=controller.signal;
  const isCurrent=()=>mine===generation&&!scoped.aborted;
  try{
   const next=await mountSignedMergedGarageOptics({T,root,wall,verifiedModelSHA,
      signal:scoped,isCurrent,cameraOff:true,assetBase,manifest,render});
   if(!isCurrent()){next.dispose();return null;}
   lease=next;onStatus('ready','Signed window light shader enabled.');return lease;
  }catch(error){
   if(isCurrent())onStatus('held',String(error?.message??error));
   return null;
  }finally{signal?.removeEventListener('abort',forwardAbort);if(isCurrent())pending=null;}
 }
 return Object.freeze({
  attach,detach,dispose:detach,
  report(){return lease?.report?.()??null;},
  step(seconds){if(Number.isFinite(seconds)&&seconds>=0)lease?.step(seconds);},
  reset(){lease?.reset();}
 });
}



