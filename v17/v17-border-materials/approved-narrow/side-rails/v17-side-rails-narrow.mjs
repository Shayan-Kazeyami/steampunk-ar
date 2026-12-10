/* Camera-free side-rail finish review. Narrow-source PBR maps; receiver-native geometry and UV0/UV1 preserved. */
import plan from '../../sides/side-rail-plan.mjs';
const TEAM_TILES=Object.freeze({
 'narrow-middle-tile/albedo.webp':[278780,'d969cc70e1f186bfa5a0fbf82a2ada1017bab6b2f227a0c342a05d77f075abf5'],
 'narrow-middle-tile/normal.webp':[257556,'e83bd39679b1c694f10e1d52671c9a2de9932ec283d4409941ec7fcdf971b5d3'],
 'narrow-middle-tile/roughness.webp':[156584,'ebce11f7f685d42ca91ac1a04a13550f6310de26ebc58a7c4be589dfb71fcea3'],
 'narrow-rim-tile/base.webp':[340226,'80f5db8a13d6b8042f60eb91d0c1d36e4ae0a59915942797780d06be248c309e'],
 'narrow-rim-tile/normal.webp':[363820,'bc1a7d81c5da6e37b744f70122f9e3d892b033744b64fd676f49e65534b03964'],
 'narrow-rim-tile/rm.webp':[94150,'b388d5a40a8c95fff2f48d2d92635b1ab0d7fcf0d53ebe9a20271b7832a55cb8'],
});
const OWNER=Symbol.for('steampunk.border.side.narrow-match.review');
const REPEATS={center:6.477,rim:1.043}; // From signed Narrow panel and rim chart, in rendered scene units.
const must=(ok,e)=>{if(!ok)throw Error('Side rails Narrow review: '+e);};
const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
const exact=(a,b)=>a?.length===b.length&&b.every((v,i)=>v===a[i]);
function capture(assembly,manifest,wallId,s){
 const {row,primitive,material,materialName}=s, asset=manifest.assets[row.mesh];
 const rs=manifest.walls[wallId].objects.find(x=>x.id===row.id);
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
function project({T,geometry,gScale,REP}){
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

export async function stageSideRailFinishes({T,assembly,manifest,wallId,cameraOff,sceneSHA,bankSHA,assetsURL,signal,still=()=>true,redraw=()=>{}}={}){
 const p=wallId==='left-side'?plan.left:wallId==='right-side'?plan.right:null;
 must(T?.REVISION==='158'&&p&&assembly.stats?.wallId===wallId&&cameraOff===true&&sceneSHA===plan.scene&&bankSHA===p.bank&&still()&&!signal?.aborted,'wrong current camera-off bank');
 const root=assembly.nodes.get(manifest.walls[wallId].root);
 must(root?.scale.toArray().every(x=>Math.abs(x-1)<1e-6),'expected unit-scale side wall; recalculate repeat with approved instances');
 const path=new URL(assetsURL,import.meta.url);
 must(path.origin===new URL(import.meta.url).origin&&path.pathname.endsWith('/'),'must reuse same-origin Narrow donors');
 const targets=[['center',capture(assembly,manifest,wallId,p.front)],['rim',capture(assembly,manifest,wallId,p.rim)]];
 const protectedReturns=p.returns.map(x=>capture(assembly,manifest,wallId,x));
 const protect=()=>protectedReturns.every(x=>x.still()&&x.part.geometry===x.geometry&&x.part.material===x.material);
 for(const [,x] of targets)must(!x.part[OWNER]&&!x.geometry.hasAttribute('uv2')&&x.material.isMeshStandardMaterial&&!x.material.transparent&&!x.material.alphaMap,'stock rail draw not available; dispose the old border review layer first');
 await Promise.all([...targets.map(x=>x[1]),...protectedReturns].map(verify));
 const jobs=await Promise.allSettled(Object.entries(TEAM_TILES).map(async ([name,[size,digest]])=>{
  const r=await fetch(new URL(name,path),{signal,cache:'force-cache',redirect:'error'});must(r.ok,'missing '+name);
  const bytes=await r.arrayBuffer();must(bytes.byteLength===size&&await sha(bytes)===digest,'invalid tile '+name);
  const image=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
  if(image.width!==512||image.height!==512){image.close();throw Error('wrong Narrow tile size');}
  const tex=new T.Texture(image);tex.channel=2;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.colorSpace=/\/(base|albedo)\.webp$/.test(name)?T.SRGBColorSpace:T.NoColorSpace;tex.needsUpdate=true;
  return [name,tex];
 }));
 const maps=Object.fromEntries(jobs.filter(x=>x.status==='fulfilled').map(x=>x.value));
 const pending=[], token={};let active=false,disposed=false;
 function clean(){for(const z of pending){z.g?.dispose();z.m?.dispose();}for(const t of Object.values(maps)){t.dispose();t.image?.close?.();}}
 try{
  const bad=jobs.find(x=>x.status==='rejected');if(bad)throw bad.reason;
  must(still()&&protect()&&targets.every(([,x])=>x.still()&&x.part.geometry===x.geometry&&x.part.material===x.material&&!x.part[OWNER]),'stale wall or foreign material write');
  for(const [role,x] of targets){
   const z={x};pending.push(z);z.g=project({T,geometry:x.geometry,gScale:x.s.row.pose.scale,REP:REPEATS[role]});
   const m=z.m=role==='center'?new T.MeshPhysicalMaterial({ior:1.45,specularIntensity:.20,metalness:.85,roughness:1}):new T.MeshStandardMaterial({metalness:1,roughness:1});
   m.name='V17 Narrow-reference '+role+' review';for(const k of ['side','depthTest','depthWrite','depthFunc','colorWrite','opacity','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','toneMapped','envMapIntensity'])if(x.material[k]!==undefined)m[k]=x.material[k];
   m.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);m.normalScale.set(1,-1);
   const d=role==='center'?'narrow-middle-tile/':'narrow-rim-tile/';
   m.map=maps[d+(role==='center'?'albedo':'base')+'.webp'];m.normalMap=maps[d+'normal.webp'];m.roughnessMap=maps[d+(role==='center'?'roughness':'rm')+'.webp'];
   if(role==='rim')m.metalnessMap=m.roughnessMap;
  }
  pending.forEach(z=>z.x.part[OWNER]=token);
 }catch(e){clean();throw e;}
 function set(on){
  must(!disposed&&typeof on==='boolean'&&(!on||still())&&protect()&&pending.every(z=>z.x.part[OWNER]===token&&z.x.still()&&z.x.part.material===(active?z.m:z.x.material)&&z.x.part.geometry===(active?z.g:z.x.geometry)),'scope or wall changed');
  for(const z of pending){z.x.part.material=on?z.m:z.x.material;z.x.part.geometry=on?z.g:z.x.geometry;}
  active=on;redraw();return {active,wallId,centerTriangles:72,rimTriangles:140,extraDrawCalls:0,extraTriangles:0,protectedReturns:protectedReturns.length,repeat:REPEATS};
 }
 function dispose(){
  if(disposed)return;disposed=true;active=false;signal?.removeEventListener('abort',dispose);
  for(const z of pending)if(z.x.part[OWNER]===token){
   if(z.x.part.material===z.m)z.x.part.material=z.x.material;if(z.x.part.geometry===z.g)z.x.part.geometry=z.x.geometry;delete z.x.part[OWNER];
  }
  clean();redraw();
 }
 signal?.addEventListener('abort',dispose,{once:true});if(signal?.aborted){dispose();signal.throwIfAborted();}
 return Object.freeze({set,dispose});
}

export { project as projectNarrowRailUVs };
