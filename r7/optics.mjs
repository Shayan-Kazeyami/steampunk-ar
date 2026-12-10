const files=['authored-flat.png','authored-normals-rough.png','front-radiance.webp'];
const expectedScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const VERTEX=`
 attribute vec2 paneUV; attribute vec4 paneRect; attribute vec4 lampRect; attribute vec2 paneSpan;
 attribute vec3 frostNear; attribute vec3 frostMid; attribute vec3 frostPos; attribute vec3 frostNeg;
 varying vec2 vPane; varying vec4 vRect; varying vec4 vLampRect; varying vec2 vSpan; varying vec3 vWorld;
 varying vec3 vFrostNear,vFrostMid,vFrostPos,vFrostNeg;
 void main(){
  vPane=paneUV; vRect=paneRect; vLampRect=lampRect; vSpan=paneSpan;
  vFrostNear=frostNear;vFrostMid=frostMid;vFrostPos=frostPos;vFrostNeg=frostNeg;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
 }`;
const FRAGMENT=`
 uniform sampler2D grBase; uniform sampler2D grMicro; uniform sampler2D grLamp;
 uniform vec3 grFrontalCamera; uniform vec3 grAngularCams[11]; uniform float grAngularYaws[11]; uniform float grAngularOffsets[11];
 uniform float grEmitterDepth; uniform float grLightGain; uniform float grDepthGain; uniform float grMask;
 varying vec2 vPane; varying vec4 vRect; varying vec4 vLampRect; varying vec2 vSpan; varying vec3 vWorld;
 varying vec3 vFrostNear,vFrostMid,vFrostPos,vFrostNeg;
 // Tangential Snell ray slope through window into the lens/recess, not a screen buffer.
 vec2 raySlope(vec3 cameraDirection) {
   vec3 v=normalize(cameraDirection);
   float eta=1./1.5;
   float c=sqrt(max(.001,1.-eta*eta*(1.-v.z*v.z)));
   return eta*vec2(v.x,-v.y)/c;
 }
 void main(){
   vec2 uv=vRect.xy+vPane*vRect.zw;
   vec3 base=texture2D(grBase,uv).rgb;
   vec3 micro=texture2D(grMicro,uv).rgb;
   vec3 eye=normalize(cameraPosition-vWorld);
   float rough=clamp(micro.b,.16,.75);
   vec2 slope=2.*micro.rg-1.;
   vec3 N=normalize(vec3(slope*1.22,1.));
   float facing=max(dot(N,eye),0.);
   float f0=.04;
   float fresnel=f0+(1.-f0)*pow(1.-facing,5.);
   vec3 key=normalize(vec3(-.46,.62,.64));
   vec3 fill=normalize(vec3(.74,.24,.45));
   vec3 h=normalize(key+eye),hf=normalize(fill+eye);
   float detail=.75+.32*dot(N,key)+1.08*(rough-.45)+.46*dot(slope,vec2(.85,.28));
   float gloss=pow(max(dot(h,N),0.),mix(94.,12.,rough))*mix(.09,.028,rough);
   float glossFill=pow(max(dot(hf,N),0.),mix(34.,4.,rough))*.015;
   vec3 reflected=vec3(.106,.101,.092)*(0.31+1.32*(1.-facing)+2.0*fresnel);
   vec3 frost=max(vec3(0.),base*.8*detail+reflected*detail+vec3(gloss+glossFill));
   vec3 currentRay=normalize(cameraPosition-vWorld);
   vec3 orbitDirection=cameraPosition-vec3(grFrontalCamera.xy,0.);
   float yaw=atan(orbitDirection.x,max(.01,orbitDirection.z));
   float angle=abs(yaw);
   vec3 foundation=mix(vFrostNear,vFrostMid,smoothstep(0.,.63,angle));
   // Schlick-normalized intensity: both 70-degree colors are reference priors, not an assumed linear grey ramp.
   float reflectance=pow(1.-cos(min(angle,1.5708)),5.);
   float frostFit=clamp((reflectance-.00026)/(.12328-.00026),0.,1.);
   vec3 tunedFrost=mix(foundation,yaw>=0.?vFrostPos:vFrostNeg,frostFit);
   float textureLobe=max(.5,1.+1.5*(rough-.45)+1.2*dot(slope,vec2(.44,.28)));
   frost=tunedFrost*textureLobe+(base-vec3(.045))*.085+vec3(gloss+glossFill)*.13;
   frost=max(frost,vec3(0.));
   int a=0;
   for(int i=0;i<10;i++)if(yaw>=grAngularYaws[i+1])a=min(i+1,9);
   int b=a+1;
   float f=clamp((yaw-grAngularYaws[a])/(grAngularYaws[b]-grAngularYaws[a]),0.,1.);
   vec2 slopeNow=raySlope(currentRay);
   vec2 ua=vPane-(slopeNow-raySlope(grAngularCams[a]-vWorld))*grEmitterDepth*grDepthGain/vSpan;
   vec2 ub=vPane-(slopeNow-raySlope(grAngularCams[b]-vWorld))*grEmitterDepth*grDepthGain/vSpan;
   vec2 uaAtlas=vLampRect.xy+clamp(ua,vec2(.006),vec2(.994))*vLampRect.zw+vec2(0.,grAngularOffsets[a]);
   vec2 ubAtlas=vLampRect.xy+clamp(ub,vec2(.006),vec2(.994))*vLampRect.zw+vec2(0.,grAngularOffsets[b]);
   vec4 c0=texture2D(grLamp,uaAtlas);
   vec4 c1=texture2D(grLamp,ubAtlas);
   vec2 ap0=smoothstep(vec2(-.03),vec2(.024),ua)*(1.-smoothstep(vec2(.976),vec2(1.03),ua));
   vec2 ap1=smoothstep(vec2(-.03),vec2(.024),ub)*(1.-smoothstep(vec2(.976),vec2(1.03),ub));
   float w0=(1.-f)*c0.a*ap0.x*ap0.y;
   float w1=f*c1.a*ap1.x*ap1.y;
   // Where the original frame blocked a sample, renormalize the available ray
   // instead of treating the original frame as colored lamp data. When both
   // projected light sources are clipped, show the actual authored frost layer.
   float sum=w0+w1;
   vec3 incident=(c0.rgb*w0+c1.rgb*w1)/max(sum,0.00001);
   float coverage=smoothstep(.04,.40,sum);
   float cameraEdge=1.-smoothstep(1.20,1.52,angle);
   // At grazing retain some unlit authored microtexture in the reflected layer.
   float directReach=abs(tan(min(angle,1.45)))*grEmitterDepth/vSpan.x;
   float grazing=smoothstep(.90,1.34,directReach);
   vec3 rgb=mix(frost,incident,(1.-grazing)*clamp(grLightGain*cameraEdge*coverage*step(0.,eye.z),0.,1.));
   // Debug mask only for automated inventory, no witness in user captures.
   if(grMask>.5)rgb=vec3(1.,0.,1.);
   gl_FragColor=vec4(rgb,1.);
   #include <colorspace_fragment>
 }`;
async function verifiedTexture(T,file,spec,assetBase,signal) {
 const u=new URL(file,assetBase);if(u.origin!==location.origin)throw Error('Optical atlas origin differs');
 const r=await fetch(u,{cache:'no-store',signal,redirect:'error'});
 if(!r.ok)throw Error('Optical atlas unavailable');
 const d=await r.arrayBuffer();
 const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),b=>b.toString(16).padStart(2,'0')).join('');
 if(d.byteLength!==spec.bytes||h!==spec.sha256)throw Error('Optical atlas bytes differ');
 const image=await createImageBitmap(new Blob([d],{type:file.endsWith('.webp')?'image/webp':'image/png'}),{premultiplyAlpha:'none',imageOrientation:'none',colorSpaceConversion:'none'});
 if(image.width!==spec.dim[0]||image.height!==spec.dim[1]){image.close();throw Error('Optical atlas dimension differs');}
 const texture=new T.Texture(image);texture.flipY=false;
 texture.colorSpace=file==='authored-normals-rough.png'?T.NoColorSpace:T.SRGBColorSpace;
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.generateMipmaps=true;texture.anisotropy=4;
 texture.needsUpdate=true;return texture;
}
export async function installOriginalPaneLook({T,anchor,items,auth,stillCurrent,assetBase,signal,beforeCommit,metaSHA}) {
 if (auth!==expectedScene||items.length!==16||!stillCurrent())throw Error('Expected exact V16 Garage Right grant');
 const u=new URL('gr-panes.json',assetBase);if(u.origin!==location.origin)throw Error('Optical manifest origin differs');
 const r=await fetch(u,{cache:'no-store',signal,redirect:'error'});
 if(!r.ok)throw Error('No authored map identity');
 const bytes=await r.arrayBuffer();
 const receipt=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(receipt!==metaSHA)throw Error('Optical manifest bytes differ');
 const meta=JSON.parse(new TextDecoder().decode(bytes));
 if(meta.release!=='b430d18d509329cd62adf37cd8342846acc75cb8'||meta.sourceGLBSHA!=='6830533be6be7f97b6b0865d102cb98bd6c0272c2b651d4f2d6a90ba3ca6edc8'||meta.rows?.length!==16||meta.directionalRadiance?.length!==11)throw Error('GLB or scene identity differs');
 const assert=()=>{
  if(!stillCurrent())throw Error('Viewer switched before optics install');
  anchor.updateMatrixWorld(true);
  for(let i=0;i<16;i++) {
    const {id,o,host,g,mat}=items[i],m=meta.rows[i],p=g.attributes.position;
    if (id!==m.id||host.name!==m.host||host.parent.name!==m.parent||!o.visible||o.material!==mat||
        mat.transmission!==1||mat.ior!==1.5||mat.name!==m.stockMaterial||p.count!==4||g.index?.count!==6||
        m.index.some((x,j)=>x!==g.index.array[j]))throw Error('Optical receiver rejected: '+id);
    for(let j=0;j<4;j++){
     const local=new T.Vector3().fromBufferAttribute(p,j), world=local.clone().applyMatrix4(o.matrixWorld);
     if(local.distanceTo(new T.Vector3(...m.local[j]))>1e-8||world.distanceTo(new T.Vector3(...m.expectedWorld[j]))>1e-6)
      throw Error('Optical receiver pose differs: '+id);
    }
  }
 };
 assert();
 let texture=[],mat=null,geom=null,mesh=null,installed=false;
 const dispose=()=>{
   if(installed){for(const {o} of items)o.visible=true; installed=false;}
   mesh?.removeFromParent();geom?.dispose();mat?.dispose();
   for(const t of texture){t.dispose();t.image?.close?.();}
   mesh=geom=mat=null;texture=[];
 };
 try {
   for(const f of files)texture.push(await verifiedTexture(T,f,meta.textureFiles[f],assetBase,signal));
   assert();
   const pos=[],uv=[],rect=[],lrect=[],span=[],index=[],fr0=[],fr1=[],fr2=[],fr3=[];
   const inv=new T.Matrix4().copy(anchor.matrixWorld).invert();
   for(let k=0;k<16;k++){
     const {g,o}=items[k],m=meta.rows[k],p=g.attributes.position;
     for(let j=0;j<4;j++){
       const L=new T.Vector3().fromBufferAttribute(p,j),W=L.clone().applyMatrix4(o.matrixWorld);
       const q=W.clone().applyMatrix4(inv);const xy=[L.x<0?0:1,L.y>0?0:1];
       pos.push(...q.toArray()); uv.push(...xy);rect.push(...m.rect);lrect.push(...m.lampRect);span.push(...m.span);[fr0,fr1,fr2,fr3].forEach((a,i)=>a.push(...m.frostTints[i]));
     }
     index.push(...m.index.map(x=>x+4*k));
   }
   geom=new T.BufferGeometry(); geom.name='Exact data-only V16 surface, 16 panes';
   geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geom.setAttribute('paneUV',new T.Float32BufferAttribute(uv,2));
   geom.setAttribute('paneRect',new T.Float32BufferAttribute(rect,4));
   geom.setAttribute('lampRect',new T.Float32BufferAttribute(lrect,4));
   geom.setAttribute('paneSpan',new T.Float32BufferAttribute(span,2));
   ['frostNear','frostMid','frostPos','frostNeg'].forEach((k,i)=>geom.setAttribute(k,new T.Float32BufferAttribute([fr0,fr1,fr2,fr3][i],3)));
   geom.setIndex(index);geom.computeBoundingSphere();
   mat=makeOriginalPaneMaterial(T,texture,meta);
   mesh=new T.Mesh(geom,mat);mesh.name='C16 projection one opaque draw';mesh.castShadow=false;mesh.receiveShadow=false;
   mesh.userData.grApprovedFixture=false; // Review only, not production.
   signal?.throwIfAborted();const phaseGain=beforeCommit?.();if(Number.isFinite(phaseGain))mat.uniforms.grLightGain.value=phaseGain;
   anchor.add(mesh);
   for(const {o} of items)o.visible=false;
   installed=true;
   return {mesh,mat,meta,dispose,setSignedGain(gain){mat.uniforms.grLightGain.value=gain;}};
 }catch(error){dispose();throw error;}
}





function makeOriginalPaneMaterial(T,texture,meta,shift=new T.Vector3()){
 return new T.ShaderMaterial({name:'Optics study | C16 authored 16-pane glass',uniforms:{
        grBase:{value:texture[0]},grMicro:{value:texture[1]},grLamp:{value:texture[2]},
        grFrontalCamera:{value:new T.Vector3(...meta.baselineCamera).add(shift)},grAngularCams:{value:meta.directionalRadiance.map(x=>new T.Vector3(...x.cam).add(shift))},grAngularYaws:{value:new Float32Array(meta.directionalRadiance.map(x=>x.yaw))},grAngularOffsets:{value:new Float32Array(meta.directionalRadiance.map(x=>x.offsetV))},grEmitterDepth:{value:meta.physicalEmitterDepth},grLightGain:{value:1.},grDepthGain:{value:.70},grMask:{value:0.}
       },vertexShader:VERTEX,fragmentShader:FRAGMENT,toneMapped:false,
       depthTest:true,depthWrite:true,transparent:false,side:T.DoubleSide,blending:T.NoBlending});
}

// Reuse the validated live Garage Right draw byte-for-byte, as requested for Garage Left.
// The only optical change is rigid translation of the whole mesh and its camera reference points.
const glBindPin='7e7b148df6af15cb8bf735012aabac1cc1deb3353356062714f106cf366f59a6';
const glHash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
const glSame=(a,b,t=1e-9)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=t);
const glNeed=(b,m)=>{if(!b)throw Error('Garage Left exact Garage Right glass held: '+m);};
export async function installExactGRPanesOnGL({T,assembly,manifest,variant,wallId,sceneSHA,bankPin,assetBase,metaSHA,dataUrl,signal,stillCurrent,cameraOff}){
 glNeed(T?.REVISION==='158'&&cameraOff===true&&variant==='compact'&&wallId==='garage-left'&&sceneSHA===expectedScene&&stillCurrent()&&
  assetBase.origin===location.origin&&dataUrl.origin===location.origin,'scene or camera scope');
 const get=async(url,pin)=>{
  const r=await fetch(url,{cache:'no-store',signal,redirect:'error'});
  glNeed(r.ok,'archive read');
  const bytes=await r.arrayBuffer();glNeed(await glHash(bytes)===pin,'archive bytes');
  return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
 };
 const [bind,meta]=await Promise.all([get(dataUrl,glBindPin),get(new URL('gr-panes.json',assetBase),metaSHA)]);
 glNeed(bind.scene===expectedScene&&meta.rows?.length===16&&meta.directionalRadiance?.length===11&&
    bankPin.keeper?.sha256===bind.glKeeper&&bankPin.fallback?.sha256===bind.glFallback,'archive or receiver bank');
 glNeed(await glHash(new TextEncoder().encode(VERTEX))===bind.opticalShader.vertex&&await glHash(new TextEncoder().encode(FRAGMENT))===bind.opticalShader.fragment,'shader differs from live Garage Right');
 const anchor=assembly.anchor,root=assembly.nodes.get('n3960'),host=assembly.nodes.get('n690'),frame=assembly.nodes.get('n689');
 const row=manifest.walls['garage-left'].objects.find(x=>x.id==='n690');
 const draws=host?.children.filter(o=>o.isMesh&&!o.isInstancedMesh);
 glNeed(root&&host?.parent===root&&frame&&draws.length===1&&row?.mesh==='m327'&&row?.parent==='n3960'&&
     host.name==='Garage window source faces.001','Garage Left pane identity');
 const o=draws[0],g=o.geometry,stock=o.material;
 const initialVisible=o.visible,shift=new T.Vector3(...bind.rootDelta);
 glNeed(initialVisible&&stock.name==='Garage window source response.001'&&stock.transmission===1&&stock.ior===1.5&&
    stock.opacity===1&&g.attributes.position.count===64&&g.index.count===96&&['a2','a3','a4'].every(x=>assembly.motion.clipIds.includes(x)),'Garage Left source pane/cues');
 for(const [name,s] of Object.entries(bind.glProtectedAttributes)){
  const a=name==='index'?new Uint32Array(g.index.array):new Float32Array(g.getAttribute(name)?.array);
  glNeed(await glHash(a)===s,'Garage Left '+name+' pin');
 }
 function transformProof(){
  glNeed(stillCurrent()&&o.visible===initialVisible&&o.material===stock&&o.geometry===g&&!signal.aborted,'stale or edited receive');
  anchor.updateWorldMatrix(true,true);
  glNeed(glSame(anchor.matrixWorld.elements,bind.glAnchor)&&glSame(root.matrixWorld.elements,bind.glRoot)&&
    glSame(anchor.matrixWorld.clone().invert().multiply(o.matrixWorld).elements,bind.glPaneMatrix),'floor or window placement changed');
  const gp=bind.attributes.position.values;
  glNeed(bind.glMap.length===64&&new Set(bind.glMap).size===64&&gp.length===192,'invalid fit map');
  for(let i=0;i<64;i++){
   const inDoor=new T.Vector3().fromBufferAttribute(g.attributes.position,bind.glMap[i]).applyMatrix4(o.matrixWorld);
   const donor=new T.Vector3().fromArray(gp,i*3).add(shift);
   glNeed(inDoor.distanceTo(donor)<9e-6,'donor exceeds original frame envelope');
  }
 }
 transformProof();
 const tex=[];
 let mesh=null,geom=null,mat=null,installed=false;
 function dispose(){
  if(installed){o.visible=initialVisible;installed=false;}
  mesh?.removeFromParent();geom?.dispose();mat?.dispose();
  for(const t of tex){t.dispose();t.image?.close?.();}
  tex.length=0;mesh=null;geom=null;mat=null;
 }
 try{
  for(const f of files)tex.push(await verifiedTexture(T,f,meta.textureFiles[f],assetBase,signal));
  transformProof();
  geom=new T.BufferGeometry();geom.name='Exact data-only V16 surface, 16 panes';
  for(const [k,{size,values}] of Object.entries(bind.attributes))geom.setAttribute(k,new T.Float32BufferAttribute(values,size));
  geom.setIndex(bind.indices);geom.computeBoundingSphere();
  mat=makeOriginalPaneMaterial(T,tex,meta,shift);
  mesh=new T.Mesh(geom,mat);mesh.name='C16 projection one opaque draw';mesh.position.copy(shift);
  mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.grApprovedFixture=false;
  signal.throwIfAborted();
  anchor.add(mesh);o.visible=false;installed=true;
  return Object.freeze({mesh,mat,dispose,source:'exact-gr-c16-live-draw',dataPin:glBindPin,maxFit:bind.maxFit,setSignedGain(gain){mat.uniforms.grLightGain.value=gain;}});
 }catch(e){dispose();throw e;}
}

import {signedWindowIntensity} from '../r5/glass/assets/gr-exact-window-mask-one-draw.mjs';

export {signedWindowIntensity};
const r5Accepted=new Set([
 '64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35', // Embedded A2 / Pages preview
 '5d9e471ea28faf94ca85ff26448f8a58d2a83a452e3cfb5eb34ba29781e1dc58', // Consolidated Compact
]);
const need=(ok,msg)=>{if(!ok)throw Error('Signed window optics held: '+msg);};
const r5MetaPin='29273d0feb4414ecc1b06e00cfb93134ef5ed2950ce82ca208ad96f8f3de260a';
const grR5Receivers='ef014ff21f5e4df2717501d07891dd8069161e0c3a497dcf4e7d48b3d363c450';
const readR5Pin=async(base,file,pin,signal)=>{
 const u=new URL(file,base);need(u.origin===location.origin,'optics origin');
 const r=await fetch(u,{cache:'default',signal,redirect:'error'});need(r.ok,'optics asset missing: '+file);
 const b=await r.arrayBuffer();need(await glHash(b)===pin,'optics asset changed: '+file);
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
};

// Use only after checking the served GLB digest. Supported public coordinate frame is an unrotated camera-off R5 3D preview.
export async function mountR5SignedOptics({T,root,wall,modelSHA,signal,stillCurrent,cameraOff}){
 if(!['garage-right','garage-left'].includes(wall))return null;
 need(T.REVISION==='158'&&cameraOff===true&&r5Accepted.has(modelSHA),'camera, engine or R5 model identity');
 const live=()=>{signal?.throwIfAborted();need(stillCurrent()&&root.userData.wall===wall,'wall changed');};
 live();
 const base=new URL('../r5/glass/assets/',import.meta.url);
 const [meta,bind,grHashes]=await Promise.all([
  readR5Pin(base,'gr-panes.json',r5MetaPin,signal),
  readR5Pin(base,'gl-use-exact-gr-batch.f43.json',glBindPin,signal),
  wall==='garage-right'?readR5Pin(base,'gr-r5-receiver-digest.json',grR5Receivers,signal):null,
 ]);
 need(await glHash(new TextEncoder().encode(VERTEX))===bind.opticalShader.vertex&&await glHash(new TextEncoder().encode(FRAGMENT))===bind.opticalShader.fragment,'signed shader text changed');
 const right=wall==='garage-right', ids=right?meta.rows.map(r=>r.id):['n690'];
 const shift=new T.Vector3(...(right?[0,0,0]:bind.rootDelta));
 const owners=new Map();
 root.traverse(o=>{if(o.isMesh&&ids.includes(o.userData.sourceId)){
   need(!owners.has(o.userData.sourceId),'ambiguous pane');
   need(!o.isInstancedMesh&&o.visible&&o.material?.transmission===1&&o.material.ior===1.5,'stock pane identity');
   owners.set(o.userData.sourceId,{o,g:o.geometry,mat:o.material});
 }});
 need(owners.size===ids.length,'pane missing');
 for(const id of ids){
  const {g}=owners.get(id);
  const hashes=right?grHashes[id]:bind.glProtectedAttributes;
  const names={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};
  for(const [key,pin] of Object.entries(hashes)){
   const a=key==='index'?new Uint32Array(g.index.array):new Float32Array(g.getAttribute(names[key]??key)?.array);
   need(await glHash(a)===pin,'pane stream changed: '+id+' '+key);
  }
 }
 const donor=bind.attributes.position.values;
 const assertWorld=()=>{
  live();root.updateWorldMatrix(true,true);
  for(let k=0;k<64;k++){
   const {g,o,mat}=owners.get(right?ids[k>>2]:ids[0]);
   need(o.geometry===g&&o.material===mat&&o.visible,'pane edited');
   const p=new T.Vector3().fromBufferAttribute(g.attributes.position,right?k%4:bind.glMap[k]).applyMatrix4(o.matrixWorld);
   const d=new T.Vector3().fromArray(donor,3*k).add(shift);
   need(p.distanceTo(d)<(right?1e-6:9e-6),'pane no longer fits signed optics');
  }
 };
 assertWorld();
 const tex=[];let geom,mat,mesh,installed=false,dead=false;
 const dispose=()=>{
  if(dead)return;dead=true;
  if(installed){for(const {o} of owners.values())o.visible=true;installed=false;}
  mesh?.removeFromParent();geom?.dispose();mat?.dispose();
  for(const t of tex){t.dispose();t.image?.close?.();}
 };
 try{
  // Sequential loading preserves exact rollback even if a later map fails.
  for(const file of files)tex.push(await verifiedTexture(T,file,meta.textureFiles[file],base,signal));
  assertWorld();
  geom=new T.BufferGeometry();
  for(const [k,{size,values}] of Object.entries(bind.attributes))geom.setAttribute(k,new T.Float32BufferAttribute(values,size));
  geom.setIndex(bind.indices);geom.computeBoundingSphere();
  mat=makeOriginalPaneMaterial(T,tex,meta,shift);
  mesh=new T.Mesh(geom,mat);mesh.name='R5 signed C16 optics | 16 panes, one opaque draw';
  mesh.matrixAutoUpdate=false;
  mesh.matrix.copy(root.matrixWorld).invert().multiply(new T.Matrix4().makeTranslation(...shift.toArray()));
  mesh.castShadow=false;mesh.receiveShadow=false;
  root.add(mesh);for(const {o} of owners.values())o.visible=false;installed=true;
  return Object.freeze({mesh,dispose,paneCount:16,step(seconds){if(!dead){mat.uniforms.grLightGain.value=signedWindowIntensity(seconds)/3;}},reset(){if(!dead){mat.uniforms.grLightGain.value=1;}}});
 }catch(e){dispose();throw e;}
}
