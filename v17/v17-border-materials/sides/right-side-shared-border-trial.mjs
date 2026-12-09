/* Camera-free only. New shared Narrow tile on exact Right Side rail, NOT an original-map recovery. */
import plan from './side-rail-plan.mjs';
const TEAM_TILES=Object.freeze({
 'albedo.webp':[278780,'d969cc70e1f186bfa5a0fbf82a2ada1017bab6b2f227a0c342a05d77f075abf5'],
 'normal.webp':[257556,'e83bd39679b1c694f10e1d52671c9a2de9932ec283d4409941ec7fcdf971b5d3'],
 'roughness.webp':[156584,'ebce11f7f685d42ca91ac1a04a13550f6310de26ebc58a7c4be589dfb71fcea3'],
});
const OWNER=Symbol.for('steampunk.border.right.shared-tile.review');
const REP=1.2954; // Same repeats per scene unit as the shared Narrow/Driveway trial.
const must=(ok,e)=>{if(!ok)throw Error('Right Side border trial: '+e);};
const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
const exact=(a,b)=>a?.length===b.length&&b.every((v,i)=>v===a[i]);
function capture(assembly,manifest,s){
 const {row,primitive,material,materialName}=s, asset=manifest.assets[row.mesh];
 const rs=manifest.walls['right-side'].objects.find(x=>x.id===row.id);
 must(rs?.name===row.name&&rs.mesh===row.mesh&&rs.parent===row.parent&&['translation','rotation','scale'].every(k=>exact(rs.pose[k],row.pose[k]))
   &&asset?.bank==='fallback'&&asset.sourceMeshIndex===s.sourceMeshIndex&&asset.primitives.find(x=>x.index===primitive)?.material===material,'wrong signed receiver '+row.id);
 const host=assembly.nodes.get(row.id), slot=assembly.resolvePrimitive(row.mesh,primitive,material);
 const matches=host?.children.filter(x=>x.isMesh&&!x.isInstancedMesh&&!x.isSkinnedMesh&&x.geometry===slot?.geometry&&x.material===slot?.material);
 must(matches?.length===1&&slot.material?.name===materialName&&slot.geometry?.index?.count===s.indexCount,'runtime draw changed '+row.id);
 const part=matches[0];
 const state=x=>[x.position.clone(),x.quaternion.clone(),x.scale.clone(),x.matrix.clone(),x.visible,x.parent];
 const equal=(x,a)=>x.position.equals(a[0])&&x.quaternion.equals(a[1])&&x.scale.equals(a[2])&&x.matrix.equals(a[3])&&x.visible===a[4]&&x.parent===a[5];
 const hosts=state(host), parts=state(part);
 return {...slot,part,s,still:()=>equal(part,parts)&&equal(host,hosts)};
}
async function verify(x){
 const g=x.geometry;
 must(await sha(Uint32Array.from(g.index.array))===x.s.index,'index changed '+x.s.row.id);
 for(const [a,hash] of Object.entries(x.s.attributes)){
  const v=g.getAttribute(a);
  must(v?.isBufferAttribute&&!v.isInterleavedBufferAttribute&&await sha(v.array)===hash,a+' changed '+x.s.row.id);
 }
}
function project({T,geometry,gScale}){
 const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),out=new Float32Array(p.count*2),ix=geometry.index.array;
 const normals=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*gScale[0], y=p.getY(i)*gScale[1], z=p.getZ(i)*gScale[2];
  const a=n.getX(i),b=n.getY(i),c=n.getZ(i);must(Math.abs(a)+Math.abs(b)+Math.abs(c)===1,'receiver normal not axis-aligned');
  normals.push([a,b,c].join(','));
  const [u,v]=a?[z,-a*y]:b?[x,-b*z]:[x,c*y]; // right-handed U/V on all six possible planes
  out[2*i]=REP*u;out[2*i+1]=REP*v;
 }
 for(let i=0;i<ix.length;i+=3){
  const ia=ix[i],ib=ix[i+1],ic=ix[i+2];
  must(normals[ia]===normals[ib]&&normals[ib]===normals[ic],'triangle crosses projection planes');
  const a=ia*2,b=ib*2,c=ic*2;
  must(Math.abs((out[b]-out[a])*(out[c+1]-out[a+1])-(out[b+1]-out[a+1])*(out[c]-out[a]))>1e-7,'degenerate projected triangle');
 }
 const g=geometry.clone();g.setAttribute('uv2',new T.BufferAttribute(out,2));return g;
}
export async function prepareRightSideSharedBorderTrial({T,assembly,manifest,wallId,cameraOff,verifiedSceneSHA256,verifiedFallbackSHA256,assetsURL,
 signal,still=()=>true,redraw=()=>{},fetcher=globalThis.fetch,bitmap=globalThis.createImageBitmap}={}){
 const p=plan.right;
 must(T?.REVISION==='158'&&wallId==='right-side'&&cameraOff===true&&verifiedSceneSHA256===plan.scene&&verifiedFallbackSHA256===p.bank&&still()&&!signal?.aborted,'wrong verified camera-free scene');
 const baseURL=new URL(assetsURL,import.meta.url);
 must(baseURL.origin===new URL(import.meta.url).origin&&baseURL.pathname.endsWith('/'),'expected same-origin shared asset folder');
 const f=capture(assembly,manifest,p.front),protectedDraws=[p.rim,...p.returns].map(s=>capture(assembly,manifest,s));
 const protect=()=>must(protectedDraws.every(x=>x.still()&&x.part.geometry===x.geometry&&x.part.material===x.material),'bronze rim or protected return changed');
 must(!f.part[OWNER]&&f.geometry.groups.length===0&&!f.geometry.hasAttribute('uv2')&&f.geometry.hasAttribute('uv1')&&f.material.isMeshPhysicalMaterial&&
    !f.material.map&&!f.material.normalMap&&!f.material.roughnessMap&&!f.material.metalnessMap,'stock authored draw no longer matches');
 await Promise.all([f,...protectedDraws].map(verify));
 const mats=await Promise.allSettled(Object.entries(TEAM_TILES).map(async ([file,[size,hash]])=>{
  const r=await fetcher(new URL(file,baseURL),{signal,cache:'force-cache',redirect:'error'});must(r.ok,'could not read tile '+file);
  const b=await r.arrayBuffer();must(b.byteLength===size&&await sha(b)===hash,'incorrect shared tile '+file);
  const im=await bitmap(new Blob([b],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
  if(im.width!==512||im.height!==512){im.close?.();throw Error('Right Side border trial: tile dimensions');}
  const tex=new T.Texture(im);tex.channel=2;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.colorSpace=file==='albedo.webp'?T.SRGBColorSpace:T.NoColorSpace;tex.needsUpdate=true;return tex;
 }));
 const ok=mats.filter(a=>a.status==='fulfilled').map(a=>a.value),err=mats.find(a=>a.status==='rejected');
 let geo,mat,on=false,closed=false;const token={};
 const cleanup=()=>{geo?.dispose();mat?.dispose();ok.forEach(t=>{t.dispose();t.image?.close?.();});};
 try{
  if(err)throw err.reason;
  signal?.throwIfAborted();protect();must(still()&&!f.part[OWNER]&&f.still()&&f.part.geometry===f.geometry&&f.part.material===f.material,'receiver changed or taken');
  geo=project({T,geometry:f.geometry,gScale:p.front.row.pose.scale});
  mat=f.material.clone();mat.name='Right Side | shared Narrow dark tile trial';
  mat.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);
  mat.map=ok[0];mat.normalMap=ok[1];mat.roughnessMap=ok[2];mat.normalScale.set(1,-1);
  mat.roughness=1;mat.metalness=.85;mat.specularIntensity=.2;mat.needsUpdate=true;
  f.part[OWNER]=token;
 }catch(e){cleanup();throw e;}
 function set(next){
  must(!closed&&typeof next==='boolean'&&f.part[OWNER]===token,'expired lease');protect();
  must((!next||still())&&f.still()&&f.part.geometry===(on?geo:f.geometry)&&f.part.material===(on?mat:f.material),'rail changed during review');
  f.part.geometry=next?geo:f.geometry;f.part.material=next?mat:f.material;on=next;redraw();
  return {active:on,changedDraws:on?1:0,extraDrawCalls:0,extraTriangles:0,protectedRimDraws:1,protectedReturns:1,originalUVUnchanged:true,source:'shared Narrow dark tile (new projection; not historic Right texture)'};
 }
 function dispose(){
  if(closed)return;closed=true;signal?.removeEventListener('abort',dispose);
  if(f.part[OWNER]===token){
   if(f.part.geometry===geo)f.part.geometry=f.geometry;
   if(f.part.material===mat)f.part.material=f.material;
   delete f.part[OWNER];
  }
  on=false;cleanup();redraw();
 }
 signal?.addEventListener('abort',dispose,{once:true});if(signal?.aborted){dispose();signal.throwIfAborted();}
 return Object.freeze({set,dispose});
}
