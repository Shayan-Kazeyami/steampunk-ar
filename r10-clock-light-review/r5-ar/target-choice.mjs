export function createTargetChoice({emit,onAmbiguous=()=>{},dwellMs=750,timer=setTimeout,cancel=clearTimeout}={}){
 if(typeof emit!=='function'||!(dwellMs>=500))throw new TypeError('Invalid target choice configuration');
 const garages=new Set(['garage-left','garage-right']);
 const observed=new Map();
 let wait=null,shown=null,selected=null,competing=false;
 function clear(){if(wait!==null){cancel(wait);wait=null;}}
 function off(){
  if(shown){emit({kind:'lost',wallId:shown});shown=null;}
 }
 function show(e){
  if(shown!==e.wallId){off();emit({...e,kind:'found'});shown=e.wallId;}
  else emit({...e,kind:'updated'});
 }
 function reconcile(){
  clear();
  if(observed.size>1){
   selected=null;off();
   if(!competing){competing=true;onAmbiguous(true);}
   return;
  }
  if(competing){competing=false;onAmbiguous(false);}
  if(!observed.size){if(garages.has(shown))off();selected=null;return;}
  const [key]=observed.keys();
  if(selected===key&&shown===key)return;
  const id=key;
  wait=timer(()=>{
   wait=null;
   const e=observed.get(id);
   if(observed.size===1&&e){selected=id;show(e);}
  },dwellMs);
 }
 function accept(e){
  if(!e||!['found','updated','lost'].includes(e.kind))return;
  if(!garages.has(e.wallId)){
   if(e.kind==='lost'){if(shown===e.wallId)off();return;}
   if(e.kind==='updated'&&shown!==e.wallId)return;
   if(e.kind==='found'){observed.clear();clear();selected=null;if(competing){competing=false;onAmbiguous(false);}}
   show(e);return;
  }
  if(e.kind==='lost'){
   const old=observed.delete(e.wallId);if(shown===e.wallId)off();if(selected===e.wallId)selected=null;if(old)reconcile();return;
  }
  if(e.kind==='updated'){
   if(!observed.has(e.wallId))return;
   observed.set(e.wallId,e);
   if(!competing&&shown===e.wallId)show(e);
   return;
  }
  const existed=observed.has(e.wallId);observed.set(e.wallId,e);
  if(!existed)reconcile();
 }
 function reset(){clear();observed.clear();selected=null;off();if(competing){competing=false;onAmbiguous(false);}}
 return Object.freeze({accept,reset});
}

