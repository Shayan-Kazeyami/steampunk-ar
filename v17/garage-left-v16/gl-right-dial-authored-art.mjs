/** Authored Garage Left .004 dial color only. Original atlas alpha, normal, ORM and all geometry still owned by stock. */
const claim=new WeakSet();
const need=(a,m)=>{if(!a)throw Error('Garage Left .004 source dial: '+m)};
const sum=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(v=>v.toString(16).padStart(2,'0')).join('');
const sig={"id":"n657","mesh":"m294","size":226798,"sha256":"decc3e7bd1539aba7e9e912def96a7b25f4ad2d7504659ad6c226fbebc0bb5a3","dim":[512,512],"crop":[1056,1072,2112,2112],"asset":"gl-right-dial-authored-art.webp","matrix":[[-16.86690866612127,39.2620652579239,-29.285959056061582],[40.19095044277158,16.98818148648675,-36.53261247903998],[0.0,0.0,1.0]],"allowed":{"stock":{"tri":499,"position":"175e5e5b318e29fb4e8aa0f3b0e3cff2d2817ae94fd99f7851c1d28f04b7691f","normal":"6221691d572ea91c6bcfa76f43b9c11dce73459de795ccae64b6b75ee69d4cbb","uv":"f4cb00987ce67041650e6c6d3a3d7ae656bdd1c98eb6d9ca0210e7b0a86b88e2","index":"527fcd2d08131b38a04e773101fa9d85886f314c24c65286cb5257eae194537c","maxSource2kTexelError":0.043688776273172816},"paired":{"tri":33,"position":"1346910a2650aa7cf5ad29593bbb7c69f02842e86450a892ff70e2d62f7e4e88","normal":"818d5e9c1dcae205050ea0f40a979616f3048d5d9367223543d8d1071bced953","uv":"14d8657814cea5a75e3f3877a33e0105cf27b88cd1534340e1e82ece723bcf88","index":"8b57f9edec87cfc287ce8bc8ea86a02b254a7621a6ad92e42e1712c8fad1d7bd","maxSource2kTexelError":0.004454924803288268}},"rightAuthFromProjectionSource2K":"58cc19fcdaa26bfd62162f2816688310126828319a4fd0787b711e58a489d985","sourceFaceTriangles":62,"sourcePoseScale":0.4144218552791875,"texelsExisting":805};
export async function stageGLRightDialColor({T,assembly,manifest,sceneSHA,compactBanks,cameraOff,imageBytes}){
 need(T?.REVISION==='158'&&assembly?.stats.wallId==='garage-left'&&cameraOff===true&&
 sceneSHA==='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1'&&
 compactBanks?.fallback?.sha256==='ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052'&&
 compactBanks?.keeper?.sha256==='9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b','wrong exact camera-off GL fixture');
 const ids=Object.fromEntries(manifest.walls['garage-left'].objects.map(x=>[x.id,x]));
 const scope=assembly.nodes.get('n657'),frame=assembly.nodes.get('n689'),p=assembly.nodes.get('n699'),s=assembly.nodes.get('n701');
 const mesh=scope?.children[0],g=mesh?.geometry,mat=mesh?.material;
 need(ids.n657.mesh==='m294'&&ids.n657.parent==='n689'&&ids.n699.mesh==='kg13'&&ids.n701.mesh==='kg14'&&scope?.parent===frame&&
   scope.children.length===1&&mesh?.isMesh&&mesh.visible&&!mesh.isSkinnedMesh&&!mesh.isInstancedMesh&&p?.parent===s?.parent&&p.parent!==frame&&
   mat?.name==='Unified source PBR atlas.003'&&mat.isMeshPhysicalMaterial&&mat.map?.channel===0&&mat.map?.colorSpace===T.SRGBColorSpace&&
   mat.map?.image.width===1536&&mat.map?.image.height===1536&&mat.map.flipY===false&&mat.alphaTest===.25&&mat.opacity===1&&!mat.alphaMap&&
   mat.normalMap&&mat.roughnessMap&&mat.metalnessMap&&Object.keys(g.attributes).sort().join(',')==='normal,position,uv,uv1'&&
   [1,0,0,0,1,0,0,0,1].every((x,i)=>x===mat.map.matrix.elements[i])&&!claim.has(assembly),'exact receiver or stock materials changed');
 const count=(g.index?.count??g.attributes.position.count)/3;
 const q=Object.values(sig.allowed).find(x=>x.tri===count);need(q,'wrong admitted dial chart');
 const array=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:g.attributes.position.count},(_v,i)=>i);
 const got=await Promise.all([sum(g.attributes.position.array),sum(g.attributes.normal.array),sum(g.attributes.uv.array),sum(array)]);
 need(got.every((v,i)=>v===q[['position','normal','uv','index'][i]])&&imageBytes.byteLength===sig.size&&await sum(imageBytes)===sig.sha256,'chart texture signature changed');
 const uri=URL.createObjectURL(new Blob([imageBytes],{type:'image/webp'}));const im=new Image();
 try{im.src=uri;await im.decode();}finally{URL.revokeObjectURL(uri);}
 need(im.naturalWidth===512&&im.naturalHeight===512&&!claim.has(assembly)&&scope.parent===frame&&mesh.material===mat&&mesh.geometry===g,'asynchronous lease or size changed');
 const art=new T.Texture(im);art.name='Authored GWC_Dial_04 | precise .004 RGB chart';art.colorSpace=T.SRGBColorSpace;art.needsUpdate=true;
 const transform=new T.Matrix3().set(...sig.matrix.flat());
 const revised=mat.clone();revised.name='GL | Right gauge .004 | Authored dial RGB on stock alpha';
 const mapBody='vec4 atlasDial = texture2D(map, vMapUv);\n'+
 'vec3 sourceDial = texture2D(glDialSource, (glDialBinding * vec3(vMapUv,1.0)).xy).rgb;\n'+
 'diffuseColor *= vec4(sourceDial, atlasDial.a);';
 revised.onBeforeCompile=(s,d)=>{
  mat.onBeforeCompile(s,d);
  need(s.fragmentShader.includes('#include <map_fragment>'),'map fragment source changed');
  s.uniforms.glDialSource={value:art};s.uniforms.glDialBinding={value:transform};
  s.fragmentShader='uniform sampler2D glDialSource;\nuniform mat3 glDialBinding;\n'+s.fragmentShader.replace('#include <map_fragment>',mapBody);
 };
 revised.customProgramCacheKey=()=>mat.customProgramCacheKey()+':gl-right-n657-authored-rgb-r1';
 claim.add(assembly);let on=false,disposed=false;
 function set(active){
  need(!disposed&&typeof active==='boolean'&&mesh.material===(on?revised:mat),'lease changed; no shared write');
  if(active)need(mesh.geometry===g,'geometry changed since chart approval');
  if(on===active)return;
  mesh.material=active?revised:mat;on=active;
 }
 return Object.freeze({set,proof:{id:'n657',mode:count===33?'33T reviewed disk':'499T stock disk',paletteSource:sig.rightAuthFromProjectionSource2K,
  oldSourceTexelCenters:805,newChart:[512,512],registrationNativeTexels:q.maxSource2kTexelError,
  transferBytes:sig.size,geometryDelta:0,drawDelta:0,stockAlphaAndPBR:true,extraTextureVRAMRGBA8MipBytes:1398100},
  dispose(){if(disposed)return;set(false);disposed=true;claim.delete(assembly);revised.dispose();art.dispose();}});
}
