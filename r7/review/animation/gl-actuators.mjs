import {DATA} from './garage-left-actuator-data.mjs';
const WR='garage-left',CLIP='gl-deliberate-new-actuators-v1';
const must=(x,m)=>{if(!x)throw Error('Garage Left actuators: '+m);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const PACK=DATA.wheel;
function asBytes(a){return new Uint8Array(a.buffer,a.byteOffset,a.byteLength);}
async function sha(a){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',asBytes(a))),x=>x.toString(16).padStart(2,'0')).join('');}
const posmod=(x,d)=>Math.max(0,x)%d;
const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
const TAU=Math.PI*2,rad=Math.PI/180;
const duration=(seconds,max,period)=>max*rad*.5*(1-Math.cos(TAU*posmod(seconds,period)/period));

const SHA='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const active=new WeakSet();
export async function prepareR5GarageLeftActuators({T,renderer,gltf,root,verifiedSha,cameraOff=false}={}){
 if(!cameraOff||root?.userData?.sourceId!=='n3960'||root.userData.wall!==WR||verifiedSha!==SHA)return null;
 must(T.REVISION==='158'&&renderer?.capabilities?.isWebGL2&&!active.has(root),'unqualified renderer or duplicate owner');
 const all=new Map(), duplicate=new Set();
 root.traverse(o=>{const id=o.userData.sourceId;if(!id)return;if(all.has(id))duplicate.add(id);all.set(id,o);});
 const byId=id=>{must(all.has(id)&&!duplicate.has(id),'missing/duplicate '+id);return all.get(id);};
 const targetNames=new Set(Object.keys(DATA.stamps).filter(k=>k!=='n690').map(k=>byId(k).name));
 must(gltf.animations.length===3&&gltf.animations.map(c=>c.name).every(n=>/^V15 signed motion [. ]*garage-left/.test(n.replaceAll('|',' ')))&&
   !gltf.animations.some(c=>c.tracks.some(t=>targetNames.has(T.PropertyBinding.parseTrackName(t.name).nodeName))),'embedded-owner overlap');
 root.updateWorldMatrix(true,true);
 const invParent=root.parent?.matrixWorld.clone().invert()??new T.Matrix4();
 const bnd={},hashes=new Map();
 await Promise.all(Object.entries(DATA.stamps).filter(([k])=>k!=='n690').map(async ([k,s])=>{
  const host=byId(k),mesh=host;
  must(host.parent?.userData.sourceId===s.row.parent&&host.visible&&mesh.isMesh&&!mesh.isInstancedMesh,'receiver role '+k);
  const g=mesh.geometry,p=g.attributes.position,i=g.index;
  must(p?.count===s.vertexCount&&i?.count===3*s.triangles,'topology '+k);
  const m=mesh.matrixWorld.clone().premultiply(invParent);
  must(Math.max(...m.elements.map((v,i)=>Math.abs(v-s.meshWorldNeutral[i])))<1e-6,'neutral '+k);
  if(!hashes.has(g))hashes.set(g,Promise.all([sha(p.array),sha(new Uint32Array(i.array))]));
  const [hp,hi]=await hashes.get(g);
  must(hp===s.geometryPositionsSHA256&&hi===s.geometryIndexU32SHA256,'decoded bytes '+k);
  bnd[k]={mesh,host,rest:host.matrix.clone(),auto:host.matrixAutoUpdate};
 }));
 must(!active.has(root),'duplicate owner after verification');
 const handles=PACK.guardedIds.map(k=>bnd[k+'/keeper-mesh'].mesh),mat0=handles[0].material;
 must(handles.every(m=>m.material===mat0&&m.geometry===handles[0].geometry)&&mat0.isMeshStandardMaterial&&mat0.onBeforeCompile===T.Material.prototype.onBeforeCompile&&mat0.customProgramCacheKey===T.Material.prototype.customProgramCacheKey,'valve material or shared wheel receiver changed');
 let n=0, moving=PACK.startMoving, intervals=[];
 for(const span of PACK.runs){if(moving)intervals.push(`(id>=${n}&&id<${n+span})`); n+=span;moving=!moving;}
 must(n===PACK.count&&intervals.length===13,'non-exact analytic wheel mask');
 const shaderControl={value:0};
 const code=[
  'uniform float glValveRz;',
  'bool glWheelAt(int id){return '+intervals.join('||')+';}',
  'vec3 glValveRotateY(vec3 p){float c=cos(glValveRz),s=sin(glValveRz);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}'
 ].join('\n');
 const mat=mat0.clone(); // one program/material clone, shared by both seats, same textures & physical properties
 mat.name=mat0.name;
 const offset=`vec3(${PACK.centerX.toFixed(9)},0.0,${PACK.centerZ.toFixed(9)})`;
 let compiled=false, disposed=false, enabled=false, degrees={};
 mat.onBeforeCompile=(shader,r)=>{
  mat0.onBeforeCompile.call(mat,shader,r);
  shader.uniforms.glValveRz=shaderControl;
  const v=shader.vertexShader;
  must(v.includes('#include <beginnormal_vertex>')&&v.includes('#include <begin_vertex>'),'unexpected real WebGL2 source');
  shader.vertexShader=code+'\n'+v.replace('#include <beginnormal_vertex>',[
    '#include <beginnormal_vertex>',
    'bool glAsmWheel=glWheelAt(gl_VertexID)&&abs(glValveRz)>1e-8;',
    'if(glAsmWheel){objectNormal=glValveRotateY(objectNormal);',
    '#ifdef USE_TANGENT',
    'objectTangent=glValveRotateY(objectTangent);',
    '#endif',
    '}'
  ].join('\n')).replace('#include <begin_vertex>','#include <begin_vertex>\nif(glAsmWheel)transformed=glValveRotateY(transformed-'+offset+')+'+offset+';');
  compiled=true;
 };
 mat.customProgramCacheKey=()=> 'steampunk:gleft-actuator-selective-wheel-r158-v1';
 const move=new T.Matrix4(), rot=new T.Matrix4(), p=new T.Vector3(...DATA.clockPivotLocal);
 const toClock=new T.Matrix4().makeTranslation(p.x,p.y,p.z), fromClock=new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z);
 const movers=[...Object.keys(DATA.clockDemoSecondsPerRevolution),...Object.keys(DATA.needleDemo)];
 const set=(id,transform)=>{
  const b=bnd[id];b.host.matrixAutoUpdate=false;b.host.matrix.copy(transform);b.host.matrixWorldNeedsUpdate=true;
 };
 function reset(){
  must(!disposed,'controller closed');
  for(const id of movers){
   const b=bnd[id];b.host.matrix.copy(b.rest);b.host.matrixAutoUpdate=b.auto;b.host.matrixWorldNeedsUpdate=true;
  }
  if(enabled){must(handles.every(m=>m.material===mat),'another controller changed wheel materials');handles.forEach(m=>m.material=mat0);}
  enabled=false;shaderControl.value=0;degrees={};
 }
 function apply(t){
  must(!disposed&&Number.isFinite(t),'unsupported time');
  if(t<=0){reset();return;}
  for(const [id,period] of Object.entries(DATA.clockDemoSecondsPerRevolution)){
   const r=-TAU*posmod(t,period)/period;
   set(id,move.copy(toClock).multiply(rot.makeRotationY(r)).multiply(fromClock).multiply(bnd[id].rest));
   degrees[id]=r/rad;
  }
  for(const [id,x] of Object.entries(DATA.needleDemo)){
   const r=duration(t,x.amplitudeDegrees,x.periodSeconds);
   set(id,move.copy(bnd[id].rest).multiply(rot.makeRotationZ(r)));
   degrees[id]=r/rad;
  }
  if(!enabled){must(handles.every(m=>m.material===mat0),'wheel receiver changed before play');handles.forEach(m=>m.material=mat);enabled=true;}
  const w=posmod(t,8.0), eased=w<1.4?ease(w/1.4):w<3.1?1:w<4.8?ease((4.8-w)/1.7):0;
  shaderControl.value=-PACK.limitDegrees*eased*rad;
  degrees.n703=degrees.n704=-PACK.limitDegrees*eased;
 }
 const readback=()=>({kind:'new demo; not Pass10',appliedAnglesDegrees:{...degrees},shaderCompiled:compiled,wheelTargets:PACK.guardedIds,
   wheelMovingTriangles:PACK.movingTriangles,wheelFixedTriangles:PACK.staticTriangles,
   geometriesUnchanged:handles.every(m=>m.geometry===handles[0].geometry),lights:'hold - no binding',mounted:enabled});
 active.add(root);
 return Object.freeze({clipId:CLIP,apply,reset,readback,dispose(){if(disposed)return;reset();disposed=true;active.delete(root);mat.dispose();}});
}
