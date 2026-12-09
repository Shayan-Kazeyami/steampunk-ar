/** Detached V16 WIP #11 overlay. Applies only to tested Left Side n5123 casting primitive. */
const base = new URL('.', import.meta.url);
const must = (ok, why) => { if (!ok) throw new Error('WB11 R3 WIP: '+why); };
const sha = async x => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),a=>a.toString(16).padStart(2,'0')).join('');
const detectBytes = attr => {
 must(attr&&!attr.isInterleavedBufferAttribute&&attr.array?.BYTES_PER_ELEMENT===4,'unexpected vertex buffer');
 return attr.array;
};
const textureSettings = (T,tex,space) => {
 tex.channel=2; tex.colorSpace=space; tex.flipY=false; tex.wrapS=T.RepeatWrapping;tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
};
export async function applyWB11R3({T,wallId,assembly,manifest,fetchImpl=fetch,loadImage}={}) {
 if(wallId!=='left-side')return { applied:false, reason:'Other wall', dispose(){} };
 const get = async (url,checksum) => {
  const response = await fetchImpl(new URL(url,base).href);
  must(response.ok,'asset request HTTP '+response.status);
  const bytes = await response.arrayBuffer(); if(checksum) must(await sha(bytes)===checksum,'hash mismatch '+url);
  return bytes;
 };
 const receipt=JSON.parse(new TextDecoder().decode(await get('wb11-r3-n5123-receipt.json','1e695a36311e91a8c4351ba54de8859d0b57fb5257effb1ffb1b08280cd94e7c')));
 const target=receipt.target;
 const row=manifest.walls[wallId].objects.find(n=>n.id===target.node);
 const source=manifest.assets[row?.mesh];
 must(row?.mesh===target.meshId&&row.parent==='n11194'&&source?.bank===target.bank&&source?.sourceMeshIndex===target.meshIndex&&source?.primitives?.length===3,'manifest fixture mismatch');
 must(source.primitives[0].index===0&&source.primitives[0].material===62&&source.primitives[1].material===63&&source.primitives[2].material===64,'casting/lens/bulb primitive slots changed');
 const host=assembly.nodes.get(target.node), untouched=['n5124','n5125','n5126'].map(id=>assembly.nodes.get(id)?.children?.slice());
 must(host?.children.length===3,'fixture holder does not have three primitive meshes');
 const [casting,lens,bulb]=host.children,originalGeometry=casting.geometry,originalMaterial=casting.material;
 must(casting.isMesh&&!casting.isInstancedMesh&&!casting.isSkinnedMesh&&originalMaterial?.name===target.materialName,'casting material or rendering mode changed');
 must(lens.material?.name===target.lens&&bulb.material?.name===target.bulb,'untouched lens/bulb identities changed');
 must(originalGeometry.index?.count===target.triangles*3&&originalGeometry.getAttribute('position')?.count===target.positionCount,'receiver triangle or vertex count changed');
 must(!originalGeometry.hasAttribute('uv2'),'existing TEXCOORD_2 is in use; do not overwrite');
 const local={
  position:detectBytes(originalGeometry.getAttribute('position')),uv0:detectBytes(originalGeometry.getAttribute('uv')),
  normal:detectBytes(originalGeometry.getAttribute('normal')),indicesU32:Uint32Array.from(originalGeometry.index.array)
 };
 const checks=await Promise.all(Object.entries(local).map(async ([name,array])=>[name,await sha(array)]));
 for(const [name,fingerprint] of checks)must(fingerprint===receipt.receiverDataHash[name],'geometry stream changed: '+name);
 const uv1=originalGeometry.getAttribute('uv1'),oldAo=originalMaterial.aoMap;
 const [coords, maps] = await Promise.all([
  get(receipt.uv2.url,receipt.uv2.sha256),
  Promise.all(Object.entries(receipt.material.maps).map(async ([role,map])=>[role,await get(map.url,map.sha256)]))
 ]);
 must(coords.byteLength===target.positionCount*8,'repeat coordinate size');
 const values=new Float32Array(coords);must(values.every(Number.isFinite),'invalid repeat coordinates');
 const images=[],textures=[];let g=null,m=null,committed=false;
 try{
  const loaded={};
  for(const [role,payload] of maps){
   const blob=new Blob([payload],{type:'image/png'});
   let image;
   if(loadImage) image=await loadImage(blob,role);
   else if(globalThis.createImageBitmap) image=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
   else {
    const url=URL.createObjectURL(blob);
    try{image=await new Promise((yes,no)=>{const v=new Image();v.onload=()=>yes(v);v.onerror=no;v.src=url;});}
    finally{URL.revokeObjectURL(url);}
   }
   images.push(image);
   must(image.width===64&&image.height===128,'unexpected texture dimensions');
   loaded[role]=textureSettings(T,new T.Texture(image),role==='base'?T.SRGBColorSpace:T.NoColorSpace);textures.push(loaded[role]);
  }
  g=originalGeometry.clone();g.setAttribute('uv2',new T.BufferAttribute(values,2));
  if(uv1) must(await sha(detectBytes(g.getAttribute('uv1')))===await sha(detectBytes(uv1)),'AO UV1 changed');
  else must(!g.hasAttribute('uv1'),'Unexpected AO UV1 was introduced');
  m=originalMaterial.clone();m.name='WB11 | Weathered Bronze Tile | R3 WIP';
  m.map=loaded.base;m.roughnessMap=m.metalnessMap=loaded.metalrough;m.normalMap=loaded.normal;
  m.normalScale.set(receipt.material.normalScale,receipt.material.normalScale);
  m.color.setRGB(1,1,1);m.metalness=1;m.roughness=1;m.side=T.DoubleSide;m.needsUpdate=true;
  must(m.aoMap===oldAo&&m.aoMapIntensity===originalMaterial.aoMapIntensity,'AO binding changed');
  must(casting.geometry===originalGeometry&&casting.material===originalMaterial&&lens===host.children[1]&&bulb===host.children[2],'fixture ownership changed during load');
  for(let i=0;i<untouched.length;i++) must((untouched[i]??[]).every((o,j)=>o===assembly.nodes.get('n512'+(i+4))?.children[j]),'other receiver moved');
  casting.geometry=g;casting.material=m;committed=true;
  return {applied:true,wall:wallId,placement:'n5123',primitive:0,triangles:4172,uv2Mode:2,hasAoUV1:!!uv1,aoPreserved:true,material:m.name,
   dispose(){
    if(!committed)return;
    if(casting.geometry===g&&casting.material===m){casting.geometry=originalGeometry;casting.material=originalMaterial;}
    committed=false;g.dispose();m.dispose();textures.forEach(x=>x.dispose());images.forEach(x=>x.close?.());
   }
  };
 }finally{
  if(!committed){g?.dispose();m?.dispose();textures.forEach(x=>x.dispose());images.forEach(x=>x.close?.());}
 }
}

