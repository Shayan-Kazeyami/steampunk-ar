
/** Detached V16 Narrow lifecycle for the already admitted one-shot a5. No animation or mesh replacement. */
const CLIP='a5', TARGET='n4172', DURATION=3;
const PIN='763ce1cda2f987d6a383be293074078123b3aaa692b65754de064e448f51a307';
const check=(e,m)=>{if(!e)throw Error('Narrow signed motion: '+m);};
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,'0')).join('');
export async function prepareNarrowSignedCompletion({manifest,animation,assembly}){
 const rows=manifest.walls.narrow.objects,key=id=>rows.find(r=>r.id===id);
 const wheel=key(TARGET), valve=key('n4173'), seat=key(TARGET+'/keeper-mesh'), bodySeat=key('n4173/keeper-mesh');
 const motion=assembly.motion,idList=motion.clipIds;
 check(assembly.stats.wallId==='narrow'&&idList.length===1&&idList[0]===CLIP,'this is not the single authorized Narrow clip');
 check(wheel?.name==='NW | Marked six-spoke handwheel'&&wheel.parent==='n4173'&&valve?.name==='assembly_14_Valve.002'
   &&seat?.parent===TARGET&&seat.mesh==='v07-16-moving'&&bodySeat?.parent==='n4173'&&bodySeat.mesh==='v07-16-fixed',
   'approved valve and wheel routing changed');
 const pivot=assembly.nodes.get(TARGET), fixed=assembly.nodes.get('n4173');
 const leverGeometry=assembly.nodes.get(seat.id)?.children[0]?.geometry;
 const bodyGeometry=assembly.nodes.get(bodySeat.id)?.children[0]?.geometry;
 check(pivot.parent===fixed&&leverGeometry?.index?.count&&bodyGeometry?.index?.count&&leverGeometry!==bodyGeometry,'not actual separated receiver geometry');
 const clip=animation.clips.find(x=>x.id===CLIP);
 check(clip&&await sha(clip)===PIN,'signed channel data changed');
 const snapshot=x=>[...x.position.toArray(),...x.quaternion.toArray(),...x.scale.toArray()];
 const rest=snapshot(pivot), housing=snapshot(fixed);
 const atRest=()=>snapshot(pivot).every((v,i)=>Object.is(v,rest[i]));
 const fixedRest=()=>snapshot(fixed).every((v,i)=>Object.is(v,housing[i]));
 let phase='ready', at=0, base=null, closed=false;
 function controls(blocked=false){return {phase,at,blocked,label:phase==='playing'?'Pause':phase==='paused'?'Resume':phase==='complete'?'Replay motion':'Play motion'};}
 function reset(phaseAfter='ready'){
   motion.reset();at=0;base=null;phase=phaseAfter;
   check(atRest()&&fixedRest(),'runtime reset failed to preserve the exact wheel rest and fixed housing');
   return controls();
 }
 return {
  toggle(now,blocked=false){
   if(closed||blocked)return controls(blocked);
   if(phase==='playing'){phase='paused';base=null;return controls();}
   if(phase==='complete')at=0;
   phase='playing';base=now-at*1000;
   return controls();
  },
  tick(now,blocked=false){
   if(closed)return false;
   if(blocked){if(phase==='ready'&&atRest())return false;reset();return true;}
   if(phase!=='playing')return false;
   const next=Math.max(0,(now-base)/1000);
   if(next>=DURATION){reset('complete');return true;}
   at=next;motion.applyClip(CLIP,at);return true;
  },
  reset(){return reset();},
  dispose(){if(closed)return;reset();closed=true;},
  status:controls,
  proof:Object.freeze({clip:CLIP,target:TARGET,duration:DURATION,pin:PIN,sourceTriads:['translation','rotation','scale'],manualOnly:true})
 };
}

