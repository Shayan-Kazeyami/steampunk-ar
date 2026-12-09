const file='gr-inner-seams-relief-crop.glb';
const sha='e6bc2d8ce14a2f28e0a02cffeed6d3f9858ef2a9fc5dce201c38d50bf46ee5d0';
const pin='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const banks={fallback:'81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a',keeper:'c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5'};
const rows={'n0':'m0','n1':'m1','n2':'m2','n3':'m3','n30':'m9','n246':'m34','n441':'m118','n446':'m123'};
const neededCounts={'n0':[6],'n1':[27],'n2':[24],'n3':[6],'n30':[144,276],'n246':[6],'n441':[6],'n446':[6,66]};
const held=new WeakSet(),need=(ok,msg)=>{if(!ok)throw Error('Garage Right inner seams: '+msg);};
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export async function prepareGRInnerSeams({T,loader,modelURL,assembly,manifest,sceneSHA,bankPins,cameraOff,signal,alive}={}){
 need(T?.REVISION==='158'&&loader?.parseAsync&&alive?.()&&cameraOff===true&&assembly?.stats?.wallId==='garage-right'&&sceneSHA===pin&&!held.has(assembly),'wrong wall, camera or visit');
 need(Object.entries(banks).every(([k,v])=>bankPins?.[k]?.sha256===v),'geometry bases changed');
 const v=manifest?.walls?.['garage-right'];const d=assembly.nodes;const n=d?.get(v?.root);
 need(v?.root==='n470'&&n?.parent===assembly.anchor&&n?.position?.toArray().every((x,i)=>x===[-1.4,1.15,0][i])&&
  n.quaternion.equals(new T.Quaternion())&&n.scale.equals(new T.Vector3(1,1,1)),'wall-local registration changed');
 const refs=Object.entries(rows).map(([id,mesh])=>{
  const m=v.objects.find(x=>x.id===id),o=d.get(id);
  need(m?.mesh===mesh&&m?.parent==='n470'&&o?.parent===n,'owner drift '+id);
  const pos=o.children.filter(x=>x.isMesh&&x.visible);
  need(JSON.stringify(pos.map(y=>y.geometry.index?.count).sort((a,b)=>a-b))===JSON.stringify(neededCounts[id]),'owner geometry '+id);
  return [o,o.matrix.toArray(),pos];
 });
 const url=new URL(modelURL,location.href);need(url.origin===location.origin&&url.pathname.endsWith('/'+file),'candidate URL');
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.any(signal?[signal,AbortSignal.timeout(8000)]:[AbortSignal.timeout(8000)])});
 need(response.ok,'candidate read');
 const raw=await response.arrayBuffer();need(raw.byteLength===1373256&&hex(await crypto.subtle.digest('SHA-256',raw))===sha,'candidate changed');
 need(alive(),'visit changed');
 const s=await loader.parseAsync(raw,url.href);const group=s.scene;
 const clear=()=>{const ts=new Set(),ms=new Set(),gs=new Set();group.removeFromParent();group.traverse(o=>{
  if(o.geometry)gs.add(o.geometry);
  for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){ms.add(m);for(const x of Object.values(m))if(x?.isTexture)ts.add(x);}
 });
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const x of ts)x.dispose();};
 try{
  need(alive()&&!held.has(assembly)&&refs.every(([o,m,s])=>o.parent===n&&m.every((x,i)=>x===o.matrix.elements[i])&&s.every(z=>z.parent===o&&z.visible)),'visit or receiver changed');
  const o=group.children[0],mt=o?.material;
  need(group.children.length===1&&o?.isMesh&&o.geometry.index.count===84&&!!o.geometry.attributes.uv1&&!!o.geometry.attributes.tangent&&
   mt?.isMeshPhysicalMaterial===true&&mt.aoMap?.channel===1&&mt.ior===2&&mt.alphaTest===.25&&!!mt.map&&!!mt.specularIntensityMap&&!!mt.clearcoatMap,'source material or triangle decode');
  o.castShadow=false;o.receiveShadow=false;
 }catch(e){clear();throw e;}
 held.add(assembly);
 let on=false,closed=false;
 return {set(ok){need(!closed&&(!ok||alive()),'inactive candidate');if(ok===on)return;
   if(ok)n.add(group);else group.removeFromParent();on=ok;
  },
  report(){return {active:on,rawSourceFaces:[22,23,28,29],newAssetTriangles:28,newAssetMeshes:1,holds:['left-six-outward-only','right-exterior'],cameraOff:true};},
  dispose(){if(closed)return;closed=true;try{clear();}finally{held.delete(assembly);on=false;}}};
}
