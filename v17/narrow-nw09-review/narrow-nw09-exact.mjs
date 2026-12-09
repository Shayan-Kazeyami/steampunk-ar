// Explicit camera-off exact NW09 shared source review. Never active on AR or by default.
const owner=new WeakSet();
const authoritySHA='3d56a3b07a8448814b34c6fa54939099cb07b06ade584cabd910878fd81eea06';
const animationSHA='fdf279fba784fcfa88775a3cc63e370b43145d36cb9aae97b3f7ae09f9ffcc78';
const pinScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const pinBank='0a82e64159de77b227a02c836de0f053367ee05e8a1c6a385574676c35fa1530';
const guard=(test,message)=>{if(!test)throw new Error('NW09 exact batch: '+message);};
const seq=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(x=>x.toString(16).padStart(2,'0')).join('');
export async function mountNarrowExactNW09({T, assembly, manifest, plan, stockSceneSHA256, stockBankSHA256, wallId,renderer,stockAuthoritySHA256,animation,cameraOff,isCurrent,signal}){
 const alive=()=>!signal?.aborted&&isCurrent?.()===true;
 guard(T?.REVISION==='158'&&cameraOff===true&&alive()&&stockAuthoritySHA256===authoritySHA&&assembly?.stats?.wallId==='narrow'&&!owner.has(assembly),'wrong authorized generation/scope, or another active owner');
 guard(await hash(new TextEncoder().encode(JSON.stringify(animation)))===animationSHA&&assembly.motion.clipIds.includes('a5')&&alive(),'signed Narrow motion or generation changed');
 guard(stockSceneSHA256===pinScene&&stockBankSHA256===pinBank&&plan.sceneSHA256===pinScene&&plan.bankSHA256===pinBank&&plan.version===1&&plan.wall==='narrow'&&wallId==='narrow'&&renderer.capabilities.isWebGL2,'wrong preview build, scope or WebGL version');
 guard(plan.groups.length===33&&plan.groups.reduce((s,g)=>s+g.members.length,0)===101&&plan.sourceParent==='n4190'&&plan.materialIndex===48,'invalid allowlist counts');
 const rows=new Map(manifest.walls.narrow.objects.map(x=>[x.id,x]));
 const parent=assembly.nodes.get('n4190');
 const originals=[], jobs=[], seen=new Set();
 let base=null, count=0;
 const cert=(g)=>g.index.count/3;
 for(const f of plan.groups){
   const nodes=[];
   for(const m of f.members){
     guard(alive()&&!owner.has(assembly),'stale pipe review');
     guard(!seen.has(m.id)&&/^n(39[6-9][0-9]|40[0-9]{2}|41[0-2][0-9]|413[0-5])$/.test(m.id),'invalid placement '+m.id);seen.add(m.id);
     const row=rows.get(m.id), host=assembly.nodes.get(m.id), mesh=host?.children[0], geom=mesh?.geometry, src=manifest.assets[row?.mesh];
     guard(row?.mesh===m.asset&&row?.parent==='n4190'&&host?.parent===parent&&host.children.length===1&&mesh?.isMesh&&!mesh.isInstancedMesh&&mesh.visible&&host.visible&&!mesh.castShadow&&!mesh.receiveShadow&&mesh.onBeforeRender===T.Object3D.prototype.onBeforeRender&&mesh.onAfterRender===T.Object3D.prototype.onAfterRender,'receiver changed '+m.id);
     guard(['translation','rotation','scale'].every(k=>seq(row.pose[k],m.localTransform[k]))&&row.pose.scale.every(x=>x>0&&x===row.pose.scale[0]),'pose changed '+m.id);
     const exact=new T.Matrix4().compose(new T.Vector3().fromArray(row.pose.translation),new T.Quaternion().fromArray(row.pose.rotation).normalize(),new T.Vector3().fromArray(row.pose.scale));
     guard(host.matrix.equals(exact)&&mesh.matrix.equals(new T.Matrix4())&&mesh.renderOrder===0&&mesh.layers.mask===1,'runtime pose changed '+m.id);
     guard(src.bank==='fallback'&&src.primitives.length===1&&src.primitives[0].material===48&&src.primitives[0].index===0&&Object.keys(geom.attributes).sort().join(',')==='normal,position,uv'&&geom.groups.length===0&&geom.drawRange.start===0&&geom.drawRange.count===Infinity&&geom.index&&cert(geom)===f.trianglesPerPart,'primitive changed '+m.id);
     guard(Object.keys(geom.morphAttributes).length===0&&geom.attributes.position.count===f.vertices&&geom.attributes.uv.count===f.vertices,'attributes changed '+m.id);
     const material=mesh.material;
     guard(material.isMeshStandardMaterial&&!material.transmission&&!material.transparent&&material.alphaTest===0&&material.onBeforeCompile===T.Material.prototype.onBeforeCompile,'unsupported material '+m.id);
     if(base===null)base=material;
     guard(base===material,'different actual material pointer '+m.id);
     const [I,P,N,U]=await Promise.all([hash(Uint32Array.from(geom.index.array)),hash(geom.attributes.position.array),hash(geom.attributes.normal.array),hash(geom.attributes.uv.array)]);
     guard(I===f.coreSHA256.index&&P===f.coreSHA256.position&&N===f.coreSHA256.normal&&U===m.uvSHA256,'decoded payload differs '+m.id);
     nodes.push({mesh,host,offset:count, UV:geom.attributes.uv.array}); originals.push(mesh);count+=f.vertices;
   }
   guard(f.canonical===f.members[0].id,'bad source mapping');
   jobs.push({nodes,canonical:f.canonical});
 }
 const width=512,height=Math.ceil(count/width);
 guard(alive()&&!owner.has(assembly),'stale before allocations');
 guard(renderer.capabilities.maxTextureSize>=Math.max(width,height),'texture capability insufficient');
 const uvBank=new Float32Array(width*height*2);
 for(const j of jobs)for(const n of j.nodes)uvBank.set(n.UV,n.offset*2);
 const chart=new T.DataTexture(uvBank,width,height,T.RGFormat,T.FloatType);
 chart.name='Narrow NW09 original UV0 per-seat charts';chart.generateMipmaps=false;
 chart.magFilter=chart.minFilter=T.NearestFilter;chart.needsUpdate=true;
 const material=base.clone();
 material.name=base.name+' | exact shared NW09 with unchanged per-seat atlas';
 const needle='#include <uv_vertex>';
 material.onBeforeCompile=(shader)=>{
  guard(shader.vertexShader.includes(needle),'Three UV shader checkpoint changed');
  shader.uniforms.nwOriginalUV0={value:chart};
  shader.vertexShader='uniform highp sampler2D nwOriginalUV0;\nattribute float nwSeatUV0Offset;\n'+shader.vertexShader.replace(needle,
   'int nwV = int(nwSeatUV0Offset) + gl_VertexID;\nvec2 nwExactUV = texelFetch(nwOriginalUV0, ivec2(nwV % 512, nwV / 512), 0).rg;\n#define uv nwExactUV\n'+needle+'\n#undef uv\n');
 };
 material.customProgramCacheKey=()=> 'narrow-exact-nw09-chart-r158-v1';
 const batches=[];
 const frustum=new T.Frustum(), clip=new T.Matrix4();let lastClip=null,lastParent=null;
 let live=true,installed=false;
 const dispose=()=>{
  if(!live)return;
  live=false;
  if(installed){for(const x of originals)x.visible=true;owner.delete(assembly);}
  for(const x of batches){x.removeFromParent();x.dispose();x.geometry.dispose();}
  material.dispose();chart.dispose();
 };
 try{
  for(const j of jobs){
   const g=j.nodes[0].mesh.geometry.clone();
   const offset=new T.InstancedBufferAttribute(Float32Array.from(j.nodes.map(n=>n.offset)),1);
   g.setAttribute('nwSeatUV0Offset',offset);
   const o=new T.InstancedMesh(g,material,j.nodes.length);
   o.name='NW09 exact shared '+j.canonical;
   j.nodes.forEach((n,i)=>o.setMatrixAt(i,n.host.matrix));
   o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();
   j.batch=o;j.offset=offset;
   batches.push(o);
  }
  guard(alive()&&!owner.has(assembly)&&originals.every(mesh=>mesh.visible&&mesh.material===base),'ownership changed before install');
  owner.add(assembly);installed=true;
  for(const x of batches)parent.add(x);
  for(const x of originals)x.visible=false;
  const updateCull=(camera)=>{
   if(!live)return;
   camera.updateMatrixWorld();
   parent.updateWorldMatrix(true,false);
   clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   if(lastClip?.equals(clip)&&lastParent?.equals(parent.matrixWorld))return;
   lastClip=clip.clone();lastParent=parent.matrixWorld.clone();
   frustum.setFromProjectionMatrix(clip);
   for(const j of jobs){
    let count=0;
    for(const n of j.nodes){
     n.mesh.updateWorldMatrix(true,false);
     if(!n.mesh.frustumCulled||frustum.intersectsObject(n.mesh)){
      j.batch.setMatrixAt(count,n.host.matrix);
      j.offset.setX(count,n.offset);count++;
     }
    }
    j.batch.count=count;j.batch.visible=count>0;
    j.batch.instanceMatrix.needsUpdate=j.offset.needsUpdate=true;
   }
  };
  return Object.freeze({updateCull,dispose,
   report:()=>({placements:seen.size,batches:batches.length,possibleDrawsRemoved:seen.size-batches.length,
      placedTrianglesUnchanged:plan.measurements.placedTrianglesUnchanged,originalPerSeatUV:true,
      chartBytes:uvBank.byteLength,addedMaterials:1,nativeAuthorityChanged:false,cameraOff:true})});
 }catch(e){dispose();throw e;}
}

