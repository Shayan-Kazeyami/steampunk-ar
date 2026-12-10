const TEAM_TILES=Object.freeze({
 'narrow-middle-tile/albedo.webp':[278780,'d969cc70e1f186bfa5a0fbf82a2ada1017bab6b2f227a0c342a05d77f075abf5'],
 'narrow-middle-tile/normal.webp':[257556,'e83bd39679b1c694f10e1d52671c9a2de9932ec283d4409941ec7fcdf971b5d3'],
 'narrow-middle-tile/roughness.webp':[156584,'ebce11f7f685d42ca91ac1a04a13550f6310de26ebc58a7c4be589dfb71fcea3'],
 'narrow-rim-tile/base.webp':[340226,'80f5db8a13d6b8042f60eb91d0c1d36e4ae0a59915942797780d06be248c309e'],
 'narrow-rim-tile/normal.webp':[363820,'bc1a7d81c5da6e37b744f70122f9e3d892b033744b64fd676f49e65534b03964'],
 'narrow-rim-tile/rm.webp':[94150,'b388d5a40a8c95fff2f48d2d92635b1ab0d7fcf0d53ebe9a20271b7832a55cb8'],
});

/** One verified material pair for exact Narrow colors/samplers. Channel 0;
 * downstream projection/geometry decisions are deliberately separate. */
export async function loadNarrowBorderDonors({T,assetRoot,signal}){
 const base=new URL(assetRoot,import.meta.url);
 if(base.origin!==new URL(import.meta.url).origin||!base.pathname.endsWith('/'))throw Error('Expected V17 same-origin base directory');
 const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
 const result=await Promise.allSettled(Object.entries(TEAM_TILES).map(async ([name,[size,digest]])=>{
  const r=await fetch(new URL(name,base),{signal,cache:'force-cache',redirect:'error'});
  if(!r.ok)throw Error('Missing donor '+name);
  const b=await r.arrayBuffer();
  if(b.byteLength!==size||await hex(b)!==digest)throw Error('Donor fingerprint changed '+name);
  const pic=await createImageBitmap(new Blob([b],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
  if(pic.width!==512||pic.height!==512){pic.close();throw Error('Invalid donor dimensions '+name);}
  const t=new T.Texture(pic);t.channel=0;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.colorSpace=name.endsWith('/albedo.webp')||name.endsWith('/base.webp')?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return [name,t];
 }));
 const maps=Object.fromEntries(result.filter(x=>x.status==='fulfilled').map(x=>x.value));
 const free=()=>Object.values(maps).forEach(t=>{t.dispose();t.image.close();});
 const err=result.find(x=>x.status==='rejected');if(err){free();throw err.reason;}
 const dark=new T.MeshPhysicalMaterial({metalness:.85,roughness:1,ior:1.45,specularIntensity:.2,map:maps['narrow-middle-tile/albedo.webp'],normalMap:maps['narrow-middle-tile/normal.webp'],roughnessMap:maps['narrow-middle-tile/roughness.webp']});
 const bronze=new T.MeshStandardMaterial({metalness:1,roughness:1,map:maps['narrow-rim-tile/base.webp'],normalMap:maps['narrow-rim-tile/normal.webp'],roughnessMap:maps['narrow-rim-tile/rm.webp'],metalnessMap:maps['narrow-rim-tile/rm.webp']});
 for(const m of [dark,bronze]){m.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);m.normalScale.set(1,-1);}
 let done=false;return Object.freeze({dark,bronze,cornerMaps:{base:bronze.map,normal:bronze.normalMap,rm:bronze.roughnessMap},dispose(){if(done)return;done=true;dark.dispose();bronze.dispose();free();}});
}
