import {R10_PIN} from "./r10-asset-pin.mjs";
import {continueClip} from '../r5/continuity.mjs';
import {mountR10Runtime} from './r10-runtime.mjs?v=r10-garage-gear-v2';
import {mountCandidateFeatures} from './candidate-motion-and-features.mjs';




// Local-only AR renderer for a byte-pinned self-contained R5 asset.
// Inactive walls stay encoded. GLTFLoader is admitted exactly one root per parse.
const NARROW_HANDWHEEL_CLIP="V15 signed motion | narrow | NW | Marked six-spoke handwheel";
const WALLS=Object.freeze(['garage-right','garage-left','narrow','house','left-side','right-side','driveway']);
const EXPECTED_ROOT=R10_PIN.roots;
export const R10=Object.freeze({path:'Steampunk-V18-R10.glb',bytes:R10_PIN.bytes,sha:R10_PIN.sha256});
const fail=(ok,msg)=>{if(!ok)throw new Error(msg);};
const local=['localhost','127.0.0.1','[::1]'];
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const vec=(a,n)=>a&&typeof a.length==='number'&&a.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
const triplet=v=>vec(v,3)??(v&&vec([v.x,v.y,v.z],3));
const quat=v=>vec(v,4)??(v&&vec([v.x,v.y,v.z,v.w],4));
const posInt=x=>Number.isSafeInteger(x)&&x>=0;
export async function inspectPinnedGlb(blob,signal){
 fail(blob.size===R10.bytes,'Model file size did not match R5.');signal.throwIfAborted();
 const mini=new DataView(await blob.slice(0,20).arrayBuffer());
 fail(mini.getUint32(0,true)===0x46546c67&&mini.getUint32(4,true)===2&&mini.getUint32(8,true)===R10.bytes&&mini.getUint32(16,true)===0x4e4f534a,'Unexpected model container.');
 const jsonLength=mini.getUint32(12,true),at=20+jsonLength;
 fail(jsonLength<36e6&&at+8<blob.size,'Invalid model manifest length.');
 const json=JSON.parse(await blob.slice(20,at).text());
 const binHead=new DataView(await blob.slice(at,at+8).arrayBuffer()), start=at+8;
 const bytes=binHead.getUint32(0,true);
 fail(binHead.getUint32(4,true)===0x004e4942&&start+bytes===blob.size&&json.asset?.version==='2.0'&&json.buffers?.length===1&&!json.buffers[0].uri&&json.buffers[0].byteLength<=bytes,'Expected one self-contained R10 model.');
 fail(json.bufferViews.every(x=>x.buffer===0&&posInt(x.byteOffset??0)&&posInt(x.byteLength)&&(x.byteOffset??0)+x.byteLength<=bytes)&&
   json.images.every(x=>!x.uri&&posInt(x.bufferView)&&x.bufferView<json.bufferViews.length),'Model contains a nonportable reference.');
 const roots=json.scenes?.[json.scene??0]?.nodes;fail(roots?.length===7,'Expected seven wall roots.');
 const byWall=new Map(), ownership=new Map();
 for(const id of roots){
  const root=json.nodes[id], w=root?.extras?.wall;
  fail(WALLS.includes(w)&&root.extras.sourceId===EXPECTED_ROOT[w]&&!byWall.has(w),'Unrecognized R5 wall identity.');
  const pending=[id];
  while(pending.length){
   const i=pending.pop(), n=json.nodes[i];fail(n&&!ownership.has(i),'Duplicate, cyclic or missing wall placement.');
   ownership.set(i,w);pending.push(...n.children??[]);
  }
  byWall.set(w,{id,clips:[]});
 }
 const animations=json.animations??[];
 fail(animations.length===R10_PIN.clipCount,'Unexpected R10 embedded motion roster.');
 for(const clip of animations){
  const w=ownership.get(clip.channels?.[0]?.target?.node);
  fail(byWall.has(w)&&clip.channels.every(c=>ownership.get(c.target?.node)===w),'Motion crosses wall registrations.');
  byWall.get(w).clips.push(clip);
 }
 return {blob,json,start,byWall};
}
function poseFor(x){
 const p=triplet(x?.position),q=quat(x?.rotation),s=x?.scale,ww=x?.scaledWidth,hh=x?.scaledHeight;
 if(!p||!q||Math.abs(Math.hypot(...q)-1)>.015||!Number.isFinite(s)||s<=0||!Number.isFinite(ww)||ww<=0)return null;
 const props=x?.properties;let swap=false;
 if(props){
  if(x.type!=='FLAT'||typeof props.isRotated!=='boolean'||!Number.isFinite(props.width)||props.width<=0||!Number.isFinite(props.height)||props.height<=0||!Number.isFinite(hh)||hh<=0)return null;
  const ratio=props.isRotated?props.height/props.width:props.width/props.height;
  if(Math.abs((ww/hh)/ratio-1)>.002)return null;
  swap=!props.isRotated&&props.width>props.height;
 }
 return {p,q,w:(swap?hh:ww)*s,swap};
}
export function createR10RenderBinder({overlayCanvas,assets,registrations,onProgress=()=>{},onError=()=>{}}){
 const base=new URL(assets,location.href);
 fail(isSecureContext&&(local.includes(location.hostname)||location.origin==='https://shayan-kazeyami.github.io'&&base.pathname==='/steampunk-ar/r10-clock-light-review/')&&base.origin===location.origin&&base.pathname.endsWith('/')&&!base.username&&!base.password,'Use the Steampunk AR delivery address over HTTPS.');
 fail(overlayCanvas?.getContext,'Missing transparent overlay.');
 const get=(name)=>new URL(name,base).href;
 let T,GL,renderer,draco,pmrem,environment,scene,camera,pkg;
 let pending,ready=false,closed=false,wanted,active,token=0,xrCanvas,lastViewport,viewReady=false,lastTime=null,frames=0,mounts=0,totalRead=0,decodedClips=[];
 let queue=Promise.resolve();const shutdown=new AbortController();
 let selectedWall=null,mountAbort=null;
 const MAX_OVERLAY_PIXELS=1_600_000;
 let motionEnabled=!matchMedia("(prefers-reduced-motion: reduce)").matches;
 const state=()=>Object.freeze({ready,closed,encodedBytes:pkg?.blob.size??0,wallCount:pkg?.byWall.size??0,activeWall:active?.wall??null,decodedWallCount:active?1:0,
   originalEffects:active?.originalEffects?.report()??null,
   archiveDraft:active?.archive?{count:active.archive.count,bindings:active.archive.bindings,seconds:active.archiveRenderedSeconds}:null,
   activeClips:active?.clipRules??[],quality:active?.features?.report()??null,
   overlayPixels:[overlayCanvas.width,overlayCanvas.height],triangles:renderer?.info.render.triangles??0,animationSeconds:active?.mixer.time??0,activeEffects:active?.effects?.report().cues??[],houseMotionOwners:active?.houseMotion?.owners??[],narrowCornerMotion:!!active?.narrowCorners,renderedFrames:frames,draws:renderer?.info.render.calls??0,decodedBufferBytes:totalRead,everMounted:mounts,allClips:decodedClips});
 function resetOriginalEffects(){active?.originalEffects?.reset();active?.glass?.reset?.();lastTime=null;}
 document.addEventListener("visibilitychange",resetOriginalEffects,{signal:shutdown.signal});

 async function load({signal}={}){
  fail(R10_PIN.admitted===true&&R10_PIN.registrationCompatible===true&&R10_PIN.parts?.length===3&&/^[a-f0-9]{64}$/.test(R10_PIN.sha256)&&Object.keys(EXPECTED_ROOT??{}).length===7,"R10 model and camera registration have not been admitted.");
  if(pending)return pending;
  const sig=signal?AbortSignal.any([signal,shutdown.signal]):shutdown.signal;
  pending=(async()=>{
   const manifestResponse=await fetch(get(R10_PIN.manifestPath),{signal:sig,cache:'no-store',credentials:'same-origin',redirect:'error'});
   fail(manifestResponse.ok,'R10 manifest unavailable.');
   const manifest=await manifestResponse.json();
   fail(manifest.bytes===R10.bytes&&manifest.sha256===R10.sha&&manifest.parts?.length===3,'Unexpected R10 model manifest.');
   const pieces=[];let loaded=0;
   for(const [i,part] of manifest.parts.entries()){
    fail(part.sha256===R10_PIN.parts[i]?.sha256&&part.bytes===R10_PIN.parts[i]?.bytes&&part.name===R10_PIN.partsPrefix+i+'.bin'&&posInt(part.bytes)&&part.bytes>0&&part.bytes<=56*1024**2&&/^[a-f0-9]{64}$/.test(part.sha256),'Unexpected model part.');
    const r=await fetch(get(R10_PIN.partsDirectory+part.name),{signal:sig,credentials:'same-origin',redirect:'error'});
    fail(r.ok&&r.body,'R10 model part unavailable.');
    const stream=r.body.pipeThrough(new TransformStream({transform(bytes,pass){
     loaded+=bytes.byteLength;fail(loaded<=R10.bytes,'R10 model exceeded expected size.');
     onProgress({loaded,total:R10.bytes,stage:'downloading'});pass.enqueue(bytes);
    }}));
    const p=await new Response(stream).blob();
    fail(p.size===part.bytes&&await sha(await p.arrayBuffer())===part.sha256,'R10 model part did not verify.');
    pieces.push(p);
   }
   const blob=new Blob(pieces,{type:'model/gltf-binary'});sig.throwIfAborted();
   fail(blob.size===R10.bytes,'R10 model did not finish downloading.');
   onProgress({loaded,total:R10.bytes,stage:'verifying'});
   fail(await sha(await blob.arrayBuffer())===R10.sha,'R10 model verification failed.');
   pkg=await inspectPinnedGlb(blob,sig);
   for(const w of WALLS){
    const a=registrations[w]?.targetToModel;
    fail(vec(a,16)&&a[3]===0&&a[7]===0&&a[11]===0&&a[15]===1,'Invalid provisional registration.');
   }
   let Draco,Room;
   [T,{GLTFLoader:GL},{DRACOLoader:Draco},{RoomEnvironment:Room}]=await Promise.all([
    import(get('v17/vendor/three.module.min.js')),import(get('v17/vendor/GLTFLoader.js')),import(get('v17/vendor/DRACOLoader.js')),import(get('v17/vendor/RoomEnvironment.js'))
   ]);sig.throwIfAborted();
   fail(T.REVISION==='158','Renderer revision changed.');
   renderer=new T.WebGLRenderer({canvas:overlayCanvas,alpha:true,antialias:true,premultipliedAlpha:true});
   renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
   scene=new T.Scene();camera=new T.PerspectiveCamera();
   pmrem=new T.PMREMGenerator(renderer);const room=new Room();environment=pmrem.fromScene(room,.04);room.dispose();scene.environment=environment.texture;
   scene.add(new T.HemisphereLight(0xfff4e5,0x716779,1.9));
   const key=new T.DirectionalLight(0xffefe2,1.8);key.position.set(2,3,5);scene.add(key);
   draco=new Draco().setDecoderPath(get('v17/vendor/draco/')).setWorkerLimit(2);
   await draco._initDecoder();sig.throwIfAborted();
   ready=true;onProgress({loaded,total:R10.bytes,stage:'ready'});return state();
  })();
  return pending;
 }
 function liquidate(group){
  const geometries=new Set(),mats=new Set(),textures=new Set(),images=new Set();
  group?.traverse(o=>{
   if(o.isInstancedMesh)o.dispose?.();if(o.geometry)geometries.add(o.geometry);
   for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mats.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}
  });
  for(const g of geometries)g.dispose();for(const m of mats)m.dispose();
  for(const t of textures){if(t.image?.close)images.add(t.image);t.dispose();}
  for(const i of images)i.close();
 }
 function drop(){
  if(active){active.features?.dispose();active.originalEffects?.dispose();active.glass?.dispose?.();active.archive?.dispose?.();active.narrowCorners?.dispose();active.houseMotion?.dispose();active.effects?.dispose();active.mixer.stopAllAction();active.mixer.uncacheRoot(active.gltf.scene);active.anchor.removeFromParent();liquidate(active.gltf.scene);}
  active=null;lastTime=null;
 }
 function render(){
  if(closed||!renderer)return;
  if(!viewReady||!active){if(!overlayCanvas.hidden)renderer.clear(true,true,true);overlayCanvas.hidden=true;return;}
  overlayCanvas.hidden=false;
  // Center-contain camera and overlay at the same XR8 framebuffer aspect.
  const w=xrCanvas?.width,h=xrCanvas?.height;
  if(!w||!h||w<2||h<2){overlayCanvas.hidden=true;return;}
  const ratio=Math.min(1,Math.sqrt(MAX_OVERLAY_PIXELS/(w*h)));
  const width=Math.max(2,Math.floor(w*ratio)), height=Math.max(2,Math.floor(h*ratio));
  if(overlayCanvas.width!==width||overlayCanvas.height!==height)renderer.setSize(width,height,false);
  active.features?.update();
  active.glass?.syncFrame?.({rig:active.anchor,camera});
  const archiveTime=viewReady&&!document.hidden?active.mixer.time:0;
  active.archiveRenderedSeconds=active.archive?archiveTime:0;
  if(active.archive) active.archive.draw(archiveTime,()=>renderer.render(scene,camera));
  else renderer.render(scene,camera);
  frames++;
 }
 function applyPose(q){
  if(!active)return;
  const r=active.anchor;
  r.position.fromArray(q.p);r.quaternion.fromArray(q.q).normalize();
  if(q.swap)r.quaternion.multiply(new T.Quaternion(0,0,-Math.SQRT1_2,Math.SQRT1_2));
  r.scale.setScalar(q.w);r.updateMatrix();
 }
 async function mount(id,wall,signal){
  if(closed||id!==token)return false;
  const package0=pkg, def=package0.byWall.get(wall);
  const {json,blob,start}=package0;
  const selected={...json,scene:0,scenes:[{nodes:[def.id]}],animations:def.clips};
  let gltf,anchor,features=null,effects=null,houseMotion=null,narrowCorners=null,archive=null,originalEffects=null,glass=null,handwheelAction=null;
  try{
   const manager=new T.LoadingManager();
   manager.setURLModifier(u=>{
    if(u.startsWith('blob:')||u.startsWith('data:'))return u;
    throw Error('Model attempted a network asset fetch.');
   });
   const loader=new GL(manager).setDRACOLoader(draco);
   const unique=new Set();totalRead=0;
   function readBufferView(index){
    signal.throwIfAborted();
    const q=json.bufferViews[index];fail(q&&q.buffer===0,'Unknown local model buffer.');
    if(!unique.has(index)){unique.add(index);totalRead+=q.byteLength;}
    const p=start+(q.byteOffset??0);
    return blob.slice(p,p+q.byteLength).arrayBuffer();
   }
   loader.register(()=>({name:'r5-exact-local-buffer-view',
    loadBufferView:readBufferView,
    loadBuffer(){throw Error('Full model buffer is not a wall dependency.');}
   }));
   gltf=await loader.parseAsync(JSON.stringify(selected),base.href);
   if(closed||id!==token){liquidate(gltf.scene);return false;}
   const root=gltf.scene.children[0];
   fail(gltf.scene.children.length===1&&root?.userData?.wall===wall&&gltf.animations.length===def.clips.length,'Incorrect decoded wall or motions.');
   root.updateWorldMatrix(true,true);
   const legacy=await mountR10Runtime({T,gltf,root,wall,assetSHA256:R10.sha,readBufferView,signal,isCurrent:()=>id===token&&!closed&&!signal.aborted});
   ({effects=null,houseMotion=null,narrowCorners=null,archive=null,originalEffects=null,glass=null}=legacy??{});
   if(closed||id!==token){glass?.dispose?.();archive?.dispose?.();originalEffects?.dispose();narrowCorners?.dispose();houseMotion?.dispose();effects?.dispose();liquidate(gltf.scene);return false;}
   features=await mountCandidateFeatures({T,gltf,root,wall,scope:'camera-compositor',signal,readBufferView,
    isCurrent:()=>id===token&&!closed&&!signal.aborted});
   signal.throwIfAborted();
   const placement=new T.Group();placement.matrix.fromArray(registrations[wall].targetToModel).multiply(root.matrixWorld.clone().invert());placement.matrixAutoUpdate=false;
   placement.add(gltf.scene);anchor=new T.Group();anchor.add(placement);scene.add(anchor);
   const mixer=new T.AnimationMixer(gltf.scene),clipRules=[];
   for(const clip of gltf.animations){
    const play=continueClip(T,clip),{repeat,method,tailSeconds}=play;
    const action=mixer.clipAction(play.clip).setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);
    action.clampWhenFinished=!repeat;action.play();if(wall==='narrow'&&clip.name===NARROW_HANDWHEEL_CLIP)handwheelAction=action;clipRules.push({name:clip.name,repeat,method,tailSeconds});
   }
   mixer.update(0);
   active={wall,anchor,gltf,features,mixer,clipRules,effects,houseMotion,narrowCorners,archive,archiveRenderedSeconds:0,originalEffects,glass,handwheelAction};decodedClips=clipRules;mounts++;applyPose(wanted.pose);render();return true;
  }catch(e){
   features?.dispose();originalEffects?.dispose();glass?.dispose?.();archive?.dispose?.();narrowCorners?.dispose();houseMotion?.dispose();effects?.dispose();if(anchor)anchor.removeFromParent();if(gltf)liquidate(gltf.scene);if(id===token&&!closed){wanted=null;render();onError(e);}return false;
  }
 }
 function show({kind='found',wallId,detail}){
  if(!ready||closed||!WALLS.includes(wallId))return Promise.resolve(false);
  if(kind==='lost'){hide({wallId});return Promise.resolve(false);}
  if(kind==='updated'&&selectedWall!==wallId)return Promise.resolve(false);
  if(kind==='found')selectedWall=wallId;
  const pose=poseFor(detail);
  if(!pose){
   clearRender();
   return Promise.resolve(false);
  }
  if(wanted?.wall===wallId){
   wanted.pose=pose;
   if(active?.wall===wallId)applyPose(pose);
   return Promise.resolve(true);
  }
  clearRender();
  const id=token;
  const controller=new AbortController();
  mountAbort=controller;
  wanted={wall:wallId,pose};
  queue=queue.catch(()=>{}).then(()=>mount(id,wallId,controller.signal));
  return queue;
 }
 function clearRender(){
  wanted=null;token++;
  mountAbort?.abort();mountAbort=null;
  drop();render();
 }
 function hide({wallId}={}){
  if(wallId&&selectedWall!==wallId)return;
  selectedWall=null;
  clearRender();
 }
 function updateProjection(a={}){
  if(a.canvas&&a.canvas!==overlayCanvas)xrCanvas=a.canvas;
  const w=a.canvasWidth??xrCanvas?.width,h=a.canvasHeight??xrCanvas?.height;
  const xr=globalThis.XR8?.XrController;
  if(!xr?.updateCameraProjectionMatrix||!xrCanvas||!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||lastViewport?.w===w&&lastViewport?.h===h)return;
  xr.updateCameraProjectionMatrix({cam:{pixelRectWidth:w,pixelRectHeight:h,nearClipPlane:.025,farClipPlane:90},updateRecenterPoint:false});
  lastViewport={w,h};
 }
 function updateCamera(reality){
  const p=triplet(reality?.position),q=quat(reality?.rotation),m=vec(reality?.intrinsics,16);
  viewReady=Boolean(p&&q&&m&&Math.abs(Math.hypot(...q)-1)<.02);
  if(viewReady){
   camera.projectionMatrix.fromArray(m);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   camera.position.fromArray(p);camera.quaternion.fromArray(q).normalize();camera.updateMatrixWorld(true);
  }
 }
 function drawFrame(now=performance.now()){
  if(active&&viewReady){
   const dt=lastTime===null?0:Math.min(.1,Math.max(0,(now-lastTime)/1000));lastTime=now;
   if(!document.hidden&&motionEnabled){
    active.mixer.update(dt);
    active.effects?.update(active.mixer.time,true);
    active.glass?.step?.(active.mixer.time);
    if(active.originalEffects)try{
     active.originalEffects.tick({dt,tracked:true,visible:true,reducedMotion:false,handwheelSeconds:active.mixer.time,handwheelPlaying:active.handwheelAction?.isRunning()===true});
    }catch(e){console.warn('Exact R7 additional FX stopped; keeping existing effects.',e);active.originalEffects.dispose();active.originalEffects=null;}
    active.houseMotion?.sample(active.mixer.time);
    active.narrowCorners?.sample(active.mixer.time);
   }else{lastTime=null;}
  }else{resetOriginalEffects();active?.effects?.stop();active?.narrowCorners?.sample(0);}
  render();
 }
 const pipelineModules=[{name:'steampunk-r10-overlay-render',onStart:updateProjection,onCanvasSizeChange:updateProjection,onVideoSizeChange:updateProjection,
   onUpdate:({processCpuResult}={})=>{updateProjection();updateCamera(processCpuResult?.reality);drawFrame();},
   onDetach:()=>{viewReady=false;xrCanvas=null;lastViewport=null;hide();},onPaused:()=>{viewReady=false;hide();}}];
 async function dispose(){
  if(closed)return;
  closed=true;shutdown.abort();ready=false;selectedWall=null;clearRender();overlayCanvas.hidden=true;
  await queue.catch(()=>{});
  draco?.dispose();environment?.dispose();pmrem?.dispose();renderer?.dispose();renderer?.forceContextLoss();
  pkg=null;
 }
 return {load,show,hide,dispose,state,pipelineModules,setMotionEnabled(on){motionEnabled=Boolean(on);lastTime=null;if(!motionEnabled){resetOriginalEffects();active?.effects?.stop();}}};
}


