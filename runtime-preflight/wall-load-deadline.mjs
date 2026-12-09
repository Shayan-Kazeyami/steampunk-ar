/** No network or assets are owned here. Fence a single async scene-load lease. */
export function runSceneStage({label,budgetMs,signal,work,releaseLate,onCleanupError=()=>{}}) {
 if(signal?.aborted)return Promise.reject(signal.reason??new DOMException('Canceled','AbortError'));
 return new Promise((resolve,reject)=>{
  let settled=false,timer;
  const detach=()=>{clearTimeout(timer);signal?.removeEventListener('abort',onAbort);};
  const rejectOnce=e=>{if(!settled){settled=true;detach();reject(e);}};
  const onAbort=()=>rejectOnce(signal.reason??new DOMException('Canceled','AbortError'));
  signal?.addEventListener('abort',onAbort,{once:true});
  timer=setTimeout(()=>{
   const e=new Error(label+' exceeded '+Math.round(budgetMs/1000)+' seconds.');
   e.name='SceneStageTimeout';e.stage=label;rejectOnce(e);
  },budgetMs);
  Promise.resolve().then(()=>{if(signal?.aborted)throw signal.reason;return work();}).then(value=>{
   if(!settled){settled=true;detach();resolve(value);return;}
   if(value!=null&&releaseLate)try{releaseLate(value);}catch(e){onCleanupError(e);}
  },rejectOnce);
 });
}
