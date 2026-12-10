import {applyReviewNativeRepair} from './review-r8/native-repairs.mjs';
import * as T from 'three';
import {GLTFLoader} from '../v17/vendor/GLTFLoader.js';
import {DRACOLoader} from '../v17/vendor/DRACOLoader.js';
import {RoomEnvironment} from '../v17/vendor/RoomEnvironment.js';
import {inspectPinnedGlb,R7,expectedParts} from './model.mjs';
import {bindLegacyGears} from './legacy-gear-motion.mjs';
import {mountR5DrivewayTwoGears} from "./driveway-gear-motion.mjs";
import drivewayMotionData from "./driveway-gear-data.mjs";
import {stageNarrowCorners} from "../r7-ar/narrow-corners.mjs";
import {prepareR5HouseMotion} from "../r7-ar/house-r5-motion.mjs";
import {createSignedMotion} from './review-r8/signed-motion.mjs';
import {createReviewPanel} from './review-r8/panel.mjs';
import {reviewProviders} from './review-r8/providers.mjs';
import {loadStagedMotion} from './review-r8/animation/compare.mjs';
import {mountR5SignedOptics} from './optics.mjs';
import {bindR5GarageSparks} from './gr-sparks.mjs';
import {mountR5SideEffects} from '../r7-ar/r7-side-effects.mjs';
const el=x=>document.getElementById(x);
const start=el('start'),status=el('status'),wall=el('wall'),canvas=el('view'),bar=el('progress'),front=el('front'),angle=el('angle');
const controller=new AbortController(),signal=controller.signal;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const sha=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(x=>x.toString(16).padStart(2,'0')).join('');
const model=new URL('./assets/',import.meta.url);
let pkg,draco,re,scene,cam,env,current,ag=0,busy=false,yaw=0,phi=0,distance=1,center=new T.Vector3();
const motion=createSignedMotion({play:el('play-motion'),reset:el('reset-motion'),render});
let sideFx=null,sparks=null,optics=null,houseMotion=null,narrowCorners=null,drivewayGears=null,fxRaf=0,fxEpoch,dead=false;
let housePaused=false,houseTime=0,houseLast=null,drivewayTime=0;
const archiveBtn=el('archive-motion'),variant=el('motion-variant'),secs=el('motion-seconds'),sample=el('sample-motion'),hint=el('motion-hint'),side=el('side-view'),top=el('top-view');
let staged=null,manual=null,mode='',ortho,frame;
const panel=createReviewPanel({providers:reviewProviders,view:el('active-view'),render,restartSignedHandwheel:previewSignedHandwheel,onUpdate:()=>{if(archiveEnabled)archiveBtn.click();}});
window.stagedReviewState=()=>({...panel.state(),draft:archiveEnabled,manual:variant.value,animationOptions:variant.options.length});
function leaveManual(resume){if(!manual)return;manual.reset();manual=null;if(resume&&current){motion.attach(current,signedClips);if(houseMotion)el('play-motion').disabled=el('reset-motion').disabled=false;}}
function clearReview(){leaveManual(false);staged?.dispose();staged=null;panel.release();variant.replaceChildren(new Option('Signed playback','signed'));variant.disabled=secs.disabled=sample.disabled=true;}
function previewSignedHandwheel(){
 if(!current||dead||reduceFx.matches||current.children[0]?.userData?.wall!=='narrow')return false;
 if(archiveEnabled)archiveBtn.click();
 leaveManual(true);variant.value='signed';secs.disabled=sample.disabled=true;
 const reset=el('reset-motion'),play=el('play-motion');
 if(!motion.getReviewState().handwheel||reset.disabled||play.disabled)return false;
 reset.click();
 if(!motion.getReviewState().handwheel?.playing)play.click();
 const playing=motion.getReviewState().handwheel?.playing===true;
 if(playing)hint.textContent='Signed R7 handwheel playback. Narrow steam is a one-time three-second puff.';
 return playing;
}
function setPose(v){mode=(v==='Side'||v==='Top')?v:'';yaw=v==='Angle'?.34:0;phi=v==='Angle'?.18:0;panel.view(v);render();}
side.addEventListener('click',()=>setPose('Side'));top.addEventListener('click',()=>setPose('Top'));
function sampleMode(){
 if(!current||variant.disabled)return;
 if(variant.value==='signed'){leaveManual(true);secs.disabled=sample.disabled=true;hint.textContent='Signed playback.';refreshFx();return;}
 if(archiveEnabled)archiveBtn.click();
 leaveManual(false);motion.detach();houseMotion?.reset();narrowCorners?.sample(0);drivewayGears?.reset();
 manual=staged?.modes[variant.value];if(!manual)return;
 let n=Math.max(0,Math.min(10800,Number(secs.value)||0));secs.disabled=sample.disabled=false;el('play-motion').disabled=el('reset-motion').disabled=true;
 hint.textContent=manual.description+' Sample at '+n+' s.';manual.apply(n);refreshFx();
}
variant.addEventListener('change',sampleMode);sample.addEventListener('click',sampleMode);
let archiveLease=null,archiveEnabled=false,archiveTime=0,archiveLast=null,signedClips=[];
const archiveStatus=()=>{archiveBtn.disabled=!archiveLease;archiveBtn.dataset.gearGroups=String(archiveLease?.count??0);archiveBtn.setAttribute('aria-pressed',String(archiveEnabled));archiveBtn.textContent=archiveEnabled?'Return to signed motion':'Archived gear review';};
function resetMode(){
 archiveEnabled=false;archiveLast=null;archiveTime=0;archiveLease=null;signedClips=[];archiveStatus();
}
archiveBtn.addEventListener('click',()=>{
 if(!archiveLease||!current||dead)return;
 if(manual){leaveManual(false);variant.value='signed';secs.disabled=sample.disabled=true;}
 archiveEnabled=!archiveEnabled;archiveLast=null;archiveTime=0;
 if(archiveEnabled){
  motion.detach();
  narrowCorners?.reset?.();narrowCorners?.sample(0);drivewayGears?.reset();houseMotion?.reset();houseTime=0;
  el('play-motion').disabled=el('reset-motion').disabled=true;
 }else{
  motion.attach(current,signedClips);
  if(houseMotion){el('play-motion').disabled=el('reset-motion').disabled=false;el('play-motion').textContent=reduceFx.matches?'Play motion':'Pause motion';}
 }
 archiveStatus();refreshFx();
});
const reduceFx=matchMedia('(prefers-reduced-motion: reduce)');
function stopFx(){
 if(fxRaf)cancelAnimationFrame(fxRaf);
 fxRaf=0;fxEpoch=undefined;houseLast=null;archiveLast=null;sideFx?.stop();sparks?.reset();optics?.reset();
}
function refreshFx(){
 stopFx();
 if(reduceFx.matches||document.hidden||dead||!(archiveEnabled||sideFx||sparks||optics||(houseMotion&&!housePaused))){if(!dead)render();return;}
 const step=now=>{
  fxEpoch??=now;const t=(now-fxEpoch)/1000;
  sideFx?.update(t,true);sparks?.frame(t);optics?.step(t);
  if(archiveEnabled){
    if(archiveLast!==null)archiveTime+=Math.min(.1,Math.max(0,(now-archiveLast)/1000));
    archiveLast=now;
  }
  if(houseMotion&&!housePaused&&!archiveEnabled&&!manual){
   if(houseLast!==null)houseTime+=Math.min(.1,Math.max(0,(now-houseLast)/1000));
   houseLast=now;houseMotion.sample(houseTime);
  }
  render();
  fxRaf=requestAnimationFrame(step);
 };
 fxRaf=requestAnimationFrame(step);
}
function clearFx(){
 stopFx();sideFx?.dispose();sparks?.dispose();optics?.dispose();houseMotion?.dispose();narrowCorners?.dispose();drivewayGears?.dispose();drivewayTime=0;sideFx=sparks=optics=houseMotion=narrowCorners=drivewayGears=null;housePaused=false;houseTime=0;
}
reduceFx.addEventListener('change',refreshFx);
el('play-motion').addEventListener('click',()=>{
 if(!houseMotion)return;
 housePaused=!housePaused;el('play-motion').textContent=housePaused?'Play motion':'Pause motion';refreshFx();
});
el('reset-motion').addEventListener('click',()=>{
 if(!houseMotion)return;
 houseTime=0;houseMotion.reset();refreshFx();
});
document.addEventListener('visibilitychange',refreshFx);
function resize(){
 if(!re)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
 const dpr=Math.min(devicePixelRatio||1,1.25);
 if(re.getPixelRatio()!==dpr)re.setPixelRatio(dpr);
 if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)||cam.aspect!==w/h){re.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
}
function render(){
 if(!current)return;const t=motion.getElapsed();if(!archiveEnabled&&!manual)narrowCorners?.sample(t);
 if(!archiveEnabled&&!manual&&drivewayGears){if(t<drivewayTime)drivewayGears.reset();else if(t>drivewayTime)drivewayGears.step(t-drivewayTime,{tracked:true});drivewayTime=t;}
 resize();const m=motion.getReviewState();panel.tick(t,!!(m.playing&&!archiveEnabled&&!manual&&!document.hidden&&!reduceFx.matches),m);
 cam.position.set(center.x+Math.sin(yaw)*Math.cos(phi)*distance,center.y+Math.sin(phi)*distance,center.z+Math.cos(yaw)*Math.cos(phi)*distance);cam.lookAt(center);
 let c=cam;if(mode&&ortho&&frame){const side=mode==='Side',a=Math.max(.1,cam.aspect);const q=.56*Math.max(side?frame.y:frame.z,(side?frame.z:frame.x)/a);ortho.left=-q*a;ortho.right=q*a;ortho.top=q;ortho.bottom=-q;ortho.updateProjectionMatrix();ortho.position.copy(center);if(side)ortho.position.x+=10;else ortho.position.y+=10;ortho.up.set(0,side?1:0,side?0:-1);ortho.lookAt(center);c=ortho;}
 if(archiveEnabled&&archiveLease)archiveLease.draw(archiveTime,()=>re.render(scene,c));else re.render(scene,c);
}
function dispose(group){
 const sets=[new Set(),new Set(),new Set(),new Set()];
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();if(o.geometry)sets[0].add(o.geometry);for(const a of Array.isArray(o.material)?o.material:[o.material])if(a){sets[1].add(a);for(const t of Object.values(a))if(t?.isTexture){sets[2].add(t);if(t.image?.close)sets[3].add(t.image);}}});
 sets[0].forEach(x=>x.dispose());sets[1].forEach(x=>x.dispose());sets[2].forEach(x=>x.dispose());sets[3].forEach(x=>x.close());
}
function webgl(){
 re=new T.WebGLRenderer({canvas,antialias:true});re.outputColorSpace=T.SRGBColorSpace;re.toneMapping=T.ACESFilmicToneMapping;
 scene=new T.Scene();scene.background=new T.Color('#242a2d');cam=new T.PerspectiveCamera(34,1,.0001,100);ortho=new T.OrthographicCamera(-1,1,1,-1,.001,100);
 const P=new T.PMREMGenerator(re),room=new RoomEnvironment();env=P.fromScene(room,.04);scene.environment=env.texture;room.dispose();P.dispose();
 scene.add(new T.HemisphereLight(0xfff4e5,0x716779,1.9));const k=new T.DirectionalLight(0xffefe2,1.8);k.position.set(2,3,5);scene.add(k);
 draco=new DRACOLoader().setDecoderPath(new URL('../v17/vendor/draco/',import.meta.url).href).setWorkerLimit(2);
}
async function draw(k){
 const id=++ag;clearReview();resetMode();clearFx();motion.detach();if(current){current.removeFromParent();dispose(current);current=null;re.clear();}
 status.textContent='Opening '+wall.selectedOptions[0].textContent+'â€¦';wall.disabled=true;
 try{
  const def=pkg.byWall.get(k);check(def,'Wall unavailable.');
  const j=pkg.json, only={...j,scene:0,scenes:[{nodes:[def.id]}],animations:def.clips};
  const manager=new T.LoadingManager();manager.setURLModifier(u=>{if(u.startsWith('blob:')||u.startsWith('data:'))return u;throw Error('Unexpected remote model asset.');});
  const ld=new GLTFLoader(manager).setDRACOLoader(draco);
  ld.register(()=>({name:'one-pinned-wall',loadBufferView(i){const v=j.bufferViews[i];const a=pkg.start+(v.byteOffset??0);return pkg.blob.slice(a,a+v.byteLength).arrayBuffer();},loadBuffer(){throw Error('Unexpected full buffer decode.');}}));
  const g=await ld.parseAsync(JSON.stringify(only),location.href);
  if(id!==ag||signal.aborted){dispose(g.scene);return;}
  check(g.scene.children.length===1&&g.scene.children[0].userData.wall===k&&g.animations.length===def.clips.length,'Wall identity mismatch.');
  current=g.scene;scene.add(current);canvas.hidden=false;resize();
  const b=new T.Box3().setFromObject(current),s=b.getSize(new T.Vector3());b.getCenter(center);frame=s;mode="";panel.view("Front");
  distance=(Math.max(s.y,s.x/cam.aspect)/2)/Math.tan(T.MathUtils.degToRad(17))*1.12+s.z*.45;
  const root=g.scene.children[0];
  if(k==='driveway')try{drivewayGears=mountR5DrivewayTwoGears({T,gltf:g,assetSHA256:R7.sha,manifest:drivewayMotionData});}catch(error){console.warn('Driveway motion admission failed',error);}
  if(k==='narrow')try{narrowCorners=stageNarrowCorners(T,root,R7.sha);}catch(error){console.warn('Narrow corner motion admission failed',error);}
  if(k==='house')try{
   const h=await prepareR5HouseMotion({T,root,assetSHA256:R7.sha,isCurrent:()=>id===ag&&!signal.aborted});
   if(id!==ag||signal.aborted){h?.dispose();return;}houseMotion=h;
  }catch(error){if(id===ag&&!signal.aborted)console.warn('House motion admission failed',error);}
  if(k==='garage-right')try{sparks=bindR5GarageSparks({T,gltf:g,json:j,wall:k,verifiedSha:R7.sha});}catch(error){console.warn('Spark receiver held',error);}
  if(k==='left-side'||k==='right-side')try{sideFx=mountR5SideEffects(T,root,{includeSteam:true,validatedAssetSHA:R7.sha});}catch(error){console.warn('Side effect receiver held',error);}
  if(k==='garage-right'||k==='garage-left')try{
   const lease=await mountR5SignedOptics({T,root,wall:k,modelSHA:R7.sha,signal,stillCurrent:()=>id===ag&&!signal.aborted,cameraOff:true});
   if(id!==ag||signal.aborted){lease?.dispose();return;}optics=lease;
  }catch(error){console.warn('Window receiver held',error);}
  if(id!==ag||signal.aborted)return;
  yaw=phi=0;signedClips=g.animations;
  try{archiveLease=bindLegacyGears(T,root,k,R7.sha);}catch(e){console.warn('Archive review unavailable on this wall',e);}
  archiveStatus();motion.attach(current,signedClips);
  staged=await loadStagedMotion({T,renderer:re,gltf:g,wall:k,assetSHA:R7.sha,isCurrent:()=>id===ag&&!signal.aborted}).catch(()=>null);
  if(id!==ag||signal.aborted){staged?.dispose();return;}
  if(staged){for(const [key,m] of Object.entries(staged.modes))variant.add(new Option(m.description+' ('+m.count+')',key));variant.disabled=!Object.keys(staged.modes).length;hint.textContent=staged.held.length?'Some historical motion did not match this R7 wall.':'Sample staged motion separately from signed playback.';}
  await panel.mount({T,gltf:g,wall:k,sha:R7.sha,loader:ld,render,label:wall.selectedOptions[0].textContent});
  if(id!==ag||signal.aborted)return;
  if(houseMotion){el('play-motion').disabled=false;el('reset-motion').disabled=false;el('play-motion').textContent=reduceFx.matches?'Play motion':'Pause motion';}
  refreshFx();status.textContent=wall.selectedOptions[0].textContent+' Â· camera off';front.disabled=angle.disabled=side.disabled=top.disabled=false;
 }finally{wall.disabled=false;}
}
async function boot(){
 if(busy)return;busy=true;start.disabled=true;bar.hidden=false;let loaded=0;
 try{
  const manifest=await (await fetch(new URL('manifest.json',model),{signal,redirect:'error'})).json();
  check(manifest.bytes===R7.bytes&&manifest.sha256===R7.sha&&manifest.parts?.length===3,'Model manifest did not match R7.');
  const blocks=[];
  for(const [i,row] of manifest.parts.entries()){
   check(row.name==='model-r7-0'+i+'.bin'&&Number.isInteger(row.bytes)&&row.bytes>0&&row.bytes<=56*1024**2&&row.sha256===expectedParts[i].sha256&&row.bytes===expectedParts[i].bytes,'Unexpected model part.');
   const r=await fetch(new URL(row.name,model),{signal,redirect:'error'});check(r.ok&&r.body,'A model part did not load.');
   const stream=r.body.pipeThrough(new TransformStream({transform(part,out){loaded+=part.byteLength;check(loaded<=R7.bytes,'Model exceeded its expected size.');bar.value=Math.min(97,loaded/R7.bytes*97);status.textContent='Loading R7 model: '+Math.round(loaded/1e6)+' / 161 MB';out.enqueue(part);}}));
   const part=await new Response(stream).blob();check(part.size===row.bytes&&await sha(await part.arrayBuffer())===row.sha256,'A model part did not verify.');blocks.push(part);
  }
  const blob=new Blob(blocks,{type:'model/gltf-binary'});status.textContent='Verifying the R7 modelâ€¦';
  check(blob.size===R7.bytes&&await sha(await blob.arrayBuffer())===R7.sha,'R7 verification failed.');
  pkg=applyReviewNativeRepair(await inspectPinnedGlb(blob,signal),R7.sha);webgl();bar.value=100;bar.hidden=true;await draw(wall.value);
  start.hidden=true;
 }catch(err){status.textContent='The R7 preview could not load. Retry or use the live R7 preview below.';bar.hidden=true;start.disabled=false;start.textContent='Retry R7 preview';console.error(err);}
 finally{busy=false;}
}
start.addEventListener('click',()=>void boot());wall.addEventListener('change',()=>void draw(wall.value).catch(()=>{status.textContent='This wall could not open.'}));
front.addEventListener('click',()=>setPose('Front'));angle.addEventListener('click',()=>setPose('Angle'));
let tracking;
canvas.addEventListener('pointerdown',e=>{tracking={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!tracking)return;mode="";panel.view("Orbit");yaw+=(e.clientX-tracking.x)*.009;phi=Math.max(-.55,Math.min(.55,phi+(e.clientY-tracking.y)*.007));tracking={x:e.clientX,y:e.clientY};render();});
for(const s of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(s,()=>{tracking=null});
addEventListener('resize',render);addEventListener('pagehide',()=>{ag++;dead=true;controller.abort();clearReview();resetMode();clearFx();motion.destroy();if(current)dispose(current);draco?.dispose();env?.dispose();re?.dispose()},{once:true});
