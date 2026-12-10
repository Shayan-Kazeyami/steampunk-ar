import * as T from 'three';

import {continueClip,endpointClosed as sameEnds} from '../../r5/continuity.mjs';
export function endpointClosed(clip){return sameEnds(T,clip);}

export function createSignedMotion({play,reset,render}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let running=!reduced.matches,active=null,raf=0,last=null;
 const renderable=()=>active&&running&&!document.hidden&&active.actions.some(x=>x.isRunning());
 const refresh=()=>{
  play.disabled=reset.disabled=!active?.actions.length;
  play.textContent=running&&active?.actions.some(x=>x.isRunning())?'Pause motion':'Play motion';
 };
 const unschedule=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=null;};
 const schedule=()=>{if(!raf&&renderable())raf=requestAnimationFrame(tick);};
 function tick(time){
  raf=0;if(!renderable()){last=null;return;}
  const delta=last===null?0:Math.max(0,Math.min((time-last)/1000,.05));last=time;
  active.mixer.update(delta);render();schedule();if(!raf){last=null;refresh();}
 }
 function restart(){
  const a=active;if(!a?.actions.length)return;
  unschedule();
  // stopAllAction clears cached start times and undoes previous bindings.
  a.mixer.stopAllAction();a.mixer.setTime(0);
  for(const x of a.actions)x.reset().play();
  a.mixer.update(0);refresh();
  render();schedule();
 }
 const toggle=()=>{
  if(!active?.actions.length)return;
  running=!running||!active.actions.some(x=>x.isRunning());refresh();
  if(!running){unschedule();return;}
  if(!active.actions.some(x=>x.isRunning()))restart();else schedule();
 };
 const visibility=()=>{unschedule();schedule();};
 const preference=e=>{if(e.matches){running=false;unschedule();refresh();}};
 const detach=()=>{
  unschedule();if(active){active.mixer.stopAllAction();active.mixer.uncacheRoot(active.root);active=null;}refresh();
 };
 play.addEventListener('click',toggle);reset.addEventListener('click',restart);
 document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',preference);refresh();
 return {
  attach(root,clips){
   detach();
   if(!clips.length)return;
   const mixer=new T.AnimationMixer(root);
   const actions=clips.map(c=>{
    const {clip,repeat}=continueClip(T,c);const a=mixer.clipAction(clip).setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);
    a.clampWhenFinished=!repeat;return a.play();
   });
   active={root,mixer,actions};mixer.update(0);refresh();schedule();
  },
  detach,
  getElapsed(){return active?.mixer.time??0;},
  getReviewState(){
   const clipName='V15 signed motion | narrow | NW | Marked six-spoke handwheel';
   const a=active?.actions.find(a=>a.getClip().name===clipName);
   return {playing:!!(running&&active?.actions.some(v=>v.isRunning())),handwheel:a?{clipName,elapsed:active.mixer.time,playing:!!(running&&a.isRunning())}:null};
  },
  destroy(){
   detach();play.removeEventListener('click',toggle);reset.removeEventListener('click',restart);
   document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',preference);
  },
 };
}
