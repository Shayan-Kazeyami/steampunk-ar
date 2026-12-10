export function bindImmersiveScreen({start, expand, getPhase, doc=document}) {
 const root=doc.documentElement;
 let owned=false,epoch=0;
 const active=()=>['starting','running','paused'].includes(getPhase());
 function paint(){expand.hidden=!active()||!!doc.fullscreenElement||typeof root.requestFullscreen!=='function'||doc.fullscreenEnabled===false;}
 function leave(){
  ++epoch;
  if(owned&&doc.fullscreenElement===root)doc.exitFullscreen?.()?.catch(()=>{});
  owned=false;paint();
 }
 function enter(){
  if(!active()||doc.fullscreenElement||typeof root.requestFullscreen!=='function'||doc.fullscreenEnabled===false){paint();return;}
  const request=++epoch;
  try{Promise.resolve(root.requestFullscreen()).then(()=>{
   if(request!==epoch||!active()){
    if(doc.fullscreenElement===root)doc.exitFullscreen?.()?.catch(()=>{});
    return;
   }
   owned=doc.fullscreenElement===root;paint();
  },paint);}catch{paint();}
 }
 start.addEventListener('click',enter);
 expand.addEventListener('click',enter);
 doc.addEventListener('fullscreenchange',()=>{if(!doc.fullscreenElement)owned=false;paint();});
 return {paint,leave};
}
