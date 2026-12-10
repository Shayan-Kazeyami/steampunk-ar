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
function makeOriginalPaneMaterial(T,texture,meta,shift=new T.Vector3()){
 return new T.ShaderMaterial({name:'Optics study | C16 authored 16-pane glass',uniforms:{
        grBase:{value:texture[0]},grMicro:{value:texture[1]},grLamp:{value:texture[2]},
        grFrontalCamera:{value:new T.Vector3(...meta.baselineCamera).add(shift)},grAngularCams:{value:meta.directionalRadiance.map(x=>new T.Vector3(...x.cam).add(shift))},grAngularYaws:{value:new Float32Array(meta.directionalRadiance.map(x=>x.yaw))},grAngularOffsets:{value:new Float32Array(meta.directionalRadiance.map(x=>x.offsetV))},grEmitterDepth:{value:meta.physicalEmitterDepth},grLightGain:{value:1.},grDepthGain:{value:.70},grMask:{value:0.}
       },vertexShader:VERTEX,fragmentShader:FRAGMENT,toneMapped:false,
       depthTest:true,depthWrite:true,transparent:false,side:T.DoubleSide,blending:T.NoBlending});
}

export function signedWindowIntensity(seconds){
 if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid Garage Right optical clock');
 const phase=(seconds+6.5)%9.7;
 const dip=.44*Math.exp(-((phase-.29)**2)/.012)+.2*Math.exp(-((phase-.67)**2)/.021);
 return 3*(1-dip);
}
const bindPin='7e7b148df6af15cb8bf735012aabac1cc1deb3353356062714f106cf366f59a6';
const metaPin='29273d0feb4414ecc1b06e00cfb93134ef5ed2950ce82ca208ad96f8f3de260a';
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const need=(condition,detail)=>{if(!condition)throw Error('Merged garage optics held: '+detail);};
async function data(base,file,pin,signal){
 const u=new URL(file,base);need(u.origin===location.origin,'asset origin');
 const r=await fetch(u,{cache:'default',signal,redirect:'error'});need(r.ok,'missing '+file);
 const b=await r.arrayBuffer();need(await hash(b)===pin,'changed '+file);
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
}
async function mountExactSignedGarageOptics({T,root,wall,verifiedModelSHA,signal,isCurrent,cameraOff,assetBase,manifest,render=()=>{}},tracked){
 // The caller must import the frozen manifest from trusted review code and verify the actual GLB bytes.
 need(T.REVISION==='158'&&(tracked?cameraOff===false:cameraOff===true)&&['garage-right','garage-left'].includes(wall),'wrong renderer or camera');
 need(manifest?.sourceSha256===verifiedModelSHA,'unapproved model');
 const nodeSpec=manifest.walls?.[wall];
 need(nodeSpec?.sourceId&&nodeSpec.signedToMerged.length===64&&new Set(nodeSpec.signedToMerged).size===64,'missing stock layout');
 const live=()=>{signal?.throwIfAborted();need(isCurrent()&&root.userData.wall===wall,'stale wall');};
 live();
 const [meta,bind]=await Promise.all([data(assetBase,'gr-panes.json',metaPin,signal),data(assetBase,'gl-use-exact-gr-batch.f43.json',bindPin,signal)]);
 need(await hash(new TextEncoder().encode(VERTEX))===bind.opticalShader.vertex&&await hash(new TextEncoder().encode(FRAGMENT))===bind.opticalShader.fragment,'signed source shader changed');
 const rec=[];
 root.traverse(o=>{if(o.isMesh&&o.userData.sourceId===nodeSpec.sourceId)rec.push(o);});
 need(rec.length===1,'merged mesh missing or duplicated');
 const [fallback]=rec,g=fallback.geometry,stock=fallback.material;
 need(!fallback.isInstancedMesh&&fallback.visible&&stock?.transmission===1&&stock.ior===1.5&&stock.name===nodeSpec.stockMaterial,'stock material identity');
 const pos=g.attributes.position;
 need(pos.count===64&&g.index?.count===96,'merged geometry size');
 const streams={position:new Float32Array(pos.array),normal:new Float32Array(g.attributes.normal.array),uv:new Float32Array(g.attributes.uv.array),index:new Uint32Array(g.index.array)};
 for(const [name,bytes] of Object.entries(streams)){
   need(await hash(bytes)===nodeSpec.attributes[name],'stock geometry digest '+name);
 }
 const shift=new T.Vector3(...(wall==='garage-right'?[0,0,0]:bind.rootDelta));
 const donor=bind.attributes.position.values,matW=new T.Matrix4();
 const checkPlacement=()=>{
   live();root.updateWorldMatrix(true,true);
   need(fallback.visible&&fallback.geometry===g&&fallback.material===stock,'stock mesh edited');
   if(nodeSpec.expectedWorldMatrix)need(fallback.matrixWorld.elements.every((x,i)=>Math.abs(x-nodeSpec.expectedWorldMatrix[i])<1e-7),'stock placement matrix changed');
   matW.copy(fallback.matrixWorld);
   for(let i=0;i<64;i++){
     const iNew=nodeSpec.signedToMerged[i];need(Number.isInteger(iNew)&&iNew>=0&&iNew<64,'bogus index mapping');
     const v=new T.Vector3().fromBufferAttribute(pos,iNew).applyMatrix4(matW);
     const signed=new T.Vector3().fromArray(donor,3*i).add(shift);
     const stockLimit=wall==='garage-right'?1e-6:9e-6;
     // Owner Blender R10 can reorder and Draco-quantize vertices. Only admit a
     // byte-pinned manifest carrying exact signed topology and measured error.
     const measured=Number(nodeSpec.maxWorldError);
     const isPinnedR10=nodeSpec.receiverEncoding==='R10_OWNER_V4_DRACO'
       &&nodeSpec.signedDirectedTopology==='exact'&&Number.isFinite(measured)
       &&measured>=0&&measured<9e-6&&manifest.sourceSha256===verifiedModelSHA;
     const limit=isPinnedR10?Math.min(9e-6,measured+2e-7):stockLimit;
     need(v.distanceTo(signed)<limit,'stock pane drift');
   }
 };
 checkPlacement();
 let geom,mat,mesh,installed=false,dead=false;
 const tex=[];
 const signedFrameFromPane=new T.Matrix4(), opticalFromActual=new T.Matrix4();
 const opticalCameraPosition=new T.Vector3(), worldCameraPosition=new T.Vector3();
 const dispose=()=>{
   if(dead)return;dead=true;
   if(installed){fallback.visible=true;installed=false;}
   mesh?.removeFromParent();geom?.dispose();mat?.dispose();
   for(const t of tex){t.dispose();t.image?.close?.();}
 };
 try{
   for(const file of files)tex.push(await verifiedTexture(T,file,meta.textureFiles[file],assetBase,signal));
   checkPlacement();
   geom=new T.BufferGeometry();
   for(const [k,{size,values}] of Object.entries(bind.attributes))geom.setAttribute(k,new T.Float32BufferAttribute(values,size));
   geom.setIndex(bind.indices);geom.computeBoundingSphere();
   mat=makeOriginalPaneMaterial(T,tex,meta,shift);
   if(tracked){
     // Verify archive sources above, before deriving tracked-coordinate GLSL.
     // Rasterization remains in actual XR world; only optics samples use archived space.
     const signature='vWorld=(modelMatrix*vec4(position,1.)).xyz;\n  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);';
     need(VERTEX.split(signature).length===2&&FRAGMENT.split('cameraPosition').length===4,'unrecognized archive shader tokens');
     mat.vertexShader='uniform mat4 grOpticalFromActual;\n'+VERTEX.replace(signature,
       'vec4 actualPaneWorld=modelMatrix*vec4(position,1.);\n  vWorld=(grOpticalFromActual*actualPaneWorld).xyz;\n  gl_Position=projectionMatrix*viewMatrix*actualPaneWorld;');
     mat.fragmentShader='uniform vec3 grOpticalCamera;\n'+FRAGMENT.replace(/\bcameraPosition\b/g,'grOpticalCamera');
     mat.uniforms.grOpticalFromActual={value:opticalFromActual};
     mat.uniforms.grOpticalCamera={value:opticalCameraPosition};
   }
   mesh=new T.Mesh(geom,mat);mesh.name='R8 merged receiver | signed C16 optics, one opaque draw';
   mesh.matrixAutoUpdate=false;
   mesh.matrix.copy(root.matrixWorld).invert().multiply(new T.Matrix4().makeTranslation(...shift.toArray()));
   mesh.castShadow=false;mesh.receiveShadow=false;
   root.add(mesh);mesh.updateWorldMatrix(true,false);signedFrameFromPane.copy(mesh.matrixWorld);
   let syncFrame=null;
   if(!tracked){fallback.visible=false;installed=true;render();}
   else {
     // Until a validated rig/camera frame is supplied, the native material stays visible.
     mesh.visible=false;
     syncFrame=({rig,camera}={})=>{
       if(dead)return false;
       const setVisible=value=>{
         mesh.visible=value;fallback.visible=!value;installed=value;
         return value;
       };
       if(!isCurrent()||signal?.aborted||!rig?.isObject3D||!camera?.isPerspectiveCamera||
          fallback.geometry!==g||fallback.material!==stock)return setVisible(false);
       let ancestor=mesh.parent;
       while(ancestor&&ancestor!==rig)ancestor=ancestor.parent;
       if(!ancestor||!rig.parent)return setVisible(false);
       mesh.updateWorldMatrix(true,false);
       camera.updateWorldMatrix(true,false);
       // A = authored optical matrix at mount, H = current pane world matrix after XR rig.
       // world→optics is A·H⁻¹. The same transform acts on each pane point and the camera.
       const H=mesh.matrixWorld,M=H.elements;
       if(!M.every(Number.isFinite)||!camera.matrixWorld.elements.every(Number.isFinite))return setVisible(false);
       const x=new T.Vector3(M[0],M[1],M[2]),y=new T.Vector3(M[4],M[5],M[6]),z=new T.Vector3(M[8],M[9],M[10]);
       const lens=[x.length(),y.length(),z.length()], scale=lens[0], det=H.determinant();
       if(!Number.isFinite(det)||det<=0||scale<1e-7||scale>1e7||
          Math.abs(M[3])+Math.abs(M[7])+Math.abs(M[11])+Math.abs(M[15]-1)>1e-8||
          lens.some(a=>Math.abs(a/scale-1)>1e-5)||
          Math.max(Math.abs(x.dot(y)),Math.abs(y.dot(z)),Math.abs(x.dot(z)))/(scale*scale)>1e-5)return setVisible(false);
       opticalFromActual.copy(signedFrameFromPane).multiply(new T.Matrix4().copy(H).invert());
       worldCameraPosition.setFromMatrixPosition(camera.matrixWorld);
       opticalCameraPosition.copy(worldCameraPosition).applyMatrix4(opticalFromActual);
       return setVisible(opticalFromActual.elements.every(Number.isFinite)&&
         opticalCameraPosition.toArray().every(Number.isFinite));
     };
   }
   return Object.freeze({mesh,dispose,syncFrame,paneCount:16,step(s){if(!dead&&Number.isFinite(s)&&s>=0)mat.uniforms.grLightGain.value=signedWindowIntensity(s)/3;},reset(){if(!dead)mat.uniforms.grLightGain.value=1;}});
 }catch(e){dispose();throw e;}
}


export function mountSignedMergedGarageOptics(options){return mountExactSignedGarageOptics(options,false);}
export function mountR10TrackedGarageOptics(options){
 const pin='0547e57951f6f8b0cc4f88b50133c28e32431ed336b6ac0034a5d3ea9f4a7b5d';
 need(options?.scope==='r10-registered-xr-only'&&options?.verifiedModelSHA===pin&&options?.manifest?.sourceSha256===pin,'unadmitted tracked scope or model');
 return mountExactSignedGarageOptics({...options,cameraOff:false},true);
}
