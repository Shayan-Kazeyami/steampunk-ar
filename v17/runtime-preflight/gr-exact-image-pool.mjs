/**
 * Garage Right compact preview pilot, byte-identical external image sources only.
 * Keep each GLTFLoader-created texture wrapper, sampler, UV channel, transform and material.
 * One owner for Bitmap/Texture.Source lifespan, shared across all protected banks in this wall.
 */
const knownBanks=Object.freeze({
 keeper:'c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5',
 fallback:'81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a',
 v07_sources:'6d4f767bf6d64efb841c0608d0556a4d990b4917856a2832b58177f9eb423df6'
});
const images=Object.freeze({
 '521919abdb36f332b7c6913d7eb764d7a013ef31ec6a92dc7789da0f6dfe0a27':869016,
 '1a60edd9ead388b1613a88a6535240c096851b441cfa9dbe5be0cd88d6f61862':777540,
 'f385d13a2bd665c0ad0027a50caf629b0823cb4131c4890f5ae4dc35aff05b5f':3502786
});
const uriPattern=/^\.\.\/blobs\/([a-f0-9]{64})\.webp$/;
const name='grExactApprovedImagePool';
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const fail=m=>{throw new Error('GR exact image pool: '+m);};
export function createGarageRightApprovedImagePool(T,wallId,banks){
 if(wallId!=='garage-right'||T.REVISION!=='158'||
    Object.entries(knownBanks).some(([k,d])=>banks.get(k)?.expectedSHA256!==d))return null;
 const cache=new Map(), owned=new WeakSet(), builds=new Set(), cancel=new AbortController();
 let closed=false;
 function load(uri,digest,nativeLoader){
  let task=cache.get(uri);
  if(task)return task;
  task=(async()=>{
   if(closed)fail('wall disposed');
   const r=await fetch(uri,{signal:cancel.signal,credentials:'same-origin'});
   if(!r.ok)fail('HTTP '+r.status);
   const bytes=await r.arrayBuffer();
   if(bytes.byteLength!==images[digest]||await hash(bytes)!==digest)fail('pinned image changed: '+digest);
   if(closed)fail('wall disposed');
   const objectURL=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
   try{
    const base=await new Promise((accept,reject)=>
      nativeLoader.load(objectURL,data=>{
       const t=nativeLoader.isImageBitmapLoader?new T.Texture(data):data;
       if(!t?.isTexture){reject(new Error('GR image decode did not return Texture'));return;}
       t.needsUpdate=true;accept(t);
      },undefined,reject));
    if(closed){base.source?.data?.close?.();base.dispose();fail('wall disposed during decode');}
    owned.add(base.source.data);builds.add(base);
    return base;
   }finally{URL.revokeObjectURL(objectURL);}
  })();
  cache.set(uri,task);
  return task;
 }
 function configure(parser){
  const original=parser.loadImageSource.bind(parser);
  return {name,beforeRoot(){
   parser.loadImageSource=function(sourceIndex,nativeLoader){
    const d=parser.json.images[sourceIndex],m=uriPattern.exec(d?.uri??'');
    if(!m||!Object.hasOwn(images,m[1])||d.bufferView!==undefined||
      !nativeLoader||(nativeLoader.isImageBitmapLoader!==true&&nativeLoader.constructor!==T.TextureLoader))
      return original(sourceIndex,nativeLoader);
    const u=new URL(d.uri,parser.options.path);
    if(u.origin!==location.origin||!u.pathname.endsWith('/bank-pack/blobs/'+m[1]+'.webp'))
      return original(sourceIndex,nativeLoader);
    return load(u.href,m[1],nativeLoader).then(base=>{
     const map=base.clone();map.userData.mimeType=d.mimeType||'image/webp';return map;
    });
   };
  }};
 }
 return {
  owns:data=>Boolean(data&&typeof data==='object'&&owned.has(data)),
  parse(loader,raw,path){
   loader.register(configure);
   try{return loader.parseAsync(raw,path);}
   finally{loader.unregister(configure);}
  },
  dispose(){
   if(closed)return;closed=true;cancel.abort();
   for(const base of builds){base.source?.data?.close?.();base.dispose();}
   builds.clear();cache.clear();
  }
 };
}
