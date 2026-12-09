const ASSETS=Object.freeze({"base":{"sha":"80f5db8a13d6b8042f60eb91d0c1d36e4ae0a59915942797780d06be248c309e","bytes":340226},"normal":{"sha":"bc1a7d81c5da6e37b744f70122f9e3d892b033744b64fd676f49e65534b03964","bytes":363820},"rm":{"sha":"b388d5a40a8c95fff2f48d2d92635b1ab0d7fcf0d53ebe9a20271b7832a55cb8","bytes":94150}});
// Verified per-corner UV from V80 Boundary.093 native original, V flipped once for glTF.
const UV=new Float32Array([0.41445091366767883,0.02002614736557007,0.41445091366767883,0.9989515542984009,0.4154995083808899,1.0,0.4154995083808899,1.0,0.41445091366767883,0.9989515542984009,0.3431776463985443,1.0,0.41445091366767883,0.9989515542984009,0.3431776463985443,0.9989514350891113,0.3431776463985443,1.0,0.3431776463985443,1.0,0.3431776463985443,0.9989514350891113,0.28956079483032227,1.0,0.3431776463985443,0.9989514350891113,0.28956079483032227,0.9989514350891113,0.28956079483032227,1.0,0.28956079483032227,1.0,0.28956079483032227,0.9989514350891113,0.2172386795282364,1.0,0.28956079483032227,0.9989514350891113,0.21828727424144745,0.9989515542984009,0.2172386795282364,1.0,0.2172386795282364,1.0,0.21828727424144745,0.9989515542984009,0.2172386795282364,0.018977701663970947,0.21828727424144745,0.9989515542984009,0.21828727424144745,0.02002614736557007,0.2172386795282364,0.018977701663970947,0.2172386795282364,0.018977701663970947,0.21828727424144745,0.02002614736557007,0.28956079483032227,0.018977701663970947,0.21828727424144745,0.02002614736557007,0.28956079483032227,0.02002614736557007,0.28956079483032227,0.018977701663970947,0.28956079483032227,0.018977701663970947,0.28956079483032227,0.02002614736557007,0.3431776463985443,0.018977701663970947,0.28956079483032227,0.02002614736557007,0.3431776463985443,0.02002614736557007,0.3431776463985443,0.018977701663970947,0.3431776463985443,0.018977701663970947,0.3431776463985443,0.02002614736557007,0.4154995083808899,0.018977701663970947,0.3431776463985443,0.02002614736557007,0.41445091366767883,0.02002614736557007,0.4154995083808899,0.018977701663970947,0.41445091366767883,0.02002614736557007,0.4154995083808899,1.0,0.4154995083808899,0.018977701663970947,0.6222006678581238,0.14359581470489502,0.6758174896240234,0.14359581470489502,0.6758174896240234,0.1425473690032959,0.6758174896240234,0.1425473690032959,0.6758174896240234,0.14359581470489502,0.6863550543785095,0.1425473690032959,0.6758174896240234,0.14359581470489502,0.6853064298629761,0.14359581470489502,0.6863550543785095,0.1425473690032959,0.6863550543785095,0.1425473690032959,0.6853064298629761,0.14359581470489502,0.6863550543785095,1.0,0.6853064298629761,0.14359581470489502,0.6853064298629761,0.9989515542984009,0.6863550543785095,1.0,0.6863550543785095,1.0,0.6853064298629761,0.9989515542984009,0.6758174896240234,1.0,0.6853064298629761,0.9989515542984009,0.6758174896240234,0.9989515542984009,0.6758174896240234,1.0,0.6758174896240234,1.0,0.6758174896240234,0.9989515542984009,0.6222006678581238,1.0,0.6758174896240234,0.9989515542984009,0.6222006678581238,0.9989515542984009,0.6222006678581238,1.0,0.6222006678581238,1.0,0.6222006678581238,0.9989515542984009,0.6116631627082825,1.0,0.6222006678581238,0.9989515542984009,0.6127117276191711,0.9989515542984009,0.6116631627082825,1.0,0.6116631627082825,1.0,0.6127117276191711,0.9989515542984009,0.6116631627082825,0.1425473690032959,0.6127117276191711,0.9989515542984009,0.6127117276191711,0.14359581470489502,0.6116631627082825,0.1425473690032959,0.6116631627082825,0.1425473690032959,0.6127117276191711,0.14359581470489502,0.6222006678581238,0.1425473690032959,0.6127117276191711,0.14359581470489502,0.6222006678581238,0.14359581470489502,0.6222006678581238,0.1425473690032959,0.6222006678581238,0.14359581470489502,0.6758174896240234,0.1425473690032959,0.6222006678581238,0.1425473690032959,0.2172386795282364,5.960464477539063e-08,0.13542789220809937,5.960464477539063e-08,0.13542789220809937,0.009488880634307861,0.13542789220809937,5.960464477539063e-08,0.08181104809045792,5.960464477539063e-08,0.13542789220809937,0.009488880634307861,0.13542789220809937,0.009488880634307861,0.08181104809045792,5.960464477539063e-08,0.08181104809045792,0.009488880634307861,0.08181104809045792,0.009488880634307861,0.08181104809045792,5.960464477539063e-08,0.009488919749855995,0.009488880634307861,0.08181104809045792,5.960464477539063e-08,0.0,5.960464477539063e-08,0.009488919749855995,0.009488880634307861,0.009488919749855995,0.009488880634307861,0.0,5.960464477539063e-08,0.009488919749855995,0.9905112385749817,0.0,5.960464477539063e-08,0.0,1.0,0.009488919749855995,0.9905112385749817,0.009488919749855995,0.9905112385749817,0.0,1.0,0.08181104809045792,0.9905112385749817,0.0,1.0,0.08181104809045792,1.0,0.08181104809045792,0.9905112385749817,0.08181104809045792,1.0,0.13542789220809937,1.0,0.08181104809045792,0.9905112385749817,0.08181104809045792,0.9905112385749817,0.13542789220809937,1.0,0.13542789220809937,0.9905112385749817,0.13542789220809937,0.9905112385749817,0.13542789220809937,1.0,0.20774975419044495,0.9905112385749817,0.13542789220809937,1.0,0.2172386795282364,1.0,0.20774975419044495,0.9905112385749817,0.20774975419044495,0.9905112385749817,0.2172386795282364,1.0,0.20774975419044495,0.009488880634307861,0.2172386795282364,1.0,0.2172386795282364,5.960464477539063e-08,0.20774975419044495,0.009488880634307861,0.2172386795282364,5.960464477539063e-08,0.13542789220809937,0.009488880634307861,0.20774975419044495,0.009488880634307861,0.7589496970176697,1.0,0.7589496970176697,0.14464426040649414,0.7494608163833618,0.154133141040802,0.7589496970176697,0.14464426040649414,0.7494608163833618,0.14464426040649414,0.7494608163833618,0.154133141040802,0.7494608163833618,0.154133141040802,0.7494608163833618,0.14464426040649414,0.6958439350128174,0.154133141040802,0.7494608163833618,0.14464426040649414,0.6958439350128174,0.14464426040649414,0.6958439350128174,0.154133141040802,0.6958439350128174,0.14464426040649414,0.6863550543785095,0.14464426040649414,0.6958439350128174,0.154133141040802,0.6958439350128174,0.154133141040802,0.6863550543785095,0.14464426040649414,0.6958439350128174,0.9905110597610474,0.6863550543785095,0.14464426040649414,0.6863550543785095,1.0,0.6958439350128174,0.9905110597610474,0.6863550543785095,1.0,0.6958439350128174,1.0,0.6958439350128174,0.9905110597610474,0.6958439350128174,1.0,0.7494608163833618,1.0,0.6958439350128174,0.9905110597610474,0.6958439350128174,0.9905110597610474,0.7494608163833618,1.0,0.7494608163833618,0.9905110597610474,0.7494608163833618,1.0,0.7589496970176697,1.0,0.7494608163833618,0.9905110597610474,0.7589496970176697,1.0,0.7494608163833618,0.154133141040802,0.7494608163833618,0.9905110597610474]);
const POLICY=Object.freeze({
 scene:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
 bank:'0a82e64159de77b227a02c836de0f053367ee05e8a1c6a385574676c35fa1530',

 attr:{
  position:'6b553d0df720357f60d85a6d17432bf4676dce84293c8643e6602bc87a0217a7',
  normal:'6e4ca0b5107941d6e3558fd25b75f03f8c2669a3731ad9325d8c3feacd2ee767',
  uv:'3caea31a038213d957240792a85c3529d09523e8de8d491bbea05f2ad1449dd4'},
 index:['69f6f3ac4008263ab2ed9c8d1d07def2219aa8fe4d92b414484f6be0074c4a4d','e911d76276327d122c1548465fda8f9dbd0ac96ad0c3dca2d382acac75ba9c26'],
});
const OWNER=Symbol.for('steampunk.narrow.authoredTileRimV1');
const TO_BE_CENTER=16;
const need=(ok,msg)=>{if(!ok)throw Error('Narrow print border: '+msg);};
const sha=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(v=>v.toString(16).padStart(2,'0')).join('');
const eq=(a,b)=>a?.length===b?.length&&a?.every((x,i)=>Math.abs(x-b[i])<1e-10);
export async function stageNarrowExactFrontRim({T,assembly,manifest,sceneSHA,banks,wallId,cameraOff,assetsURL}={}){
 need(typeof assetsURL==='string'&&new URL(assetsURL).origin===location.origin,'require matching tile source origin');
 need(T?.REVISION==='158'&&wallId==='narrow'&&cameraOff===true&&sceneSHA===POLICY.scene&&banks?.fallback===POLICY.bank,'wrong preview or source pin');
 const original=manifest?.walls?.narrow?.objects.find(o=>o.id==='n4163');
 const asset=manifest?.assets?.[original?.mesh];
 need(original?.name==='assembly_07_Boundary.093'&&original.mesh==='m552'&&asset?.bank==='fallback'&&asset?.sourceMeshIndex===552&&
  asset?.primitives?.[0]?.material===49&&asset.primitives[1]?.material===195,'wrong authored seat/mat');
 const root=assembly.anchor, node=assembly.nodes.get('n4163'), outer=assembly.nodes.get('n4136')?.children.find(o=>o.isMesh);
 need(!root[OWNER]&&node?.name==='assembly_07_Boundary.093','wrong or duplicate owner');
 const meshes=node.children.filter(o=>o.isMesh), [sides,front]=meshes;
 need(meshes.length===2&&meshes.every(o=>o.visible&&!o.isInstancedMesh),'wrong cylinder/nondrawable owner');
 node.updateWorldMatrix(true,true);
 need(eq(sides.matrixWorld.elements,front.matrixWorld.elements),'slot transforms differ');
 const og=meshes.map(o=>o.geometry), om=meshes.map(o=>o.material);
 need(om[0].name==='Baked_Bronze Rugged Cast Metal.001'&&om[0]===outer?.material&&om[0].map?.channel===0&&
   om[1].name==='V15 | Perimeter Dark Metal'&&!om[1].map,'wrong base or dark plate');
 need(og[0].index?.count===192&&og[1].index?.count===228&&og.every(g=>g.groups.length===0&&g.index.array.constructor===og[0].index.array.constructor),'index shape changed');
 for(let i=0;i<2;i++){
  for(const [k,hash] of Object.entries(POLICY.attr)){
   const a=og[i].attributes[k];need(a&&!a.isInterleavedBufferAttribute&&await sha(a.array)===hash,'chart or geometry changed '+k);
  }
  need(await sha(og[i].index.array)===POLICY.index[i],'exact triangle ordinals changed');
 }
 need(!root[OWNER]&&meshes.every((m,i)=>m.geometry===og[i]&&m.material===om[i]),'lease changed during check');

 const source=og[1].index.array, count=TO_BE_CENTER*3;
 need(UV.length===2*(source.length-count)&&UV.every(Number.isFinite),'chart extent mismatch');
 const max=source.length-count;const tileIndices=new Uint16Array(max), aPos=og[1].attributes.position.array,aNorm=og[1].attributes.normal.array;
 const p=[],n=[],uv=[],shared=new Map();
 for(let i=0;i<max;i++){
  const v=source[i+count],u=UV[i*2],w=UV[i*2+1],key=v+'/'+u+'/'+w;
  let ix=shared.get(key);
  if(ix===undefined){
   ix=shared.size;shared.set(key,ix);
   p.push(aPos[v*3],aPos[v*3+1],aPos[v*3+2]);n.push(aNorm[v*3],aNorm[v*3+1],aNorm[v*3+2]);uv.push(u,w);
  }
  tileIndices[i]=ix;
 }
 async function readTile(role){
  const cfg=ASSETS[role],url=new URL(role+'.webp',assetsURL);
  const r=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(7000)});
  need(r.ok&&/image\/webp/i.test(r.headers.get('content-type')||''),'tile '+role+' did not download');
  const raw=await r.arrayBuffer();need(raw.byteLength===cfg.bytes&&await sha(raw)===cfg.sha,'tile bytes changed '+role);
  const blob=new Blob([raw],{type:'image/webp'});
  let t;
  if(typeof createImageBitmap==='function'){
   const img=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
   t=new T.Texture(img);
  }else{
   const tmp=URL.createObjectURL(blob);
   try{t=await new T.TextureLoader().loadAsync(tmp);}finally{URL.revokeObjectURL(tmp);}
  }
  if(t.image.width!==512||t.image.height!==512){t.image?.close?.();t.dispose();throw Error('Narrow tile size changed');}
  t.name='V80 Narrow rim tile '+role;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;
  t.colorSpace=role==='base'?T.SRGBColorSpace:T.NoColorSpace;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
 }
 const cleanup=t=>{t.dispose();t.image?.close?.();};
 const ready=await Promise.allSettled(['base','normal','rm'].map(readTile));
 const bad=ready.find(x=>x.status==='rejected');
 if(bad){for(const x of ready)if(x.status==='fulfilled')cleanup(x.value);throw bad.reason;}
 const [base,normal,rm]=ready.map(r=>r.value), tex=[base,normal,rm];
 if(root[OWNER]||!meshes.every((m,i)=>m.geometry===og[i]&&m.material===om[i])){
  tex.forEach(cleanup);throw Error('Narrow tile rim receiver changed while textures loaded');
 }
 // Original V80 Blender HSV: hue .5, saturation 1, value .5, factor 1. All pixels
 // use a linear multiplier .5, not a display-space tint. IOR 1.5, no coat/displacement.
 const mat=new T.MeshStandardMaterial({name:'V80 Narrow | repeat Bronze Rugged Cast rim',map:base,normalMap:normal,
  metalnessMap:rm,roughnessMap:rm,metalness:1,roughness:1,side:om[0].side});
 mat.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);mat.normalScale.set(1,-1);
 const rem=new T.BufferGeometry();
 for(const [k,a] of Object.entries(og[1].attributes))rem.setAttribute(k,a);
 rem.setIndex(new T.BufferAttribute(source.slice(0,count),1));
 rem.boundingBox=og[1].boundingBox?.clone()??null;rem.boundingSphere=og[1].boundingSphere?.clone()??null;
 const gg=new T.BufferGeometry();
 gg.setAttribute('position',new T.Float32BufferAttribute(p,3));
 gg.setAttribute('normal',new T.Float32BufferAttribute(n,3));
 gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 gg.setIndex(new T.BufferAttribute(tileIndices,1));
 const rim=new T.Mesh(gg,mat);rim.name='n4163 | V80 exact repeat bronze on print rim';
 front.updateMatrix();rim.matrixAutoUpdate=false;rim.matrix.copy(front.matrix);
 rim.renderOrder=front.renderOrder;rim.castShadow=front.castShadow;rim.receiveShadow=front.receiveShadow;rim.frustumCulled=front.frustumCulled;
 const key={};root[OWNER]=key;
 let on=false,closed=false;
 const set=enabled=>{
  need(!closed&&typeof enabled==='boolean'&&root[OWNER]===key&&sides.material===om[0]&&sides.geometry===og[0]&&front.material===om[1]&&
    front.geometry===(on?rem:og[1])&&rim.parent===(on?node:null),'tile partition lease changed');
  if(enabled===on)return;
  if(enabled){front.geometry=rem;node.add(rim);}else{rim.removeFromParent();front.geometry=og[1];}
  on=enabled;
 };
 return {set,report(){return{on,frontRimTriangles:60,bronzeSidewallTriangles:64,darkDrawTriangles:on?16:76,tileMaterial:mat.name,authorUV:true,showNoAdditionalRepeats:true,drawDelta:on?1:0,triangleDelta:0,textureDelta:on?3:0};},
  dispose(){if(closed)return;set(false);closed=true;delete root[OWNER];gg.dispose();rem.dispose();mat.dispose();tex.forEach(cleanup);}
 };
}
