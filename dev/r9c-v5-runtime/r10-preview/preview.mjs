import * as T from 'three';
import {GLTFLoader} from '../v17/vendor/GLTFLoader.js';
import {DRACOLoader} from '../v17/vendor/DRACOLoader.js';
import {RoomEnvironment} from '../v17/vendor/RoomEnvironment.js';
import {inspectPinnedGlb} from '../r10-ar/r10-pinned-gltf.mjs';
import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs';
import {resolveMotionPlayback} from '../r10-ar/quality/r10-motion-playback.mjs';
import {createPreviewLegacy} from './legacy-preview.mjs?v=r10-garage-gear-v2';

const el=x=>document.getElementById(x);
const {start,status,wall,view:canvas,progress:bar,front,angle}=Object.fromEntries(
 ['start','status','wall','view','progress','front','angle'].map(k=>[k,el(k)]));
const life=new AbortController(),signal=life.signal;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const sha=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(x=>x.toString(16).padStart(2,'0')).join('');
const rootURL=new URL('../',import.meta.url);
let pkg,draco,re,scene,cam,env,current,epoch=0,busy=false,yaw=0,phi=0,distance=1,box,center=new T.Vector3();
const play=el('play-motion'),reset=el('reset-motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let mixer=null,actions=[],playing=!reduced.matches;
let drawStats={draws:0,triangles:0};
const legacy=createPreviewLegacy({T,render,getScene:()=>scene,getSignedSeconds:()=>mixer?.time??0,advanceSigned:dt=>mixer?.update(dt),signal});
function motionControls(){
 play.disabled=reset.disabled=!activeKey;
 play.textContent=playing?'Pause motion & effects':'Play motion & effects';
 legacy.setPlaying(playing);
 if(activeKey){
  const pausedForReducedMotion=activeKey.startsWith('garage-')&&!playing&&reduced.matches;
  const motionHint=pausedForReducedMotion?' | Reduced motion is on. Select Play motion & effects to start.':'';
  status.textContent=wall.selectedOptions[0].textContent+' | camera off'+motionHint;
 }
}
function detachMotion(){
 if(mixer){mixer.stopAllAction();mixer.uncacheRoot(current);}mixer=null;actions=[];
}
function resetMotion(){
 if(mixer){mixer.stopAllAction();mixer.time=0;for(const a of actions)a.reset().play();mixer.update(0);}
 legacy.reset();render();
}
play.addEventListener('click',()=>{playing=!playing;motionControls();},{signal});
reset.addEventListener('click',resetMotion,{signal});
reduced.addEventListener('change',e=>{playing=!e.matches;motionControls();},{signal});
let activeKey=null;window.r10Review=Object.freeze({read:()=>({wall:activeKey,ready:!!activeKey&&!wall.disabled,sha:R10_PIN.sha256,playing,reducedMotion:reduced.matches,signedSeconds:mixer?.time??0,...legacy.report(),embeddedClips:0,sidecarClips:actions.length,draws:drawStats.draws,triangles:drawStats.triangles})});
function resize(){
 if(!re)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,1.25);
 if(re.getPixelRatio()!==dpr)re.setPixelRatio(dpr);
 if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)||cam.aspect!==w/h){re.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
}
function render(){
 if(!current||signal.aborted)return;
 resize();const s=box.getSize(new T.Vector3());
 distance=(Math.max(s.y,s.x/cam.aspect)/2)/Math.tan(T.MathUtils.degToRad(17))*1.12+s.z*.45;
 cam.position.set(center.x+Math.sin(yaw)*Math.cos(phi)*distance,center.y+Math.sin(phi)*distance,center.z+Math.cos(yaw)*Math.cos(phi)*distance);
 cam.lookAt(center);legacy.draw(()=>re.render(scene,cam));
 drawStats={draws:re.info.render.calls,triangles:re.info.render.triangles};
}
function dispose(group){
 const sets=[new Set(),new Set(),new Set(),new Set()];
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();if(o.geometry)sets[0].add(o.geometry);for(const a of Array.isArray(o.material)?o.material:[o.material])if(a){sets[1].add(a);for(const t of Object.values(a))if(t?.isTexture){sets[2].add(t);if(t.image?.close)sets[3].add(t.image);}}});
 sets[0].forEach(x=>x.dispose());sets[1].forEach(x=>x.dispose());sets[2].forEach(x=>x.dispose());sets[3].forEach(x=>x.close());
}
function webgl(){
 check(T.REVISION==='158','Unexpected viewer revision.');
 re=new T.WebGLRenderer({canvas,antialias:true});re.outputColorSpace=T.SRGBColorSpace;re.toneMapping=T.ACESFilmicToneMapping;
 scene=new T.Scene();scene.background=new T.Color('#242a2d');cam=new T.PerspectiveCamera(34,1,.02,30);
 const P=new T.PMREMGenerator(re),room=new RoomEnvironment();env=P.fromScene(room,.04);scene.environment=env.texture;room.dispose();P.dispose();
 scene.add(new T.HemisphereLight(0xfff4e5,0x716779,1.9));const key=new T.DirectionalLight(0xffefe2,1.8);key.position.set(2,3,5);scene.add(key);
 draco=new DRACOLoader().setDecoderPath(new URL('v17/vendor/draco/',rootURL).href).setWorkerLimit(2);
}
function readPinnedView(index){
 signal.throwIfAborted();
 return pkg.readBufferView(index);
}
async function draw(k){
 const id=++epoch;activeKey=null;motionControls();legacy.release();detachMotion();if(current){current.removeFromParent();dispose(current);current=null;re.clear();}
 status.textContent='Opening '+wall.selectedOptions[0].textContent+'...';wall.disabled=front.disabled=angle.disabled=true;
 try{
  const def=pkg.byWall.get(k);check(def,'Wall unavailable.');
  const j=pkg.json,only={...j,scene:0,scenes:[{nodes:[def.id]}],animations:def.clips};
  const manager=new T.LoadingManager();manager.setURLModifier(u=>{if(u.startsWith('blob:')||u.startsWith('data:'))return u;throw Error('Unexpected remote model asset.');});
  const ld=new GLTFLoader(manager).setDRACOLoader(draco);
  ld.register(()=>({name:'one-pinned-wall',loadBufferView:readPinnedView,loadBuffer(){throw Error('Unexpected full-buffer decode.');}}));
  const g=await ld.parseAsync(JSON.stringify(only),location.href);
  if(id!==epoch||signal.aborted){dispose(g.scene);return;}
  if(g.scene.children.length!==1||g.scene.children[0].userData.wall!==k||g.animations.length!==def.clips.length){dispose(g.scene);throw Error('Wall identity mismatch.');}
  current=g.scene;scene.add(current);canvas.hidden=false;box=new T.Box3().setFromObject(current);box.getCenter(center);
  yaw=phi=0;
  mixer=new T.AnimationMixer(current);
  actions=g.animations.map(c=>{const {clip,repeat,loop,timeScale}=resolveMotionPlayback(T,g,k,c);const a=mixer.clipAction(clip).setLoop(loop,repeat?Infinity:1).setEffectiveTimeScale(timeScale);a.clampWhenFinished=!repeat;return a.play()});
  mixer.update(0);
  await legacy.attach(g,k,R10_PIN.sha256,readPinnedView);if(id!==epoch||signal.aborted)return;activeKey=k;motionControls();render();
  front.disabled=angle.disabled=false;
 }finally{wall.disabled=false;}
}
async function boot(){
 if(busy)return;
 busy=true;start.disabled=true;bar.hidden=false;bar.value=0;let loaded=0;
 try{
  const r=await fetch(new URL(R10_PIN.manifestPath,rootURL),{signal,redirect:'error',credentials:'same-origin',cache:'no-cache'});
  check(r.ok,'Model manifest unavailable.');const manifest=await r.json();
  check(manifest.bytes===R10_PIN.bytes&&manifest.sha256===R10_PIN.sha256&&manifest.parts?.length===3,'Model manifest did not match R10.');
  const blocks=[];
  for(const [i,row] of manifest.parts.entries()){
   const p=R10_PIN.parts[i];
   check(row.name===p.name&&row.sha256===p.sha256&&row.bytes===p.bytes,'Unexpected model part.');
   const partRes=await fetch(new URL(R10_PIN.partsDirectory+row.name,rootURL),{signal,redirect:'error',credentials:'same-origin'});
   check(partRes.ok&&partRes.body,'A model part did not load.');
   const stream=partRes.body.pipeThrough(new TransformStream({transform(part,out){loaded+=part.byteLength;check(loaded<=R10_PIN.bytes,'Model exceeded its expected size.');bar.value=Math.min(97,loaded/R10_PIN.bytes*97);status.textContent='Loading R10 model: '+(loaded/1e6).toFixed(1)+' / '+(R10_PIN.bytes/1e6).toFixed(1)+' MB';out.enqueue(part);}}));
   const part=await new Response(stream).blob();check(part.size===row.bytes&&await sha(await part.arrayBuffer())===row.sha256,'A model part did not verify.');blocks.push(part);
  }
  const blob=new Blob(blocks,{type:'model/gltf-binary'});status.textContent='Verifying the R10 model...';
  check(blob.size===R10_PIN.bytes&&await sha(await blob.arrayBuffer())===R10_PIN.sha256,'R10 verification failed.');
  pkg=await inspectPinnedGlb(blob,signal,rootURL);if(!re)webgl();await draw(wall.value);bar.value=100;bar.hidden=true;start.hidden=true;
 }catch(error){status.textContent='Could not open the R10 model. Retry the preview.';bar.hidden=true;start.disabled=false;start.textContent='Retry R10 preview';if(!signal.aborted)console.error(error);}
 finally{busy=false;}
}
start.addEventListener('click',()=>void boot());wall.addEventListener('change',()=>void draw(wall.value).catch(error=>{status.textContent='This wall could not open. Select another wall to keep reviewing.';console.error(error);}));
front.addEventListener('click',()=>{yaw=phi=0;render()});angle.addEventListener('click',()=>{yaw=.34;phi=.18;render()});
let tracking;
canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;tracking={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(tracking?.id!==e.pointerId)return;yaw+=(e.clientX-tracking.x)*.009;phi=Math.max(-.55,Math.min(.55,phi+(e.clientY-tracking.y)*.007));tracking={id:e.pointerId,x:e.clientX,y:e.clientY};render();});
for(const s of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(s,e=>{if(tracking?.id===e.pointerId)tracking=null;});
addEventListener('resize',render);
addEventListener('pagehide',()=>{epoch++;life.abort();legacy.release();detachMotion();if(current)dispose(current);draco?.dispose();env?.dispose();re?.dispose()},{once:true});
addEventListener('pageshow',e=>{if(e.persisted&&signal.aborted)location.reload();});
