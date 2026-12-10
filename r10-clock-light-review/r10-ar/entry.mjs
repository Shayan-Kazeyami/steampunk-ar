import {pins} from '../r5-ar/pins.mjs';
import {prepareDiagnosticTargets} from '../r5-ar/target-intake.mjs';
import {createTargetChoice} from '../r5-ar/target-choice.mjs';
import {bindCameraView} from '../r5-ar/camera-view.mjs';
import {createR10RenderBinder} from './r10-binder.mjs?v=r10-garage-gear-v2';
import {bindImmersiveScreen} from './immersive-screen.mjs';
const $=id=>document.getElementById(id),status=$('camera-status'), startup=$('startup'), progress=$('preload-bar'), caption=$('preload-detail'), retry=$('retry-prepare');
const motionButton=$('camera-motion'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let motionEnabled=!reduced.matches;
function updateMotion(){motionButton.textContent=motionEnabled?'Pause motion & effects':'Play motion & effects';binder?.setMotionEnabled(motionEnabled);}
motionButton.addEventListener('click',()=>{motionEnabled=!motionEnabled;updateMotion();});
reduced.addEventListener('change',e=>{motionEnabled=!e.matches;updateMotion();});
const overlay=$('overlay-canvas'), assets=new URL('../',import.meta.url);
const allowedOrigin=()=>isSecureContext&&(location.origin==='https://shayan-kazeyami.github.io'&&location.pathname.startsWith('/steampunk-ar/r10-clock-light-review/r10-ar/')||['localhost','127.0.0.1','[::1]'].includes(location.hostname));
let phase='idle', a=null, binder=null, ui=null, immersive=null, exiting=false;
const set=s=>status.textContent=s;
const sha=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function verifyRegistration(signal){
 const r=await fetch(new URL('../r5-ar/provisional-registration.json',import.meta.url),{signal,redirect:'error',credentials:'same-origin'});
 if(!r.ok)throw Error('Provisional layout unavailable.');
 const b=await r.arrayBuffer();
 if(await sha(b)!==pins.files['provisional-registration.json'])throw Error('Provisional layout changed.');
 const j=JSON.parse(new TextDecoder().decode(b));
 if(Object.keys(j).length!==7||Object.values(j).some(q=>q.mode!=='PROVISIONAL_DIGITAL_BORDER_FIT'))throw Error('Expected seven provisional wall layouts.');
 return Object.fromEntries(Object.entries(j).map(([wall,q])=>[wall,{targetToModel:q.targetNormalizedFromWallLocal}]));
}
async function prepare(){
 if(a||ui)return;
 if(!allowedOrigin()){set('Open this preview from the Steampunk AR delivery address.');return;}
 a=new AbortController();const signal=a.signal;
 retry.hidden=true;progress.value=0;caption.textContent='Preparing the seven walls.';set('Camera off');
 try{
  const [targets,registrations]=await Promise.all([prepareDiagnosticTargets({pin:pins.files['targets.json'],enginePins:pins.engine,signal}),verifyRegistration(signal)]);
  binder=createR10RenderBinder({overlayCanvas:overlay,assets,registrations,onProgress({loaded,total,stage}){
    const frac=loaded/total;
    progress.value=stage==='ready'?100:Math.min(99,Math.floor(frac*98));
    caption.textContent=stage==='ready'?'Model ready. All seven wall overlays are available for review.':stage==='verifying'?'Verifying wall files.':`Loading walls · ${(loaded/1e6).toFixed(1)} of ${(total/1e6).toFixed(1)} MB`;
   },onError(){if(phase==='running')set('That wall could not be shown. Point away and try the test print again.');}});
  updateMotion();await binder.load({signal});
  signal.throwIfAborted();
  const choices=createTargetChoice({
   emit(o){
    if(o.kind==='lost'){binder.hide({wallId:o.wallId});if(phase==='running')set('Point at a test print.');return;}
    if(o.kind==='found')set(o.wallId.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase())+' detected.');
    void binder.show(o);
   },
   onAmbiguous:yes=>{if(yes)set('The two garage prints could not be distinguished. No wall is shown.');else if(phase==='running')set('Point at a test print.');}
  });
  ui=bindCameraView({targets,pipelineModules:[...binder.pipelineModules],
    onState(s){
     phase=s.phase;motionButton.hidden=phase!=='running';
     if(phase==='starting'||phase==='running')startup.hidden=true;
     if(phase==='starting')overlay.hidden=true;
     if(['paused','closed','failed'].includes(phase)){choices.reset();binder.hide();}
     if(phase==='closed'||phase==='failed'){startup.hidden=false;immersive?.leave();}
     else immersive?.paint();
    },onTarget:o=>{
     choices.accept(o);
    },manualTargetStatus:true});
  if(!immersive)immersive=bindImmersiveScreen({start:$('start-camera'),expand:$('fullscreen-camera'),getPhase:()=>phase});
  ui.setReady(true);
 }catch(e){
  if(!signal.aborted){set('The wall files could not be prepared.');caption.textContent=e.message;retry.hidden=false;}
  await binder?.dispose();binder=null;
 }finally{a=null;}
}
retry.addEventListener('click',prepare);
addEventListener('pagehide',()=>{exiting=true;immersive?.leave();a?.abort();void ui?.close();void binder?.dispose();});
addEventListener('pageshow',e=>{if(e.persisted&&exiting)location.reload();});
void prepare();


