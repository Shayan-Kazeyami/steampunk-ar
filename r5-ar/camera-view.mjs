import {createCameraSession} from './camera-session.mjs';
const failures={
 'permission-denied':'Camera permission was denied. Allow access in your browser settings, then try again.',
 'rear-camera-unavailable':'No rear camera is available here. Open this page on a phone with a rear camera.',
 'camera-in-use':'The rear camera could not open. Close other apps using it, then try again.',
 'start-timeout':'The rear camera did not start. Check any permission prompt, then try again.',
 unavailable:'Camera preview could not start. Please try again on a supported phone.'
};
export function bindCameraView({root=document,session=createCameraSession(),targets,pipelineModules=[],onState,onTarget,manualTargetStatus=false}){
 const get=id=>root.querySelector('#'+id);
 const canvas=get('camera-canvas'),overlay=get('overlay-canvas'),wrap=get('camera-view'),status=get('camera-status');
 const start=get('start-camera'),pause=get('pause-camera'),close=get('close-camera');
 let phase='idle',ready=false;
 function paint(state){
  phase=state.phase;
  const camera=phase==='running'||phase==='paused';
  start.hidden=camera||phase==='starting';start.disabled=!ready;
  start.textContent=phase==='failed'?'Try again':'Start rear camera';
  pause.hidden=!camera;pause.textContent=phase==='paused'?'Resume':'Pause';
  close.hidden=!camera&&phase!=='starting';wrap.hidden=!camera&&phase!=='starting';canvas.hidden=wrap.hidden;overlay.hidden=!camera;
  status.textContent=phase==='starting'?'Opening the rear camera.':phase==='running'?'Point at a test print.':phase==='paused'?'Preview paused. Close camera to turn the camera off.':phase==='failed'?(failures[state.reason]??failures.unavailable):ready?'Ready to scan a test print.':'Preparing the seven walls.';
  onState?.(state);
 }
 const begin=()=>session.start({canvas,targets,pipelineModules,onState:paint,onTarget(event){
  onTarget?.(event);
  if(manualTargetStatus||phase!=='running'||event.kind==='updated')return;
  status.textContent=event.kind==='found'?event.wallId.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ')+' detected.':'Point at a test print.';
 }}).catch(()=>paint({phase:'failed',reason:'unavailable'}));
 start.addEventListener('click',begin);
 const toggle=()=>phase==='paused'?session.resume():session.pause();
 const end=()=>void session.close();pause.addEventListener('click',toggle);close.addEventListener('click',end);
 const back=get('back-link');back?.addEventListener('click',end);
 function setReady(value){ready=!!value;if(['idle','closed','failed'].includes(phase)){start.disabled=!ready;if(ready&&phase!=='failed')status.textContent='Ready to scan a test print.';}}
 return Object.freeze({setReady,close:session.close,dispose:()=>{start.removeEventListener('click',begin);pause.removeEventListener('click',toggle);close.removeEventListener('click',end);back?.removeEventListener('click',end);return session.close();}});
}

