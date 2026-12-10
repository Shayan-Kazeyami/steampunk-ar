export function createReviewPanel({providers,view,render,onUpdate=()=>{},restartSignedHandwheel=()=>false}){
 const box=document.getElementById('review-items'), status=document.getElementById('review-state'), archive=document.getElementById('review-links');
 const stock=document.getElementById('stock-all'), staged=document.getElementById('staged-all');
 let mode=true, current='', leases=[], toggles=[], refs=[], epoch=0, queue=Promise.resolve(), text='Choose a wall to see how the combined R8 review.', drawMode='Front';
 const globalFlags=new Map();
 let fxIndicator=null;
 function fxText(provider){
  const r=provider?.report?.()??{};
  if(r.error)return 'Effects held: '+r.error;
  if(r.state==='complete')return 'Preview complete.';
  if(r.state==='reduced-motion')return 'Effects paused by reduced-motion preference.';
  if(r.state==='waiting-for-signed-handwheel')return 'Narrow steam needs the signed handwheel playing.';
  if(r.state==='hidden'||r.state==='paused')return 'Effects paused.';
  if(r.state==='off')return 'Effects off.';
  if(r.layout==='r6b')return 'R6-B review: S1 and S3. S4 and S6 are held.';
  if(r.cues?.length)return r.cues.length+' signed '+(r.wall==='narrow'?'steam cue ready.':'spark cues ready.');
  return 'Camera-off review only.';
 }
 function updateFX(){
  if(!fxIndicator)return;
  const message=fxText(fxIndicator.provider);
  if(fxIndicator.status.textContent!==message)fxIndicator.status.textContent=message;
 }

 function call(job){const generation=epoch;queue=queue.catch(()=>{}).then(async()=>{if(generation!==epoch)return;await job(generation);if(generation===epoch){render();onUpdate();} });return queue;}
 function release(){epoch++;fxIndicator=null;for(const l of leases)l.dispose?.();leases=[];toggles=[];refs=[];box.replaceChildren();archive.replaceChildren();stock.disabled=staged.disabled=true;}
 function safeRef(value){try{const u=new URL(value,location.href);return u.origin===location.origin&&u.pathname.startsWith(new URL('./',location.href).pathname)?u:null;}catch{return null;}}
 function repopulate(){
  fxIndicator=null;box.replaceChildren();archive.replaceChildren();
  for(const {item,provider,checked} of toggles){
   const card=document.createElement('label');card.className='review-row';const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.dataset.reviewId=item.id;
   const copy=document.createElement('span');const title=document.createElement('strong');title.textContent=item.label??item.id;
   const note=document.createElement('small');note.textContent=item.note??item.description??'Camera-off review only.';copy.append(title,note);card.append(input,copy);box.append(card);
   input.addEventListener('change',()=>{const v=input.checked;input.disabled=true;void call(async()=>{try{const ans=await provider.set(item.id,v);const state=ans===false?false:v;input.checked=state;toggles.find(x=>x.item===item).checked=state;globalFlags.set(item.id,state);}catch{input.checked=false;}finally{input.disabled=false;update();}});});
  }
  const fx=leases.find(p=>typeof p.preview==='function'&&p.items?.length);
  if(fx){
   const area=document.createElement('p'),btn=document.createElement('button'),caption=document.createElement('small');
   btn.type='button';btn.textContent='Preview effects';btn.dataset.reviewFx='preview';
   caption.setAttribute('role','status');caption.style.marginInlineStart='.6em';
   area.append(btn,caption);box.append(area);fxIndicator={provider:fx,status:caption};updateFX();
   btn.addEventListener('click',()=>{
    const stamp=epoch;btn.disabled=true;
    void queue.catch(()=>{}).then(()=>{
     if(stamp!==epoch)return;
     const result=fx.preview({restartSignedHandwheel:()=>{
      if(!restartSignedHandwheel())throw Error('Signed Narrow handwheel was not available.');
     }});
     if(result){
      const r=toggles.find(x=>x.provider===fx);
      if(r){r.checked=true;globalFlags.set(r.item.id,true);}
      update();updateFX();
     }else{
      updateFX();
      if(!fx.report?.().error)caption.textContent='Preview unavailable. Check reduced motion or the signed playback selection.';
     }
    }).catch(e=>{if(stamp===epoch)caption.textContent=e.message;}).finally(()=>{btn.disabled=false;});
   });
  }
  if(!toggles.length){const p=document.createElement('p');p.className='review-muted';p.textContent='No compatible new overlay is staged for this wall. R8 base remains visible.';box.append(p);}
  for(const r of refs){
    const h=document.createElement('span');h.className='review-ref';const u=safeRef(r.url??r.href??r.src??r.path);
    if(u){const a=document.createElement('a');a.href=u.toString();a.textContent=r.label??r.title??'Archive reference';a.target='_blank';a.rel='noopener';h.append(a);}
    else h.textContent=r.label??r.title??'Unavailable for direct R7 comparison';
    if(r.note){const k=document.createElement('small');k.textContent=r.note;h.append(k);}
    archive.append(h);
  }
 }
 function update(){
  const count=toggles.filter(x=>x.checked).length;
  status.textContent=(current?text+' · '+count+' / '+toggles.length+' staged controls on':text);
  stock.disabled=staged.disabled=!toggles.length;
  stock.setAttribute('aria-pressed',String(count===0));staged.setAttribute('aria-pressed',String(toggles.length>0&&count===toggles.length));
  box.querySelectorAll('input').forEach((el,i)=>{el.checked=toggles[i]?.checked??false;});
 }
 function all(on){
  mode=on;for(const x of toggles)globalFlags.delete(x.item.id);
  return call(async generation=>{for(const x of toggles){if(epoch!==generation)return;try{x.checked=(await x.provider.set(x.item.id,on))!==false&&on;}catch{x.checked=false;}}update();});
 }
 stock.addEventListener('click',()=>void all(false));staged.addEventListener('click',()=>void all(true));
 return {
  release, view(n){drawMode=n;view.textContent=n;},
  async mount(ctx){
   const stamp=epoch;current=ctx.wall;text=ctx.label;const ps=await Promise.all(providers.map(async cfg=>{
    try{return {cfg,lease:await cfg.create(ctx)};}catch(e){return{cfg,error:String(e)};}
   }));
   if(stamp!==epoch){for(const p of ps)p.lease?.dispose?.();return;}
   leases=ps.map(p=>p.lease).filter(Boolean);
   refs=ps.flatMap(p=>{
    if(p.error)return[{label:p.cfg.label,note:'This patch did not match this wall. R8 base retained.'}];
    const extras=p.lease?.references??[];
    const state=p.lease?.state?.();
    const detail=typeof state?.exteriorState==='string'?[{label:'Exterior holdout',note:state.exteriorState}]:[];
    return [...extras,...detail];
   });
   toggles=leases.flatMap(p=>(p.items??[]).map(item=>({item,provider:p,checked:false})));
   repopulate();update();
   return call(async gen=>{for(const x of toggles){if(epoch!==gen)return;const enabled=globalFlags.get(x.item.id)??mode;if(!enabled)continue;try{x.checked=(await x.provider.set(x.item.id,true))!==false;}catch{x.checked=false;}}update();});
  },
  tick(time,playing,detail){for(const l of leases)l.tick?.(time,playing,detail);updateFX();},
  state:()=>({wall:current,mode:drawMode,items:toggles.map(x=>({id:x.item.id,on:x.checked})),referenceCount:refs.length,fx:fxIndicator?.provider.report?.()??null})
 };
}

