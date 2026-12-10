/* V17 camera-off review only. Remap four exact corner-frame faces per selected side.
   No runtime AR, center rails, clips, geometry positions, depth, or cog changes. */
const BASE='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const ASSET='v07-g036-plate', LEASES=new WeakSet();
const SIDES={
 'left-side':{root:'n11194',ids:['n5156','n5157','n5158','n5159'],scale:.18927922,bank:'02204f4595f9205449e7403006bcd0701221f4f58d7a9fa70d94a916818683d6'},
 'right-side':{root:'n16905',ids:['n11198','n11199','n11200','n11201'],scale:.2224298,bank:'adb6b9dab47756218aae16f67d41df12d465111bfd96690871b09da2d95f18ef'}
};
const PINS={base:[340226,'80f5db8a13d6b8042f60eb91d0c1d36e4ae0a59915942797780d06be248c309e'],normal:[363820,'bc1a7d81c5da6e37b744f70122f9e3d892b033744b64fd676f49e65534b03964'],rm:[94150,'b388d5a40a8c95fff2f48d2d92635b1ab0d7fcf0d53ebe9a20271b7832a55cb8']};
const must=(ok,x)=>{if(!ok)throw Error('V17 corner finish: '+x);};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadNarrowBronzeFinish({T,assetsURL,signal}){
 const base=new URL(assetsURL,import.meta.url);
 must(base.origin===new URL(import.meta.url).origin&&base.pathname.endsWith('/'),'expected same-origin Narrow bronze directory');
 const values=await Promise.allSettled(Object.entries(PINS).map(async([role,[n,h]])=>{
  const r=await fetch(new URL(role+'.webp',base),{signal,cache:'force-cache',redirect:'error'});
  must(r.ok,'missing '+role);
  const bytes=await r.arrayBuffer();must(bytes.byteLength===n&&await sha(bytes)===h,'map changed '+role);
  const image=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
  if(image.width!==512||image.height!==512){image.close();throw Error('Invalid Narrow bronze dimensions');}
  const t=new T.Texture(image);t.channel=0;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=role==='base'?T.SRGBColorSpace:T.NoColorSpace;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  return [role,t];
 }));
 const maps=Object.fromEntries(values.filter(x=>x.status==='fulfilled').map(x=>x.value));
 const dispose=()=>Object.values(maps).forEach(t=>{t.dispose();t.image?.close?.();});
 const err=values.find(x=>x.status==='rejected');if(err){dispose();throw err.reason;}
 return Object.freeze({...maps,dispose});
}
export function stageSideCornerFinishes({T,assembly,manifest,sceneSHA,bankSHA,wallId,cameraOff,bronze,repeatPerWallUnit,still=()=>true}){
 const S=SIDES[wallId]; must(T?.REVISION==='158'&&S&&cameraOff===true&&assembly?.stats?.wallId===wallId&&sceneSHA===BASE&&bankSHA===S.bank&&still(),'scene authority');
 must(Number.isFinite(repeatPerWallUnit)&&repeatPerWallUnit>0,'require wall-scale projection; donor UV charts must not be copied');
 must(['base','normal','rm'].every(k=>bronze?.[k]?.isTexture&&bronze[k].channel===0&&bronze[k].wrapS===T.RepeatWrapping&&bronze[k].wrapT===T.RepeatWrapping),'invalid shared Narrow bronze maps');
 const asset=manifest?.assets?.[ASSET], rows=manifest?.walls?.[wallId]?.objects, root=assembly.nodes.get(S.root);
 must(root&&Array.isArray(rows)&&asset?.bank==='v07_sources'&&asset?.sourceMeshIndex===6&&asset.primitives?.length===2&&asset.primitives[0].material===5&&asset.primitives[1].material===6,'signed corner roster');
 const {geometry:g,material:m}=assembly.resolvePrimitive(ASSET,0,5);
 const side=assembly.resolvePrimitive(ASSET,1,6);
 must(g?.index?.count===3867&&g.getAttribute('position')?.count===1247&&g.hasAttribute('uv')&&!g.hasAttribute('tangent')&&
   !g.morphAttributes.position?.length&&m?.name==='Bronze procedural.003'&&!m.map&&!m.transparent&&!m.alphaMap,'exact unmapped receiver changed');
 const bindings=S.ids.map(id=>{
  const row=rows.find(x=>x.id===id+'/keeper-mesh/0'), host=assembly.nodes.get(row?.id), parent=assembly.nodes.get(id), cog=assembly.nodes.get(id+'/keeper-mesh/1');
  const receiver=host?.children.filter(x=>x.isMesh&&!x.isInstancedMesh&&!x.isSkinnedMesh&&x.geometry===g&&x.material===m);
  const kept=host?.children.filter(x=>x.isMesh&&x.geometry===side.geometry&&x.material===side.material);
  must(row?.mesh===ASSET&&row.parent===id&&host?.parent===parent&&parent?.parent===root&&cog?.parent===parent&&
   receiver?.length===1&&kept?.length===1&&parent.scale.toArray().every(x=>Math.abs(x-S.scale)<1e-6)&&!LEASES.has(receiver[0]),'wrong owner, pose or competing lease '+id);
  return {frame:receiver[0],kept:kept[0],cog,parent,host};
 });
 // Exact G036 UV islands are nondegenerate. Their area-weighted median is
 // 3.951388 UV cycles/wall-unit on Right Side, measured against these positions.
 // Reuse the same islands; only compensate for the other signed parent scale.
 const authoredDensity=3.951388*.2224298/S.scale;
 const mult=repeatPerWallUnit/authoredDensity;
 const repeated=Object.fromEntries(['base','normal','rm'].map(k=>{
  const m=bronze[k].clone();m.repeat.set(mult,mult);m.needsUpdate=true;return [k,m];
 }));
 const mat=new T.MeshStandardMaterial({name:'V17 | Narrow-reference bronze corner frame review',map:repeated.base,normalMap:repeated.normal,metalnessMap:repeated.rm,roughnessMap:repeated.rm,metalness:1,roughness:1});
 for(const key of ['side','depthTest','depthWrite','depthFunc','colorWrite','opacity','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','toneMapped','envMapIntensity'])
  if(m[key]!==undefined)mat[key]=m[key];
 mat.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);mat.normalScale.set(1,-1);
 let on=false,closed=false;for(const b of bindings)LEASES.add(b.frame);
 const report=()=>({wall:wallId,active:on,frames:4,changedPrimitive:0,trianglesPerFrame:1289,addedDraws:0,addedTriangles:0,repeatPerWallUnit,authoredUVUnchanged:true,addedGeometryBytes:0,uvRepeatMultiplier:mult});
 return Object.freeze({report,set(next){
  must(!closed&&typeof next==='boolean'&&(!next||still())&&bindings.every(b=>b.frame.geometry===g&&b.frame.material===(on?mat:m)&&b.kept.geometry===side.geometry&&b.kept.material===side.material&&b.cog.parent===b.parent&&b.frame.parent===b.host),'stale lease or protected draw changed');
  for(const b of bindings)b.frame.material=next?mat:m;on=next;return report();
 },dispose(){
  if(closed)return;closed=true;on=false;
  for(const b of bindings){if(b.frame.material===mat)b.frame.material=m;LEASES.delete(b.frame);}
  mat.dispose();Object.values(repeated).forEach(t=>t.dispose()); // Caller owns the reusable maps and bitmaps.
 }});
}
