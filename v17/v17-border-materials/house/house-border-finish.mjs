// Detached, camera-off House front-center rail finish. Default off; no textures fetched or copied.
export const HOUSE_BORDER_SCOPE=Object.freeze({
 wall:'house',root:'n5118',node:'n4244',asset:'m626',backing:'n5116',holdout:'n4217',
 sceneSHA:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
 fallbackSHA:'fb57505e74d431f49d51b31b80c5f5f3d6d1cd3e949477bedbbbaa52e5c20702',
 finish:'dark-textured-center',triangles:44,unchangedRimTriangles:96,addedDraws:0,addedTextures:0,addedTriangles:0,
});
const S=HOUSE_BORDER_SCOPE, ACTIVE=new WeakSet();
const MATERIAL={stock:'V15 | Perimeter Dark Metal',rim:'Baked_Bronze Rugged Cast Metal.002'};
const T0=[0.827488899230957,-0.288335382938385,0.07386580854654312],Q0=[-0.7071070671081543,0,0,0.7071065902709961],S0=[0.49212607741355896,0.4921259582042694,0.4921259582042694];
const HASH={
 pos:'b4f743c568498a3c8de8c0f09486020af803e64f400638903f7c2b12fe2ed4bc',
 norm:'97d9971ba97624e1d0a665a09ef2bb0731ff89758e485b9b1803f3ec6401a9ec',
 uv:'f13bf364d1488739d29793fe4db88e886e2289b3e6dfd7b5eb7cec0e17162566',
 rim:'3620126a0075ad9c373a2fb7ebf606209a5ab336ded9645bbb28016a4bef1285',
 center:'504154e4140930d3c45b176630612aca4a98e678c77d7dfc9870a3f34e8b1742'
};
const must=(ok,why)=>{if(!ok)throw Error('House front border finish: '+why);};
const exact=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),n=>n.toString(16).padStart(2,'0')).join('');
const surfaceKeys=['side','depthTest','depthWrite','depthFunc','colorWrite','transparent','opacity','alphaTest','alphaToCoverage','blending','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','stencilWrite','toneMapped'];
const geoAttr=(g,k,size)=>{const a=g?.getAttribute(k);must(a?.count===172&&a.itemSize===size&&a.array instanceof Float32Array,'unexpected '+k+' stream');return a;};

async function preparePreviousHouseBorderFinish({T,assembly,manifest,sceneSHA,bankPins,wallId,variant,cameraOff,
 isCurrent,approvedReview=false}={}){
 if(!approvedReview)return null;
 must(T?.REVISION==='158'&&wallId===S.wall&&cameraOff===true&&variant==='compact'&&sceneSHA===S.sceneSHA,'not the signed compact House preview');
 must((bankPins?.fallback?.sha256??bankPins?.fallback)===S.fallbackSHA,'House bank changed');
 must(typeof isCurrent==='function'&&isCurrent(),'outside current viewer generation');
 const w=manifest?.walls?.house,a=manifest?.assets?.[S.asset],r=w?.objects.find(x=>x.id===S.node);
 must(w?.root===S.root&&r?.name==='capture_Boundary.083'&&r?.mesh===S.asset&&r?.parent===S.root&&
  exact(r.pose.translation,T0)&&exact(r.pose.rotation,Q0)&&exact(r.pose.scale,S0),'House rail placement changed');
 must(a?.bank==='fallback'&&a.sourceMeshIndex===626&&a?.primitives?.length===2&&
  a.primitives[0].index===0&&a.primitives[0].material===52&&a.primitives[1].index===1&&a.primitives[1].material===195,'House rail slots changed');
 const root=assembly?.nodes?.get(S.root),carrier=assembly?.nodes?.get(S.node);
 must(assembly?.stats?.wallId===S.wall&&root?.parent===assembly.anchor&&carrier?.isObject3D&&carrier.parent===root&&
  assembly?.nodes?.get(S.holdout)&&assembly?.nodes?.get(S.backing),'House wall ownership changed');
 must(exact(carrier.position.toArray(),T0)&&exact(carrier.scale.toArray(),S0)&&
  Math.abs(carrier.quaternion.dot(new T.Quaternion().fromArray(Q0).normalize()))>=1-1e-12,'House rail runtime placement changed');
 const rim=assembly.resolvePrimitive(S.asset,0,52),front=assembly.resolvePrimitive(S.asset,1,195);
 const rows=r=>carrier.children.filter(o=>o?.isMesh&&!o.isInstancedMesh&&o.geometry===r.geometry&&o.material===r.material);
 const rr=rows(rim),ff=rows(front),rimDraw=rr[0],frontDraw=ff[0];
 must(rr.length===1&&ff.length===1&&rimDraw!==frontDraw&&rimDraw.visible&&frontDraw.visible&&
  !ACTIVE.has(frontDraw),'draw binding missing or already leased');
 const fm=front.material,rm=rim.material;
 must(fm?.name===MATERIAL.stock&&rm?.name===MATERIAL.rim&&fm.isMaterial&&rm.isMaterial&&
  !fm.map&&!fm.normalMap&&!fm.metalnessMap&&!fm.roughnessMap,'stock center or donor changed');
 must([fm,rm].every(m=>m.side===T.DoubleSide&&!m.transparent&&m.opacity===1&&m.alphaTest===0&&m.depthWrite&&m.depthTest),'alpha, depth or sides changed');
 must(rm.normalMap?.isTexture&&rm.map?.isTexture&&rm.metalnessMap?.isTexture&&rm.roughnessMap===rm.metalnessMap&&
  [rm.map,rm.normalMap,rm.metalnessMap].every(t=>t.wrapS===T.RepeatWrapping&&t.wrapT===T.RepeatWrapping&&t.flipY===false)&&
  rm.map.colorSpace===T.SRGBColorSpace&&rm.color.r===.5&&rm.color.g===.5&&rm.color.b===.5,'authored maps or sampler changed');
 const ga=front.geometry,gb=rim.geometry;
 must(ga.index?.count===132&&gb.index?.count===288,'topology count changed');
 const checkGeo=async(g,ind)=>{const [p,n,u,i]=await Promise.all([
  hash(geoAttr(g,'position',3).array),hash(geoAttr(g,'normal',3).array),hash(geoAttr(g,'uv',2).array),hash(Uint32Array.from(g.index.array))]);
  must(p===HASH.pos&&n===HASH.norm&&u===HASH.uv&&i===ind,'signed positions, normals, authored UV or index order changed');};
 await Promise.all([checkGeo(ga,HASH.center),checkGeo(gb,HASH.rim)]);
 must(isCurrent()&&!ACTIVE.has(frontDraw)&&frontDraw.material===fm&&rimDraw.material===rm&&
  frontDraw.geometry===ga&&rimDraw.geometry===gb,'stale prepare or another finish changed the draw');
 const center=rm.clone();
 center.name='House | authored dark textured rail center';
 // Keep the exact authored color and maps. The center owns an independent material so the rim stays untouched.
 // Match the receiver's opaque coverage and depth contract, including if the authored donor gains an alpha map.
 for(const k of surfaceKeys)center[k]=fm[k];
 center.alphaMap=null;
 center.needsUpdate=true;
 ACTIVE.add(frontDraw);
 let on=false,closed=false;
 const receipt=()=>Object.freeze({...S,on,
  centerColorFactor:center.color.toArray(),keepsRim:rimDraw.material===rm&&rimDraw.geometry===gb,
  unchangedGeometry:frontDraw.geometry===ga,sharedMaps:['map','normalMap','roughnessMap','metalnessMap'].every(k=>center[k]===rm[k])});
 return Object.freeze({
  set(enabled){
   must(!closed&&typeof enabled==='boolean','inactive or invalid lease');
   must(!enabled||isCurrent(),'stale viewer generation');
   must(frontDraw.material===(on?center:fm)&&frontDraw.geometry===ga&&rimDraw.material===rm&&rimDraw.geometry===gb,'another owner changed the surface');
   frontDraw.material=enabled?center:fm;on=enabled;return receipt();
  },
  report:receipt,
  dispose(){
   if(closed)return;
   if(frontDraw.material===center)frontDraw.material=fm;
   on=false;closed=true;ACTIVE.delete(frontDraw);center.dispose();
  },
 });
}

import {prepareHouseRailFinish} from './house-signed-long-rail.mjs';
export async function prepareHouseBorderFinish(args={}){
 const {approvedReview=false,cameraOff,wallId,variant,isCurrent,still,signal}=args;
 if(!approvedReview)return null;
 must(cameraOff===true&&wallId===S.wall&&variant==='compact'&&typeof isCurrent==='function'&&isCurrent()&&
   typeof still==='function'&&still()&&signal instanceof AbortSignal&&!signal.aborted,'not an active signed House preview');
 // This only reverts House to the exact previous V17 bronze-with-stock-UV comparison.
 if(new URLSearchParams(location.search).get('houseRail')==='previous')return preparePreviousHouseBorderFinish(args);
 const lease=await prepareHouseRailFinish({...args,assetBase:new URL('../../garage-left-structural-finish/',import.meta.url).href});
 const report=()=>Object.freeze({...lease.report(),node:'n4244',asset:'m626',primitive:1,finish:'authoritative dark steel tile',replacementUV:'UV2',addedDraws:0,addedTriangles:0});
 return Object.freeze({set:lease.set,dispose:lease.dispose,report});
}
