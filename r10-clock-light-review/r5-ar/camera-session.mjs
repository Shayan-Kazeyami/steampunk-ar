const WALLS=['garage-right','garage-left','left-side','right-side','driveway','house','narrow'];
export const wallIds=Object.freeze(WALLS);
const stopStream=s=>{for(const t of s?.getTracks?.()??[])t.stop();};
const reasonOf=e=>{
 const s=String(e?.name??e?.reason??e??'');
 if(/NotAllowed|Permission|DENIED/i.test(s))return 'permission-denied';
 if(/NotFound|Overconstrained|NO_CAMERA|UNSUPPORTED/i.test(s))return 'rear-camera-unavailable';
 if(/NotReadable|AbortError/i.test(s))return 'camera-in-use';
 return 'unavailable';
};
let loader;
export function loadLocalXR8(){
 if(loader)return loader;
 const url=new URL('./runtime/xr.js',import.meta.url);
 const p=new Promise((resolve,reject)=>{
  if(window.XR8)return reject(new Error('Another XR8 runtime is already present.'));
  const tag=document.createElement('script');tag.src=url.href;tag.dataset.preloadChunks='slam';
  const done=(e)=>{clearTimeout(timer);window.removeEventListener('xrloaded',ready);tag.onerror=null;if(e){tag.remove();reject(e);}else resolve(window.XR8);};
  const ready=()=>window.XR8?.XrController&&window.XR8?.GlTextureRenderer?done():done(new Error('XR8 modules not ready.'));
  const timer=setTimeout(()=>done(new Error('XR8 runtime did not load.')),18000);
  window.addEventListener('xrloaded',ready);tag.onerror=()=>done(new Error('XR8 runtime script failed.'));document.head.append(tag);
 });
 loader=p.catch(e=>{loader=null;throw e;});return loader;
}
function validate({canvas,targets,pipelineModules}){
 if(!(canvas instanceof HTMLCanvasElement))throw new TypeError('A camera canvas is required.');
 if(!Array.isArray(targets)||targets.length!==7||new Set(targets.map(t=>t.wallId)).size!==7||!targets.every(t=>WALLS.includes(t.wallId)))throw new TypeError('Exactly one target for each of seven walls is required.');
 for(const {data} of targets){const u=new URL(data?.imagePath??'',location.href);if(!data?.imagePath||u.origin!==location.origin||!['http:','https:'].includes(u.protocol)||u.username||u.password||u.hash)throw new TypeError('Targets require same-origin image paths.');}
 const names=targets.map(t=>t.data?.name);
 if(names.some(n=>typeof n!=='string'||!n.trim())||new Set(names).size!==7)throw new TypeError('Targets require seven unique XR8 names.');
 if(!Array.isArray(pipelineModules)||pipelineModules.some(x=>!x?.name)||new Set(pipelineModules.map(x=>x.name)).size!==pipelineModules.length)throw new TypeError('Pipeline modules require unique names.');
}
let running=null,closingGlobal=null;
export function createCameraSession({loadEngine=loadLocalXR8}={}){
 let active=null, closing=null;
 function publish(a,phase,reason){if(active===a||phase==='closed'||phase==='failed'){a.phase=phase;a.onState?.({phase,...reason&&{reason}});}}
 function detach(a,phase='closed',reason){
  if(!a||active!==a)return closing??Promise.resolve();
  active=null;a.ended=true;clearTimeout(a.timer);
  removeEventListener('pagehide',a.onPageHide);
  document.removeEventListener('visibilitychange',a.onVisibility);
  for(const video of a.videos){stopStream(video.srcObject);video.pause();video.srcObject=null;}
  for(const stream of a.streams)stopStream(stream);
  if(a.engine&&a.ownsPipeline){
   try{a.engine.stop();}catch{}
   try{a.engine.removeCameraPipelineModules(a.moduleNames);}catch{}
  }
  if(running===a)running=null;
  if(a.media&&a.media.getUserMedia===a.request)a.media.getUserMedia=a.original;
  if(a.pending.size){
   closing=Promise.allSettled([...a.pending]).finally(()=>{closing=null;closingGlobal=null;});closingGlobal=closing;
  }
  a.canvas.hidden=true;publish(a,phase,reason);
  return closing??Promise.resolve();
 }
 function arm(a){
  const media=navigator.mediaDevices;
  if(!media?.getUserMedia)throw Object.assign(new Error('Camera API is unavailable on this origin.'),{name:'NotFoundError'});
  a.media=media;a.original=media.getUserMedia;
  a.request=function(constraints){
   if(a.ended)return Promise.reject(new DOMException('Camera session closed','AbortError'));
   if(!constraints?.video)return Promise.reject(new DOMException('Microphone is disabled','NotAllowedError'));
   const video=typeof constraints.video==='object'?constraints.video:{};
   const {deviceId,groupId,...rear}=video;
   const call=Promise.resolve(a.original.call(media,{video:{...rear,facingMode:{exact:'environment'}},audio:false})).then(stream=>{
    if(a.ended){stopStream(stream);throw new DOMException('Camera session closed','AbortError');}
    a.streams.add(stream);return stream;
   });
   a.pending.add(call);call.then(()=>a.pending.delete(call),e=>{a.pending.delete(call);if(!a.ended){a.cameraFailure=reasonOf(e);}});
   return call;
  };
  media.getUserMedia=a.request;
  if(media.getUserMedia!==a.request)throw new Error('Could not enforce rear-camera-only capture.');
 }
 async function start({canvas,targets,pipelineModules=[],onState,onTarget}){
  validate({canvas,targets,pipelineModules});
  if(active||closing||closingGlobal||running)throw new Error('A camera session is active or its permission request is still closing.');
  const a={canvas,onState,onTarget,streams:new Set(),videos:new Set(),pending:new Set(),ended:false,phase:'starting',camera:false,moduleNames:[]};
  const byName=new Map(targets.map(t=>[t.data.name,t.wallId]));
  active=a;running=a;publish(a,'starting');
  a.onPageHide=()=>void detach(a);
  addEventListener('pagehide',a.onPageHide);
  a.onVisibility=()=>{if(document.hidden)void detach(a);};
  document.addEventListener('visibilitychange',a.onVisibility);
  a.timer=setTimeout(()=>void detach(a,'failed',a.cameraFailure??'start-timeout'),45000);
  try{
   const engine=await loadEngine();
   if(a.ended)return;
   a.engine=engine;
   if(!isSecureContext)throw new Error('Camera needs HTTPS or localhost.');
   if(!engine?.XrController?.pipelineModule||!engine?.GlTextureRenderer?.pipelineModule||!engine?.XrConfig?.camera||!engine?.XrConfig?.device)throw new Error('Incomplete XR8 runtime.');
   const lifecycle={
    name:'v17-camera-lifecycle',
    onException:({error}={})=>{if(!a.ended)void detach(a,'failed',a.cameraFailure??reasonOf(error));},
    onCameraStatusChange:({status,stream,video,reason}={})=>{
     if(a.ended){stopStream(stream);stopStream(video?.srcObject);return;}
     if(stream)a.streams.add(stream);if(video)a.videos.add(video);
     if(status==='failed'){void detach(a,'failed',a.cameraFailure??reasonOf(reason));return;}
     if(status==='hasVideo'&&!a.camera){
      a.camera=true;clearTimeout(a.timer);canvas.hidden=false;
      publish(a,'running');
      if(a.early&&!a.ended){const early=a.early;a.early=null;a.onTarget?.({...early,kind:'found'});}
     }
    },
    listeners:['found','updated','lost'].map(kind=>({event:'reality.image'+kind,process:({detail}={})=>{
     if(a.ended||!byName.has(detail?.name))return;
     const event={kind,wallId:byName.get(detail.name),name:detail.name,detail};
     if(a.phase==='starting'){if(kind==='lost'){if(a.early?.name===event.name)a.early=null;}else{a.early=event;}return;}
     if(a.phase==='running')a.onTarget?.(event);
    }}))
   };
   const modules=[engine.GlTextureRenderer.pipelineModule(),engine.XrController.pipelineModule(),...pipelineModules,lifecycle];
   a.moduleNames=modules.map(x=>x.name);
   if(new Set(a.moduleNames).size!==a.moduleNames.length)throw new Error('XR8 camera pipeline module names collide.');
   arm(a);
   a.ownsPipeline=true;
   engine.XrController.configure({disableWorldTracking:true,imageTargetData:targets.map(t=>({...structuredClone(t.data),imagePath:new URL(t.data.imagePath,location.href).href}))});
   engine.addCameraPipelineModules(modules);
   canvas.hidden=false;
   const result=engine.run({canvas,allowedDevices:engine.XrConfig.device().ANY,cameraConfig:{direction:engine.XrConfig.camera().BACK}});
   if(result?.then)await result;
  }catch(e){if(!a.ended)void detach(a,'failed',a.cameraFailure??reasonOf(e));}
 }
 function pause(){const a=active;if(a?.phase!=='running')return;try{a.engine.pause();publish(a,'paused');}catch(e){void detach(a,'failed',reasonOf(e));}}
 function resume(){const a=active;if(a?.phase!=='paused')return;try{a.engine.resume();publish(a,'running');}catch(e){void detach(a,'failed',reasonOf(e));}}
 return Object.freeze({start,pause,resume,close:()=>detach(active)});
}
