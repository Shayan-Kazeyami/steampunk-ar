const PIN={"source":"73040d6598f7a0320342899207eb4554ad21f51b6a82d91f47a5acf748bc7112","scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","bank":"ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052","prims":[[9308,9309,9310],[9310,9309,9311]],"rows":[8757,8758],"vertices":{"9308":[0.965,0.11],"9309":[0.965,0.89],"9310":[0.035,0.11],"9311":[0.035,0.89]},"maps":{"BaseColor":["920da4a5c1fa40ae155ce89821eaac2368f48d8712c80fe278a413065aa6d4e6.webp",47680],"Roughness":["019784e2b738f6f9eb046b6b4b9b4da3c20b5576a498273d70532057e226611d.webp",33984],"Normal":["e7dabaea1f470be5c3c4049682455932b73e715277f7c8dde4b7f4b5fda880b4.webp",73750]},"geo":{"position":["Float32Array",26263,"cf3b0746766a4736d91830b32da583dd2aeb58c6633b27490d0d8311135ce9ec"],"normal":["Float32Array",26263,"0594e60a32dbd6d625fc4caa04b9234de6dc6346791a21c0476d9deacd0e9f6e"],"uv":["Float32Array",26263,"bced5dd9ed0493d89d25ff8de510558ce5231d5319f002e99cd37103f6585a1d"],"uv1":["Float32Array",26263,"9731414f3bcf20ee69b7164cbaef8dd750f94c0fe4d2598cd41316743d10effe"],"index":["Uint16Array",96063,"e59b7b764d83a4690ca90c21af892be40eeca02d5c0026ce2a0022dd307195d8"]},"pose":[0.48537422285483695,0.001980982633707168,-7.632891388571628e-11,0,2.490361886071523e-10,-4.187618581990949e-08,0.49679404497146445,0,0.001980982390441696,-0.485374163250687,-4.09145644591581e-08,0,-0.00071966607356444,1.4861273407936095,0.17889641225337982,1]};
const claim=new WeakSet();
const ok=(v,s)=>{if(!v)throw Error('Garage Left exact brace face26: '+s);};
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
export async function prepareGLBraceFace26({T,assembly,manifest,banks,cameraOff,sceneSHA,variant,wallId,still,signal,base,redraw=()=>{}}){
 ok(cameraOff===true&&wallId==='garage-left'&&variant==='compact'&&sceneSHA===PIN.scene&&banks?.fallback?.sha256===PIN.bank&&T?.REVISION==='158'&&typeof still==='function'&&still(),'outside exact scope');
 const A=new URL(base,location.href);
 ok(A.origin===location.origin&&A.pathname.endsWith('/garage-left-brace-face26/')&&!A.search&&!A.hash,'not the verified same-origin artifact route');
 const carrier=assembly.nodes.get('n689'),root=assembly.nodes.get('n3960');
 const object=manifest.walls['garage-left'].objects.find(r=>r.id==='n689');
 const [mesh]=carrier?.children.filter(x=>x.isMesh)??[];
 const a=manifest.assets.m326;
 ok(root?.parent===assembly.anchor&&carrier?.parent===root&&object?.mesh==='m326'&&a?.primitives?.[0]?.material===27&&mesh?.geometry===assembly.resolvePrimitive('m326',0,27).geometry&&
    mesh.material?.name==='Unified source PBR atlas.003'&&mesh.material.alphaTest===.25&&mesh.material.map?.image?.width===1536&&!claim.has(carrier),'not the authored brace receiver');
 let oldGeo=mesh.geometry,oldMat=mesh.material,gg=null,bmat=null, m=null,images=[];
 assembly.anchor.updateMatrixWorld(true);
 ok(PIN.pose.every((v,i)=>Math.abs(v-carrier.matrixWorld.elements[i])<1e-8),'source pose changed');
 await Promise.all(Object.entries(PIN.geo).map(async([k,v])=>{
  const gt=k==='index'?oldGeo.index:oldGeo.attributes[k];
  ok(gt?.array?.constructor.name===v[0]&&gt.count===v[1]&&await hex(gt.array)===v[2],'unchanged bound source geometry '+k);
 }));
 signal?.throwIfAborted();ok(still()&&!claim.has(carrier),'stale or already occupied');claim.add(carrier);
 function release(){
  if(gg){
   // The native slot uses the same already-hydrated P/N/UV attributes; do not evict their VBOs.
   for(const k of Object.keys(oldGeo.attributes))gg.deleteAttribute(k);
   gg.dispose();gg=null;
  }
  bmat?.dispose();for(const x of images){x.dispose();x.image.close?.();}claim.delete(carrier);
 }
 try{
  const base=oldGeo.index.array,next=new base.constructor(base.length);let n=0;
  const excluded=new Set(PIN.rows);
  for(let i=0;i<base.length;i+=3)if(!excluded.has(i/3)){next.set(base.subarray(i,i+3),n);n+=3;}
  ok(n===base.length-6,'surgical two-face split');
  PIN.rows.forEach((r,i)=>{ok(PIN.prims[i].every((q,j)=>base[r*3+j]===q),'signed triangle IDs changed');next.set(PIN.prims[i],n+i*3);});
  gg=new T.BufferGeometry();
  for(const [k,v]of Object.entries(oldGeo.attributes))gg.setAttribute(k,v);
  ok(!gg.attributes.uv2,'do not replace an existing UV chart');
  const uv=new Float32Array(oldGeo.attributes.position.count*2);
  for(const [i,q]of Object.entries(PIN.vertices))uv.set(q,Number(i)*2);
  gg.setAttribute('uv2',new T.BufferAttribute(uv,2));gg.setIndex(new T.BufferAttribute(next,1));
  gg.addGroup(0,n,0);gg.addGroup(n,6,1);gg.computeBoundingBox();gg.computeBoundingSphere();
  const tx={};
  for(const [kind,[file,size]]of Object.entries(PIN.maps)){
   const r=await fetch(new URL(file,A),{cache:'force-cache',redirect:'error',signal});
   ok(r.ok&&/^image\/webp\b/.test(r.headers.get('content-type')||''),'verified source sampling not served');
   const ab=await r.arrayBuffer();ok(ab.byteLength===size&&await hex(ab)===file.slice(0,-5),'source sampling changed');
   const bitmap=await createImageBitmap(new Blob([ab],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
   const tex=new T.Texture(bitmap);images.push(tex);
   ok(bitmap.width===512&&bitmap.height===128,'native sampling size changed');
   tex.colorSpace=kind==='BaseColor'?T.SRGBColorSpace:T.NoColorSpace;tex.channel=2;tex.flipY=false;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
   tx[kind]=tex;signal?.throwIfAborted();ok(still(),'stale source resolution');
  }
  bmat=new T.MeshPhysicalMaterial({name:'Dark Metal Marked | V79 precise brace face26',side:oldMat.side,map:tx.BaseColor,roughnessMap:tx.Roughness,normalMap:tx.Normal,normalScale:new T.Vector2(1,1),metalness:.8500000238418579,roughness:1,ior:1.4500000476837158,specularIntensity:.2});
  m=[oldMat,bmat];ok(still()&&mesh.geometry===oldGeo&&mesh.material===oldMat,'conflicting receiver owner');
 }catch(e){release();throw e;}
 let on=false,dead=false;
 function set(v){
  ok(!dead&&(!v||still()),'ended lease');
  if(v)ok(mesh.geometry===(on?gg:oldGeo)&&mesh.material===(on?m:oldMat),'other writer');
  if(v||mesh.geometry===gg)mesh.geometry=v?gg:oldGeo;
  if(v||mesh.material===m)mesh.material=v?m:oldMat;
  on=Boolean(v);redraw();
 }
 const dispose=()=>{if(dead)return;set(false);dead=true;signal?.removeEventListener('abort',dispose);release();};
 signal?.addEventListener('abort',dispose,{once:true});if(signal?.aborted){dispose();signal.throwIfAborted();}
 return Object.freeze({set,dispose,report:()=>({on,source: 'V79 Plane.033 polygon 26',scope:'n689/m326:p0 indices 8757,8758 only',xyFitMaxMM:.00796599,unchangedTriangles:32021,additionalMainDraws:1,addedTextureBytes:Object.values(PIN.maps).reduce((x,v)=>x+v[1],0),noPaneMaterialOrPoseChanges:true})});
}
