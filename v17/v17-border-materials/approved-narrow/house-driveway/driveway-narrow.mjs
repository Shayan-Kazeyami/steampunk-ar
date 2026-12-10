/* Detached, opt-in, camera-free Driveway perimeter material trial. Not signed-print UV parity. */
const PINS={"n18766":{"mesh":"m3457","name":"DW | Four full perimeter rail runs | Left","pose":{"translation":[-0.4839491844177246,-2.6995519419870107e-06,0.026600496843457222],"rotation":[0,0,0.7071068286895752,0.7071068286895752],"scale":[0.4242806136608124,1,1]},"vertices":45,"position":"26f9f977dcea8f50000e6c8d441c6885ee0aea29b16a7a61a192492eb281b234","normal":"cecf9f786677d4d87cd9893d4d67ebc97c1ce6cf18c29d7ade55cd04e480a5f2","uv":"85a66f5ebbef5fb35d872b3fbb00ad3ccd2e31a8509e2f2f16c8e406c3d3d2c4","index":"481899828c0a73c931ff17d2138f564f9324b8c9f22ba55f1c5e8637a1a7e56c"},"n18767":{"mesh":"m3458","name":"DW | Four full perimeter rail runs | Right","pose":{"translation":[0.48396047949790955,0.021651653572916985,0.026600496843457222],"rotation":[0,0,-0.7071068286895752,0.7071068286895752],"scale":[0.37919604778289795,1,1]},"vertices":46,"position":"01e5b01614ba4be87a15623fc6e42ba285022e8cb8e26711c7cca536afa1f0d1","normal":"816eddb16496580006ffd56238d77fa915e437b836fed312a1c9fa499c27234c","uv":"9fbcc10cfe4ad1952d3fc489f43e5ca03f0cc5f4ed286d06adbd689b26222e9e","index":"bed43a2be2cc50c6a8e83dde9234c94631fd27ccc5cfa4298580248096836c05"},"n18768":{"mesh":"m3459","name":"DW | Four full perimeter rail runs | Sloped","pose":{"translation":[0.007473974954336882,-0.17756760120391846,0.026600496843457222],"rotation":[0,0,-0.9996325373649597,0.027110079303383827],"scale":[1.017702579498291,1,1]},"vertices":46,"position":"e1358774e43c05ce1c84368e9500f0dbf7271728bbcb183b54e0bcb9bcbf6395","normal":"642c9cba3e674abaab359a9c2c90a98064b76c47ee3dd821addc1924c0b58705","uv":"dec7df3c746455c4913ef05045acd03b493fd92c91bbf7bcea2ff971327a1e52","index":"8617c24cefedc4982da3b7454064f9141593ae075e27193fe8d07ad16583b730"},"n18769":{"mesh":"m3460","name":"DW | Four full perimeter rail runs | Upper","pose":{"translation":[0,0.20512698590755463,0.026600496843457222],"rotation":[0,0,0,1],"scale":[1,1,1]},"vertices":45,"position":"7ec2d33c5a9449f26dc740aac2362e6904f6ae3eb33e57c7326a80c872764bd8","normal":"cecf9f786677d4d87cd9893d4d67ebc97c1ce6cf18c29d7ade55cd04e480a5f2","uv":"fdd7b4bfbad606077153bd902c9d3da4690374f21d7e329b8301adccf342e18f","index":"481899828c0a73c931ff17d2138f564f9324b8c9f22ba55f1c5e8637a1a7e56c"}};
const SOURCE='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const BANK='798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89';
const TILES={
 'narrow-middle-tile/albedo.webp':[278780,'d969cc70e1f186bfa5a0fbf82a2ada1017bab6b2f227a0c342a05d77f075abf5'],
 'narrow-middle-tile/normal.webp':[257556,'e83bd39679b1c694f10e1d52671c9a2de9932ec283d4409941ec7fcdf971b5d3'],
 'narrow-middle-tile/roughness.webp':[156584,'ebce11f7f685d42ca91ac1a04a13550f6310de26ebc58a7c4be589dfb71fcea3'],
 'narrow-rim-tile/base.webp':[340226,'80f5db8a13d6b8042f60eb91d0c1d36e4ae0a59915942797780d06be248c309e'],
 'narrow-rim-tile/normal.webp':[363820,'bc1a7d81c5da6e37b744f70122f9e3d892b033744b64fd676f49e65534b03964'],
 'narrow-rim-tile/rm.webp':[94150,'b388d5a40a8c95fff2f48d2d92635b1ab0d7fcf0d53ebe9a20271b7832a55cb8']};
const OWNER=Symbol.for('steampunk.drivewayBorderMaterial.trial-1');
const DARK_REPEAT=6.477, BRONZE_REPEAT=1.043;
const need=(ok,message)=>{if(!ok)throw Error('Driveway Narrow border match: '+message);};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const near=(a,b)=>a?.length===b.length&&b.every((v,i)=>Math.abs(a[i]-v)<1e-7);
const role=t=>t>=16&&t<20?1:t<4||t>=32?2:0;
export async function stageDrivewayPerimeterTrial({T,assembly,manifest,sceneSHA,banks,wallId,cameraOff,assetsURL,signal,stillCurrent=()=>true}={}){
 const root=assembly?.anchor, wall=manifest?.walls?.driveway;
 need(!!root&&T?.REVISION==='158'&&wallId==='driveway'&&assembly.stats?.wallId==='driveway'&&cameraOff===true&&sceneSHA===SOURCE&&banks?.fallback===BANK&&stillCurrent()&&!signal?.aborted&&!root[OWNER],'wrong signed camera-free scene, or already leased');
 need(typeof assetsURL==='string'&&assetsURL.endsWith('/')&&new URL(assetsURL).origin===location.origin,'expected same-origin shared tile directory');
 const mounts=[];
 for(const [id,pin] of Object.entries(PINS)){
  const row=wall.objects.find(x=>x.id===id), n=assembly.nodes.get(id), m=n?.children?.[0];
  const asset=manifest.assets[pin.mesh], donor=assembly.resolvePrimitive(pin.mesh,0,195);
  need(row?.mesh===pin.mesh&&row.name===pin.name&&row.parent==='n18656'&&n?.parent===assembly.nodes.get('n18656')&&n.name===pin.name&&
    near(row.pose.translation,pin.pose.translation)&&near(row.pose.rotation,pin.pose.rotation)&&near(row.pose.scale,pin.pose.scale)&&
    near(n.position.toArray(),pin.pose.translation)&&near(n.quaternion.toArray(),pin.pose.rotation)&&near(n.scale.toArray(),pin.pose.scale)&&
    asset?.bank==='fallback'&&asset.sourceMeshIndex===Number(pin.mesh.slice(1))&&asset.primitives?.length===1&&asset.primitives[0].material===195&&
    n.children.length===1&&m?.isMesh&&m.visible&&!m.isInstancedMesh&&!m.isSkinnedMesh,'exact owner/pose changed '+id);
  const {geometry:g,material:s}=m;
  need(g===donor?.geometry&&s===donor?.material&&s?.name==='V15 | Perimeter Dark Metal'&&!s.map&&!s.transparent&&
    g?.index?.count===108&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.hasAttribute('tangent'),
    'geometry or shared slot changed '+id);
  for(const k of ['position','normal','uv']){
   const a=g.getAttribute(k);
   need(a&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.array instanceof Float32Array&&a.count===pin.vertices&&await sha(a.array)===pin[k],'attribute bytes changed '+id+'/'+k);
  }
  const source=g.index.array;
  need(await sha(Uint32Array.from(source))===pin.index,'triangle ordinals changed '+id);
  const sets=[new Set(),new Set(),new Set()], ix=[[],[],[]];
  for(let j=0;j<source.length;j++){
   const p=role(Math.floor(j/3));
   sets[p].add(source[j]);ix[p].push(source[j]);
  }
  need(near(ix.map(a=>a.length),[72,12,24])&&new Set(sets.flatMap(x=>Array.from(x))).size===sets.reduce((n,s)=>n+s.size,0),'face sets overlap '+id);
  const attr=g.getAttribute('position'), outUv=g.getAttribute('uv').array.slice();
  for(let r=1;r<=2;r++){
   const scale=r===1?DARK_REPEAT:BRONZE_REPEAT;
   for(const i of sets[r]){
    outUv[2*i]=scale*attr.getX(i)*pin.pose.scale[0];
    outUv[2*i+1]=1+scale*attr.getY(i)*pin.pose.scale[1];
   }
   for(let k=0;k<ix[r].length;k+=3){
    const [a,b,c]=ix[r].slice(k,k+3).map(i=>2*i);
    const area=(outUv[b]-outUv[a])*(outUv[c+1]-outUv[a+1])-(outUv[b+1]-outUv[a+1])*(outUv[c]-outUv[a]);
    need(Number.isFinite(area)&&Math.abs(area)>1e-8,'projected UV triangle collapsed '+id);
   }
  }
  mounts.push({n,m,g,s,outUv,ix,expectedPose:pin.pose});
 }
 const intact=(v=false)=>mounts.every(o=>o.m.parent===o.n&&o.m.geometry===(v?o.next:o.g)&&o.m.material===(v?o.mats:o.s)&&
   o.n.parent===assembly.nodes.get('n18656')&&near(o.n.position.toArray(),o.expectedPose.translation)&&near(o.n.quaternion.toArray(),o.expectedPose.rotation)&&near(o.n.scale.toArray(),o.expectedPose.scale));
 const clean=t=>{t.dispose();t.image?.close?.();};
 const tiles=await Promise.allSettled(Object.entries(TILES).map(async ([p,[n,hash]])=>{
   const response=await fetch(new URL(p,assetsURL),{signal,cache:'force-cache',redirect:'error'});
   need(response.ok&&/^image\/webp\b/i.test(response.headers.get('content-type')||''),'texture response '+p);
   const body=await response.arrayBuffer();
   need(body.byteLength===n&&await sha(body)===hash,'texture bytes changed '+p);
   const blob=new Blob([body],{type:'image/webp'});
   let tex;
   if(typeof createImageBitmap==='function'){
    tex=new T.Texture(await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'}));
   }else{
    const blobURL=URL.createObjectURL(blob);
    try{tex=await new T.TextureLoader().loadAsync(blobURL);}finally{URL.revokeObjectURL(blobURL);}
   }
   if(tex.image?.width!==512||tex.image?.height!==512){clean(tex);throw Error('Driveway trial tile dimensions '+p);}
   tex.name=p;tex.colorSpace=/\/(?:albedo|base)\.webp$/.test(p)?T.SRGBColorSpace:T.NoColorSpace;
   tex.channel=0;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
   return tex;
 }));
 const tex=tiles.filter(r=>r.status==='fulfilled').map(r=>r.value), failed=tiles.find(r=>r.status==='rejected');
 if(failed||!intact()||root[OWNER]||signal?.aborted||!stillCurrent()){
   tex.forEach(clean);
   throw failed?.reason??Error('Driveway Narrow border match: scene changed while loading textures');
 }
 const [base,dn,rough,bronze,bn,rm]=tex;
 const side=mounts[0].s.side, intensity=mounts[0].s.envMapIntensity;
 const dark=new T.MeshPhysicalMaterial({name:'DW trial | V80 Dark Metal Marked',side,map:base,normalMap:dn,roughnessMap:rough,roughness:1,metalness:.85,ior:1.45,specularIntensity:.20,envMapIntensity:intensity});
 const rim=new T.MeshStandardMaterial({name:'DW trial | V80 Bronze Rugged Cast repeat',side,map:bronze,normalMap:bn,roughnessMap:rm,metalnessMap:rm,roughness:1,metalness:1,envMapIntensity:intensity});
 for(const m of [dark,rim]){m.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);m.normalScale.set(1,-1);}
 for(const o of mounts){
  const geom=o.g.clone();geom.setAttribute('uv',new T.BufferAttribute(o.outUv,2));
  geom.setIndex(new T.BufferAttribute(new o.g.index.array.constructor(o.ix.flat()),1));
  for(let i=0,start=0;i<3;start+=o.ix[i++].length)geom.addGroup(start,o.ix[i].length,i);
  o.next=geom;o.mats=[o.s,dark,rim];
 }
 const lease={};root[OWNER]=lease;
 let on=false,closed=false;
 const set=next=>{
   need(!closed&&typeof next==='boolean'&&root[OWNER]===lease&&intact(on),'preview lease changed');
   if(next===on)return;
   if(next)need(!signal?.aborted&&stillCurrent(),'scene deactivated');
   for(const o of mounts){o.m.geometry=next?o.next:o.g;o.m.material=next?o.mats:o.s;}
   on=next;
 };
 return {set,report:()=>({on,rails:4,centerTriangles:16,bronzeRimTriangles:32,stockRecessAndReturnTriangles:96,
  triangleDelta:0,objectDelta:0,drawDelta:on?8:0,authoredSourceTiles:true,authoredDrivewayUV:false,
  materialMapImages:6,encodedSharedTileBytes:1491116,centerRepeatsPerWallUnit:DARK_REPEAT,rimRepeatsPerWallUnit:BRONZE_REPEAT,
  cornerSurroundsTouched:0,arHoldoutTouched:0}),
  dispose(){if(closed)return;set(false);closed=true;delete root[OWNER];
   for(const o of mounts)o.next.dispose();dark.dispose();rim.dispose();tex.forEach(clean);
  }
 };
}
