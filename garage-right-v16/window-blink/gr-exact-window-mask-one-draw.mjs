// Detached 3D optical comparison only. Original glass and bulbs remain untouched.
const contract=Object.freeze({
  scene:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
  fallback:'81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a',
  registry:'f358b354fb9d4cd235392d89b6a64abe02dba5d01508721d59e5ebf5911e3e4e',
  image:'4bb074e4c3e2f2c996168f97633841ac4952525f200b5bf1fdb6aeb043e58817'
});
const guard=(condition,message)=>{if(!condition)throw Error(message)};
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');
async function read(name,pin,signal){
 const url=new URL(name,import.meta.url);
 guard(url.origin===location.origin,'GR mask origin mismatch');
 const r=await fetch(url,{signal,cache:'no-store',credentials:'omit',redirect:'error'});
 guard(r.ok&&r.url===url.href,'GR mask missing');const b=await r.arrayBuffer();
 guard(await sha(b)===pin,'GR mask hash mismatch');signal?.throwIfAborted();return b;
}
export function signedWindowIntensity(seconds){
 if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid Garage Right optical clock');
 const phase=(seconds+6.5)%9.7;
 const dip=.44*Math.exp(-((phase-.29)**2)/.012)+.2*Math.exp(-((phase-.67)**2)/.021);
 return 3*(1-dip);
}
export async function mountGarageRightOriginalWindowMask({T,assembly,wallId,sceneSHA,fallbackSHA,signal}){
 guard(T.REVISION==='158'&&wallId==='garage-right'&&sceneSHA===contract.scene&&fallbackSHA===contract.fallback,'GR lamp comparison identity mismatch');
 guard(assembly.anchor.name==='garage-right | tracking anchor','Wrong GR assembly');
 let map, material, mergedGeo, mergedLayer, disposed=false;
 try{
   const [cfg,image]=await Promise.all([
    read('./GR all sixteen authored UV1 lamp charts - 68e2706.json',contract.registry,signal),
    read('./c187-exact-uv1-window-response.webp',contract.image,signal)
   ]);
   const table=JSON.parse(new TextDecoder().decode(cfg));
   guard(table.maskSHA256===contract.image&&table.sceneSHA256===sceneSHA&&table.fallbackSHA256===fallbackSHA&&image.byteLength===109282,'GR lamp chart identity changed');
   guard(table.lights.length===16&&new Set(table.lights.map(x=>x.id)).size===16,'GR lamp chart cardinality');
   const host=assembly.nodes.get('n245');guard(host,'GR aperture assembly unavailable');
   assembly.anchor.updateWorldMatrix(true,true);const inv=host.matrixWorld.clone().invert();
   for(let i=252;i<268;i++){
    const holder=assembly.nodes.get('n'+i);let rendered=0; holder?.traverse(o=>{if(o.isMesh)rendered++});
    guard(holder&&!rendered,'Refusing to include a crossed-out fixture');
   }
   const matched=table.lights.map((r,i)=>{
    guard(r.id==='n'+(229+i)&&r.sameOrientedTriangles,'Wrong GR pane at '+r.id);
    const seat=assembly.nodes.get(r.id);guard(seat&&seat.parent===host,'Wrong pane parent '+r.id);
    const meshes=[];seat.traverse(o=>{if(o.isMesh)meshes.push(o)});
    guard(meshes.length===1,'Wrong pane count '+r.id);
    const m=meshes[0],g=m.geometry,s=m.material,p=g.attributes.position;
    guard(m.visible&&!m.isInstancedMesh&&s.isMeshPhysicalMaterial&&s.transmission===1&&p.count===4&&p.itemSize===3&&g.index?.count===6&&
      r.currentPositions.length===12&&r.currentIndices.length===6&&r.currentLocalToFacadeHost.length===16&&
      r.currentPositions.every((x,i)=>x===p.array[i])&&r.currentIndices.every((x,i)=>x===g.index.array[i])&&
      inv.clone().multiply(m.matrixWorld).toArray().every((x,i)=>Math.abs(x-r.currentLocalToFacadeHost[i])<1e-8),'GR pane geometry changed at '+r.id);
    const uv=r.signedCurrentLocalXYToArchiveUV1;
    guard(uv.length===3&&uv.every(x=>x.length===2&&x.every(Number.isFinite)),'Invalid signed UV affine');
    return {m,u:new T.Vector3(uv[0][0],uv[1][0],uv[2][0]),v:new T.Vector3(uv[0][1],uv[1][1],uv[2][1])};
   });
   // GLTF UV coordinates and archived sample filter preserved. TextureLoader path decodes sRGB to linear in the GPU.
   const blob=URL.createObjectURL(new Blob([image],{type:'image/webp'}));
   try{map=await new T.TextureLoader().loadAsync(blob);}finally{URL.revokeObjectURL(blob);}
   signal?.throwIfAborted();
   guard(map.image.width===1024&&map.image.height===256,'Signed GR window atlas dimensions changed');
   map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.magFilter=T.LinearFilter;
   map.minFilter=T.LinearMipmapLinearFilter;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
   const matrices=matched.map(()=>new T.Matrix4());
   const uniforms={signedMap:{value:map},grabU:{value:matched.map(x=>x.u)},grabV:{value:matched.map(x=>x.v)},
     paneModelView:{value:matrices},signedIntensity:{value:3}};
   material=new T.ShaderMaterial({
    uniforms,name:'Pass 10 original window map - additive demonstration',transparent:true,
    side:T.DoubleSide,forceSinglePass:true,depthTest:true,depthWrite:false,colorWrite:true, polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    blending:T.CustomBlending,blendEquation:T.AddEquation,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:'attribute float paneSlot;uniform vec3 grabU[16],grabV[16];uniform mat4 paneModelView[16];varying vec2 signedUV;void main(){int p=int(paneSlot);vec3 loc=vec3(position.xy,1.0);signedUV=vec2(dot(loc,grabU[p]),dot(loc,grabV[p]));gl_Position=projectionMatrix*paneModelView[p]*vec4(position,1.0);}',
    fragmentShader:'uniform sampler2D signedMap;uniform float signedIntensity;varying vec2 signedUV;void main(){gl_FragColor=vec4(texture2D(signedMap,signedUV).rgb*signedIntensity,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
   });
   // All 16 cards in one draw. Preserve original local floats, primitive order, each exact CPU model-view multiplication,
   // and each affine in highp uniforms. Do not transform/round the source positions into a common world-space buffer.
   const pos=new Float32Array(64*3), ix=new Uint16Array(32*3), slot=new Uint8Array(64);
   matched.forEach(({m},i)=>{
    pos.set(m.geometry.attributes.position.array,i*12);slot.fill(i,i*4,i*4+4);
    m.geometry.index.array.forEach((v,j)=>ix[i*6+j]=v+i*4);
   });
   mergedGeo=new T.BufferGeometry();mergedGeo.setAttribute('position',new T.BufferAttribute(pos,3));
   mergedGeo.setAttribute('paneSlot',new T.BufferAttribute(slot,1));mergedGeo.setIndex(new T.BufferAttribute(ix,1));
   mergedLayer=new T.Mesh(mergedGeo,material);mergedLayer.name='Detached one-draw signed emission on 16 GR panes';
   mergedLayer.renderOrder=1;mergedLayer.frustumCulled=false;
   mergedLayer.onBeforeRender=(_r,_scene,camera)=>{
    for(let i=0;i<16;i++)matrices[i].multiplyMatrices(camera.matrixWorldInverse,matched[i].m.matrixWorld);
    material.uniformsNeedUpdate=true;
   };
   host.add(mergedLayer);
   return Object.freeze({
    kind:'original-archived-emissive-map-on-one-draw-layer-not-static-glass',
    paneCount:matched.length,
    step(t){guard(!disposed,'Window layer is disposed');return uniforms.signedIntensity.value=signedWindowIntensity(t);},
    restore(){guard(!disposed,'Window layer is disposed');return uniforms.signedIntensity.value=3;},
    diagnostics:()=>({drawLayers:disposed?0:1,servedPanes:disposed?0:16,additionalBufferBytes:disposed?0:1024,sharedImageCount:disposed?0:1,minMaxOriginal:[1.6793807590474004,3],intensity:uniforms.signedIntensity.value}),
    dispose(){if(disposed)return;disposed=true;mergedLayer?.removeFromParent();mergedGeo?.dispose();material.dispose();map.dispose();}
   });
 }catch(e){mergedLayer?.removeFromParent();mergedGeo?.dispose();material?.dispose();map?.dispose();throw e;}
}

