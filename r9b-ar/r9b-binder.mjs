import {R9B_PIN} from "./r9b-asset-pin.mjs";
import {continueClip} from '../r5/continuity.mjs';
import {stageNarrowCorners} from "./narrow-corners.mjs";
import {prepareR5HouseMotion} from "./house-r5-motion.mjs";
import {mountR5SideEffects} from "./r7-side-effects.mjs";
import {mountOriginalR5Cues} from './pilot-fx/mount-original-r5-cues.mjs';
// Local-only AR renderer for a byte-pinned self-contained R5 asset.
// Inactive walls stay encoded. GLTFLoader is admitted exactly one root per parse.
const NARROW_HANDWHEEL_CLIP="V15 signed motion | narrow | NW | Marked six-spoke handwheel";
const WALLS=Object.freeze(['garage-right','garage-left','narrow','house','left-side','right-side','driveway']);
const EXPECTED_ROOT=Object.freeze({'garage-right':'n470','garage-left':'n3960',narrow:'n4190',house:'n5118','left-side':'n11194','right-side':'n16905',driveway:'n18656'});
export const R5=Object.freeze({path:'Steampunk-V18-R9B.glb',bytes:R9B_PIN.bytes,sha:R9B_PIN.sha256});
const fail=(ok,msg)=>{if(!ok)throw new Error(msg);};
const local=['localhost','127.0.0.1','[::1]'];
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const vec=(a,n)=>a&&typeof a.length==='number'&&a.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
const triplet=v=>vec(v,3)??(v&&vec([v.x,v.y,v.z],3));
const quat=v=>vec(v,4)??(v&&vec([v.x,v.y,v.z,v.w],4));
const posInt=x=>Number.isSafeInteger(x)&&x>=0;
export async function inspectPinnedGlb(blob,signal){
 fail(blob.size===R5.bytes,'Model file size did not match R5.');signal.throwIfAborted();
 const mini=new DataView(await blob.slice(0,20).arrayBuffer());
 fail(mini.getUint32(0,true)===0x46546c67&&mini.getUint32(4,true)===2&&mini.getUint32(8,true)===R5.bytes&&mini.getUint32(16,true)===0x4e4f534a,'Unexpected model container.');
 const jsonLength=mini.getUint32(12,true),at=20+jsonLength;
 fail(jsonLength<36e6&&at+8<blob.size,'Invalid model manifest length.');
 const json=JSON.parse(await blob.slice(20,at).text());
 const binHead=new DataView(await blob.slice(at,at+8).arrayBuffer()), start=at+8;
 const bytes=binHead.getUint32(0,true);
 fail(binHead.getUint32(4,true)===0x004e4942&&start+bytes===blob.size&&json.asset?.version==='2.0'&&json.buffers?.length===1&&!json.buffers[0].uri&&json.buffers[0].byteLength<=bytes,'Expected one self-contained R5 model.');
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
 fail(json.animations?.length===17,'Expected 17 signed R5 motion tracks.');
 for(const clip of json.animations){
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
export function createR5RenderBinder({overlayCanvas,assets,registrations,onProgress=()=>{},onError=()=>{}}){
 const base=new URL(assets,location.href);
 fail(isSecureContext&&(local.includes(location.hostname)||location.origin==='https://shayan-kazeyami.github.io'&&base.pathname==='/steampunk-ar/')&&base.origin===location.origin&&base.pathname.endsWith('/')&&!base.username&&!base.password,'Use the Steampunk AR delivery address over HTTPS.');
 fail(overlayCanvas?.getContext,'Missing transparent overlay.');
 const get=(name)=>new URL(name,base).href;
 let T,GL,renderer,draco,pmrem,environment,scene,camera,pkg;
 let pending,ready=false,closed=false,wanted,active,token=0,xrCanvas,lastViewport,viewReady=false,lastTime=null,frames=0,mounts=0,totalRead=0,decodedClips=[];
 let queue=Promise.resolve();const shutdown=new AbortController();
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const archiveEnabled=true; // Archived motion copied for this R9B review. Playback untested.
 if(archiveEnabled){const intro=document.getElementById('camera-intro');if(intro){const note=document.createElement('strong');note.textContent='Archive motion review: gear clearance has not been checked. ';intro.prepend(note);}}
 const archiveWalls=new Set(['driveway','house','left-side','right-side']);
 const state=()=>Object.freeze({ready,closed,encodedBytes:pkg?.blob.size??0,wallCount:pkg?.byWall.size??0,activeWall:active?.wall??null,decodedWallCount:active?1:0,
   originalEffects:active?.originalEffects?.report()??null,
   archiveDraft:active?.archive?{count:active.archive.count,bindings:active.archive.bindings,seconds:active.archiveRenderedSeconds}:null,
   activeClips:active?.clipRules??[],animationSeconds:active?.mixer.time??0,activeEffects:active?.effects?.report().cues??[],houseMotionOwners:active?.houseMotion?.owners??[],narrowCornerMotion:!!active?.narrowCorners,renderedFrames:frames,draws:renderer?.info.render.calls??0,decodedBufferBytes:totalRead,everMounted:mounts,allClips:decodedClips});
 function resetOriginalEffects(){active?.originalEffects?.reset();lastTime=null;}
 document.addEventListener("visibilitychange",resetOriginalEffects,{signal:shutdown.signal});
 reduced.addEventListener("change",resetOriginalEffects,{signal:shutdown.signal});
 async function load({signal}={}){
  if(pending)return pending;
  const sig=signal?AbortSignal.any([signal,shutdown.signal]):shutdown.signal;
  pending=(async()=>{
   const manifestResponse=await fetch(get(R9B_PIN.manifestPath),{signal:sig,cache:'no-store',credentials:'same-origin',redirect:'error'});
   fail(manifestResponse.ok,'R5 manifest unavailable.');
   const manifest=await manifestResponse.json();
   fail(manifest.bytes===R5.bytes&&manifest.sha256===R5.sha&&manifest.parts?.length===3,'Unexpected R5 material manifest.');
   const pieces=[];let loaded=0;
   for(const [i,part] of manifest.parts.entries()){
    fail(part.sha256===R9B_PIN.parts[i]?.sha256&&part.bytes===R9B_PIN.parts[i]?.bytes&&part.name===R9B_PIN.partsPrefix+i+'.bin'&&posInt(part.bytes)&&part.bytes>0&&part.bytes<=56*1024**2&&/^[a-f0-9]{64}$/.test(part.sha256),'Unexpected model part.');
    const r=await fetch(get(R9B_PIN.partsDirectory+part.name),{signal:sig,credentials:'same-origin',redirect:'error'});
    fail(r.ok&&r.body,'R5 model part unavailable.');
    const stream=r.body.pipeThrough(new TransformStream({transform(bytes,pass){
     loaded+=bytes.byteLength;fail(loaded<=R5.bytes,'R5 model exceeded expected size.');
     onProgress({loaded,total:R5.bytes,stage:'downloading'});pass.enqueue(bytes);
    }}));
    const p=await new Response(stream).blob();
    fail(p.size===part.bytes&&await sha(await p.arrayBuffer())===part.sha256,'R5 model part did not verify.');
    pieces.push(p);
   }
   const blob=new Blob(pieces,{type:'model/gltf-binary'});sig.throwIfAborted();
   fail(blob.size===R5.bytes,'R5 model did not finish downloading.');
   onProgress({loaded,total:R5.bytes,stage:'verifying'});
   fail(await sha(await blob.arrayBuffer())===R5.sha,'R5 model verification failed.');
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
   ready=true;onProgress({loaded,total:R5.bytes,stage:'ready'});return state();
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
  if(active){active.originalEffects?.dispose();active.narrowCorners?.dispose();active.houseMotion?.dispose();active.effects?.dispose();active.mixer.stopAllAction();active.mixer.uncacheRoot(active.gltf.scene);active.anchor.removeFromParent();liquidate(active.gltf.scene);}
  active=null;lastTime=null;
 }
 function render(){
  if(closed||!renderer)return;
  if(!viewReady||!active){renderer.clear(true,true,true);overlayCanvas.hidden=true;return;}
  overlayCanvas.hidden=false;
  const w=Math.max(1,overlayCanvas.clientWidth),h=Math.max(1,overlayCanvas.clientHeight),dpr=Math.min(1.25,devicePixelRatio||1);
  if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);
  if(overlayCanvas.width!==Math.floor(w*dpr)||overlayCanvas.height!==Math.floor(h*dpr))renderer.setSize(w,h,false);
  const archiveTime=viewReady&&!document.hidden&&!reduced.matches?active.mixer.time:0;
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
 async function mount(id,wall){
  if(closed||id!==token)return false;
  const package0=pkg, def=package0.byWall.get(wall);
  const {json,blob,start}=package0;
  const selected={...json,scene:0,scenes:[{nodes:[def.id]}],animations:def.clips};
  let gltf,anchor,effects=null,houseMotion=null,narrowCorners=null,archive=null,originalEffects=null,handwheelAction=null;
  try{
   const manager=new T.LoadingManager();
   manager.setURLModifier(u=>{
    if(u.startsWith('blob:')||u.startsWith('data:'))return u;
    throw Error('Model attempted a network asset fetch.');
   });
   const loader=new GL(manager).setDRACOLoader(draco);
   const unique=new Set();totalRead=0;
   loader.register(()=>({name:'r5-exact-local-buffer-view',
    loadBufferView(index){
     const q=json.bufferViews[index];fail(q&&q.buffer===0,'Unknown local model buffer.');
     if(!unique.has(index)){unique.add(index);totalRead+=q.byteLength;}
     const p=start+(q.byteOffset??0);
     return blob.slice(p,p+q.byteLength).arrayBuffer();
    },
    loadBuffer(){throw Error('Full model buffer is not a wall dependency.');}
   }));
   gltf=await loader.parseAsync(JSON.stringify(selected),base.href);
   if(closed||id!==token){liquidate(gltf.scene);return false;}
   const root=gltf.scene.children[0];
   fail(gltf.scene.children.length===1&&root?.userData?.wall===wall&&gltf.animations.length===def.clips.length,'Incorrect decoded wall or motions.');
   root.updateWorldMatrix(true,true);
   if(wall==="left-side"||wall==="right-side")try{effects=mountR5SideEffects(T,root,{includeSteam:true,validatedAssetSHA:R5.sha});}catch(e){console.warn("R5 side effect admission failed",e);}
   if(wall==='narrow')try{narrowCorners=stageNarrowCorners(T,root,R5.sha);}catch(e){console.warn('Narrow corner motion admission failed',e);}
   if(wall==='house')try{
    houseMotion=await prepareR5HouseMotion({T,root,assetSHA256:R5.sha,isCurrent:()=>id===token&&!closed});
   }catch(e){if(id===token&&!closed)console.warn('House motion admission failed',e);}
   if(archiveEnabled&&archiveWalls.has(wall))try{
    const {bindLegacyGears}=await import('./legacy-gear-motion.mjs');
    if(id===token&&!closed)archive=bindLegacyGears(T,root,wall,R5.sha);
   }catch(e){if(id===token&&!closed)console.warn('Archived gear draft admission failed; showing signed motion only.',e);}
   if(closed||id!==token){narrowCorners?.dispose();houseMotion?.dispose();effects?.dispose();liquidate(gltf.scene);return false;}
   const placement=new T.Group();placement.matrix.fromArray(registrations[wall].targetToModel).multiply(root.matrixWorld.clone().invert());placement.matrixAutoUpdate=false;
   placement.add(gltf.scene);anchor=new T.Group();anchor.add(placement);scene.add(anchor);
   const mixer=new T.AnimationMixer(gltf.scene),clipRules=[];
   if(wall==='right-side'||wall==='narrow')try{originalEffects=mountOriginalR5Cues({T,gltf,assetSHA256:R5.sha,authorized:true});}catch(e){console.warn('Exact R7 additional FX admission failed; keeping existing effects.',e);}
   for(const clip of gltf.animations){
    const play=continueClip(T,clip),{repeat,method,tailSeconds}=play;
    const action=mixer.clipAction(play.clip).setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);
    action.clampWhenFinished=!repeat;action.play();if(wall==='narrow'&&clip.name===NARROW_HANDWHEEL_CLIP)handwheelAction=action;clipRules.push({name:clip.name,repeat,method,tailSeconds});
   }
   active={wall,anchor,gltf,mixer,clipRules,effects,houseMotion,narrowCorners,archive,archiveRenderedSeconds:0,originalEffects,handwheelAction};decodedClips=clipRules;mounts++;applyPose(wanted.pose);render();return true;
  }catch(e){
   originalEffects?.dispose();narrowCorners?.dispose();houseMotion?.dispose();effects?.dispose();if(anchor)anchor.removeFromParent();if(gltf)liquidate(gltf.scene);if(id===token&&!closed){wanted=null;render();onError(e);}return false;
  }
 }
 function show({kind='found',wallId,detail}){
  if(!ready||closed||!WALLS.includes(wallId))return Promise.resolve(false);
  if(wallId==='garage-left'||wallId==='garage-right'){hide();return Promise.resolve(false);}
  if(kind==='lost'){hide({wallId});return Promise.resolve(false);}
  const pose=poseFor(detail);if(!pose){hide({wallId});return Promise.resolve(false);}
  if(kind==='updated'&&wanted?.wall!==wallId)return Promise.resolve(false);
  if(wanted?.wall===wallId){wanted.pose=pose;if(active?.wall===wallId)applyPose(pose);return Promise.resolve(true);}
  wanted={wall:wallId,pose};const id=++token;drop();render();
  queue=queue.catch(()=>{}).then(()=>mount(id,wallId));return queue;
 }
 function hide({wallId}={}){
  if(wallId&&wanted?.wall!==wallId)return;
  wanted=null;token++;drop();render();
 }
 function updateProjection(a={}){
  if(a.canvas&&a.canvas!==overlayCanvas)xrCanvas=a.canvas;
  const w=a.canvasWidth??xrCanvas?.width,h=a.canvasHeight??xrCanvas?.height;
  const xr=globalThis.XR8?.XrController;
  if(!xr?.updateCameraProjectionMatrix||!xrCanvas||!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||lastViewport?.w===w&&lastViewport?.h===h)return;
  xr.updateCameraProjectionMatrix({cam:{pixelRectWidth:w,pixelRectHeight:h,nearClipPlane:.01,farClipPlane:1000},updateRecenterPoint:false});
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
   if(!document.hidden&&!reduced.matches){
    active.mixer.update(dt);
    active.effects?.update(active.mixer.time,true);
    if(active.originalEffects)try{
     active.originalEffects.tick({dt,tracked:true,visible:true,reducedMotion:false,handwheelSeconds:active.mixer.time,handwheelPlaying:active.handwheelAction?.isRunning()===true});
    }catch(e){console.warn('Exact R7 additional FX stopped; keeping existing effects.',e);active.originalEffects.dispose();active.originalEffects=null;}
    active.houseMotion?.sample(active.mixer.time);
    active.narrowCorners?.sample(active.mixer.time);
   }else{resetOriginalEffects();active.effects?.stop();active.houseMotion?.reset();active.narrowCorners?.sample(0);lastTime=null;}
  }else{resetOriginalEffects();active?.effects?.stop();active?.narrowCorners?.sample(0);}
  render();
 }
 const pipelineModules=[{name:'steampunk-r9b-overlay-render',onStart:updateProjection,onCanvasSizeChange:updateProjection,onVideoSizeChange:updateProjection,
   onUpdate:({processCpuResult}={})=>{updateProjection();updateCamera(processCpuResult?.reality);drawFrame();},
   onDetach:()=>{viewReady=false;xrCanvas=null;lastViewport=null;hide();},onPaused:()=>{viewReady=false;hide();}}];
 async function dispose(){
  if(closed)return;
  closed=true;shutdown.abort();wanted=null;ready=false;token++;drop();overlayCanvas.hidden=true;
  await queue.catch(()=>{});
  draco?.dispose();environment?.dispose();pmrem?.dispose();renderer?.dispose();renderer?.forceContextLoss();
  pkg=null;
 }
 return {load,show,hide,dispose,state,pipelineModules};
}

