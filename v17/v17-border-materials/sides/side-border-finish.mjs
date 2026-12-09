import plan from './side-rail-plan.mjs';
const owner=new WeakSet();
const check=(ok,msg)=>{if(!ok)throw Error('Side rail finish: '+msg);};
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function same(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
function find(assembly, manifest, w, spec){
 const {row,primitive,material,materialName}=spec, asset=manifest.assets[row.mesh];
 check(same(manifest.walls[w].objects.find(x=>x.id===row.id),row)&&asset?.bank==='fallback'&&asset.sourceMeshIndex===spec.sourceMeshIndex&&
      asset.primitives.find(x=>x.index===primitive)?.material===material,'signed slot or placement changed: '+row.id);
 const host=assembly.nodes.get(row.id), slot=assembly.resolvePrimitive(row.mesh,primitive,material);
 const list=host?.children.filter(x=>x.isMesh&&!x.isInstancedMesh&&x.geometry===slot?.geometry&&x.material===slot?.material);
 check(list?.length===1&&slot.material?.name===materialName&&slot.geometry?.index?.count===spec.indexCount,'runtime draw changed: '+row.id);
 return {mesh:list[0],geometry:slot.geometry,material:slot.material,spec};
}
function samePlacement(ref){
 // Matrices/visibility captured at preparation, not modified by this lease.
 const {mesh,host,matrix,visibility,local,meshTRS,hostTRS}=ref;
 const pose=(x,p)=>x.position.equals(p[0])&&x.quaternion.equals(p[1])&&x.scale.equals(p[2]);
 return mesh.parent===host&&mesh.visible===visibility&&host.matrix.equals(local)&&mesh.matrix.equals(matrix)&&pose(mesh,meshTRS)&&pose(host,hostTRS);
}
function snap(ref){
 const mesh=ref.mesh,host=mesh.parent;
 const trs=x=>[x.position.clone(),x.quaternion.clone(),x.scale.clone()];
 return {...ref,host,matrix:mesh.matrix.clone(),visibility:mesh.visible,local:host.matrix.clone(),meshTRS:trs(mesh),hostTRS:trs(host)};
}
async function proof(ref){
 const g=ref.geometry,{spec}=ref;
 check(await hash(Uint32Array.from(g.index.array))===spec.index,'index fingerprint: '+spec.row.id);
 for(const [k,h] of Object.entries(spec.attributes)){
  const a=g.getAttribute(k);check(a?.isBufferAttribute&&!a.isInterleavedBufferAttribute&&await hash(a.array)===h,'attribute fingerprint '+spec.row.id+'/'+k);
 }
}
async function body(url,expected,expectedLength,{signal,fetcher}){
 const r=await fetcher(new URL(url,import.meta.url),{signal,redirect:'error',cache:'force-cache'});
 check(r.ok,'missing source '+url);
 const raw=await r.arrayBuffer();
 check(raw.byteLength===expectedLength&&await hash(raw)===expected,'source byte pin '+url);
 return raw;
}
export function sideBorderFinishStatus(wallId){
 if(wallId==='left-side')return Object.freeze({state:'detached-review',front:'n5151/m1509/p1',rim:'original bronze retained'});
 if(wallId==='right-side')return Object.freeze({state:'hold',front:'n11197/m1578/p0',rim:'original bronze retained',reason:'Current bank slot 91 has its UV1 wiring but stripped placeholder images. Restore authorized original color, normal and ORM bytes before binding.'});
 return Object.freeze({state:'out-of-scope'});
}
export async function prepareSideBorderFinish({T,assembly,manifest,wallId,verifiedSceneSHA256,verifiedFallbackSHA256,
    signal,still=()=>true,redraw=()=>{},fetcher=globalThis.fetch,bitmap=globalThis.createImageBitmap}){
 if(wallId==='right-side')throw new Error(sideBorderFinishStatus(wallId).reason);
 check(wallId==='left-side'&&verifiedSceneSHA256===plan.scene&&verifiedFallbackSHA256===plan.left.bank&&still(),'unsupported assembly or revision');
 signal?.throwIfAborted();
 const p=plan.left,f=snap(find(assembly,manifest,wallId,p.front));
 const keep=[p.rim,...p.returns].map(s=>snap(find(assembly,manifest,wallId,s)));
 const protect=()=>check(keep.every(k=>samePlacement(k)&&k.mesh.geometry===k.geometry&&k.mesh.material===k.material),'bronze rim or AR return ownership changed');
 check(!owner.has(f.mesh)&&!f.geometry.getAttribute('uv1')&&!f.material.map&&!f.material.normalMap&&!f.material.roughnessMap&&!f.material.metalnessMap,'rail no longer stock or already leased');
 await Promise.all([f,...keep].map(proof));
 const [base,uv1]=await Promise.all([
  body('./left-native-dark-metal.jpg',plan.leftDonor.sha,plan.leftDonor.bytes,{signal,fetcher}),
  body('./left-native-dark-uv1.f32',plan.leftNativeUV1Sha,f.geometry.getAttribute('position').count*8,{signal,fetcher})
 ]);
 const im=await bitmap(new Blob([base],{type:'image/jpeg'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
 let geo,mat,tex,closed=false,on=false;
 const disposeScratch=()=>{mat?.dispose();geo?.dispose();tex?.dispose();im.close?.();};
 try{
  check(im.width===576&&im.height===576,'unexpected texture extent');
  signal?.throwIfAborted();
  protect();check(still()&&!owner.has(f.mesh)&&samePlacement(f)&&f.mesh.geometry===f.geometry&&f.mesh.material===f.material,'receiver changed during preparation');
  tex=new T.Texture(im);tex.name='LS authored native n40 dark metal';
  tex.channel=1;tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=T.RepeatWrapping;tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
  geo=f.geometry.clone();geo.setAttribute('uv1',new T.BufferAttribute(new Float32Array(uv1),2));
  mat=f.material.clone();mat.name='Dark Metal Marked | authored native bake n40 | detached';
  // Authored bake + matching PBR factors. Keep V16 alpha/side/light/depth semantics, never tune global lighting.
  mat.color.set(0xffffff);mat.metalness=1;mat.roughness=.6;mat.map=tex;mat.needsUpdate=true;owner.add(f.mesh);
 }catch(err){disposeScratch();throw err;}
 function set(next){
  check(!closed&&typeof next==='boolean','expired lease or invalid toggle');protect();
  check((!next||still())&&samePlacement(f)&&f.mesh.geometry===(on?geo:f.geometry)&&f.mesh.material===(on?mat:f.material),'front draw changed');
  f.mesh.geometry=next?geo:f.geometry;f.mesh.material=next?mat:f.material;on=next;redraw();
  return {active:on,wallId,changedDraws:on?1:0,extraDrawCalls:0,extraTriangles:0,protectedRimDraws:1,protectedReturns:keep.length-1};
 }
 function dispose(){
  if(closed)return;
  // Restore only objects that still belong to this lease. Never overwrite a replacement that owns this draw now.
  if(f.mesh.geometry===geo)f.mesh.geometry=f.geometry;
  if(f.mesh.material===mat)f.mesh.material=f.material;
  owner.delete(f.mesh);on=false;closed=true;signal?.removeEventListener('abort',dispose);disposeScratch();redraw();
 }
 signal?.addEventListener('abort',dispose,{once:true});
 if(signal?.aborted){dispose();signal.throwIfAborted();}
 return Object.freeze({set,dispose});
}
