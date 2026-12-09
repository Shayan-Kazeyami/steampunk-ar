const pins=Object.freeze({
 scene:'0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1',
 keeper:'e57c15f8cde9c9131d242c41cf1d11f9167416fee925a52e60554cf574820eae',
 fallback:'fb57505e74d431f49d51b31b80c5f5f3d6d1cd3e949477bedbbbaa52e5c20702',
 stockMap:'514be2b99b86705044dc7d65eeb9a896dca5ee42dd0c5c0f6e264d5fdf619b86',
 charts:'5be35ea3cd624e5f7dbf449b04d10ca140ec887a5a0a370c7cb322f53b3e373d',position:'022b35d925b2713457af0bab188df6d310d808463896deffafb7267912969876',normal:'69cd50ca7af3769e0365ec37f8ca20afd35da52185fd321556df44ff3bba5500',uv:'a326878457073e0b5fc52c3962c8694a07e3c180c463684c88a989ef4982c9fd',index:'7c5f94ef21e1ae56af952789573b0eb12598d418fecfac5dc66fa6eba5c98522',
 assets:[
 ['old-chamber-base.webp','bfc2632953d2efc974ba93d1a3da05aca418693c4b7c636de65b96bd3f08da28',228798,1024],
 ['old-chamber-normal.webp','941f190cb839e8eab936ef30185a36c8d08bbbe2e8a57cab8ead86f3f9feca27',12698,1024],
 ['old-chamber-rm.webp','a73645ccbaf5fc24cfe8d1de3a03d426ddb2f7e1c987221b1a977157e262b78f',248796,768]
 ]});
const posNames=['060','061','062','063','067'];
const names=posNames.map(s=>'capture_pipe_chamber_small_metal.'+s+' | approved keeper');
const ids=[5107,5108,5109,5110,5111].map(x=>'n'+x+'/keeper-mesh');
const sym=Symbol.for('steampunk.house-archived-chamber-finishes');
const e=(v,m)=>{if(!v)throw Error('House bronze chambers: '+m);};
const sha=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(n=>n.toString(16).padStart(2,'0')).join('');
const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const typed=a=>a?.isBufferAttribute&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array;
function chartGeom(T,g,out){const i=g.index.array;const p=g.attributes.position.array,n=g.attributes.normal.array;
 const pos=[],nor=[],uv=[],ind=[];const remap=new Map();
 for(let q=0;q<i.length;q++){
  const v=i[q],u=out[2*q],w=out[2*q+1]; const k=[v,u,w].join('/');
  if(!remap.has(k)){remap.set(k,remap.size);pos.push(...p.subarray(3*v,3*v+3));nor.push(...n.subarray(3*v,3*v+3));uv.push(u,w);}
  ind.push(remap.get(k));
 }
 e(remap.size===1041,'archived chart corner counts changed');const o=new T.BufferGeometry();Object.assign(o.userData,g.userData);
 o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.setIndex(new T.BufferAttribute(new Uint16Array(ind),1));
 if(g.boundingBox)o.boundingBox=g.boundingBox.clone();if(g.boundingSphere)o.boundingSphere=g.boundingSphere.clone();
 e(i.every((v,j)=>{const w=ind[j];return exact(p.subarray(3*v,3*v+3),pos.slice(3*w,3*w+3))&&exact(n.subarray(3*v,3*v+3),nor.slice(3*w,3*w+3));}),'corner position/normal modification');
 return o;
}
export async function prepareHouseChamberBronze({T,assembly,sceneSHA,banks,wallId,cameraOff,liveCheck=()=>true,signal}={}){
 e(T?.REVISION==='158'&&wallId==='house'&&cameraOff===true&&liveCheck()&&sceneSHA===pins.scene&&
   banks?.keeper?.sha256===pins.keeper&&banks?.fallback?.sha256===pins.fallback,'exact House pins changed');
 const root=assembly.anchor;e(!root[sym],'already mounted');
 const own=ids.map((id,j)=>{
  const a=assembly.nodes.get(id);const g=a?.children.filter(o=>o.isMesh);
  e(a?.name===names[j]&&g?.length===1&&a.parent===assembly.nodes.get(id.split('/')[0]),'keeper receiver changed '+id);
  const o=g[0],mat=o.material,p=o.geometry;
  e(o.visible&&!o.isInstancedMesh&&mat.name==='modular_pipes_pvc'&&mat.map?.name===pins.stockMap&&mat.map.channel===0&&
    !p.groups.length&&p.index.count===3456&&Object.keys(p.attributes).sort().join('/')==='normal/position/uv'&&
    Object.values(p.attributes).every(typed)&&p.attributes.position.count===749,'stock submesh changed '+id);
  return {a,o,p,mat,matrix:o.matrix.clone(),lease:null};
 });
 e(own.every(x=>x.mat===own[0].mat),'not one stock material');
 const g=own[0].p;
 for(const k of ['position','normal','uv','index']){
  const a=k==='index'?g.index:g.attributes[k], z=k==='index'?Uint32Array.from(a.array):a.array;
  e(await sha(z)===pins[k],'geometry changed '+k);
  e(own.every(x=>exact((k==='index'?x.p.index:x.p.attributes[k]).array,a.array)),'linked peer geometry changed '+k);
 }
 const fetchPin=async (file,hash,len)=>{
  const u=new URL(file,import.meta.url); e(u.origin===location.origin,'archive is not local');
  const x=await fetch(u,{signal,cache:'default'});e(x.ok,'archive load failed '+file); const b=await x.arrayBuffer();
  e(b.byteLength===len&&await sha(b)===hash,'archive bytes changed '+file);return b;
 };
 const [chart,...imgs]=await Promise.all([fetchPin('chamber-chart.bin',pins.charts,138240),...pins.assets.map(([f,h,l])=>fetchPin(f,h,l))]);
 const t=[],mb=[];let mat,active=false,closed=false;
 function stable(){e(liveCheck()&&!root[sym]&&own.every(x=>x.o.geometry===x.p&&x.o.material===x.mat&&x.o.matrix.equals(x.matrix)&&x.o.parent===x.a),'lease changed');}
 try{
  const packed=new Float32Array(chart);e(packed.every(x=>Number.isFinite(x)&&x>=0&&x<=1),'invalid UV chart');
  for(let i=0;i<own.length;i++)own[i].lease=chartGeom(T,own[i].p,packed.subarray(i*6912,(i+1)*6912));
  for(let i=0;i<imgs.length;i++){
   const bitmap=await createImageBitmap(new Blob([imgs[i]],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
   mb.push(bitmap); e(bitmap.width===pins.assets[i][3]&&bitmap.height===bitmap.width,'archive texture dimensions changed');
   const x=new T.Texture(bitmap);x.name=pins.assets[i][1];x.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;
   x.flipY=false;x.wrapS=x.wrapT=T.RepeatWrapping;x.magFilter=T.LinearFilter;x.minFilter=T.LinearMipmapLinearFilter;
   x.generateMipmaps=true;x.channel=0;x.needsUpdate=true;t.push(x);
  }
  mat=new T.MeshPhysicalMaterial({name:'Baked_Bronze procedural | archived House chambers',color:0xffffff,metalness:1,roughness:1,
     clearcoat:0,clearcoatRoughness:.19727273285388947,ior:1.4500000476837158,side:T.DoubleSide,map:t[0],normalMap:t[1],roughnessMap:t[2],metalnessMap:t[2]});
  stable();
 }catch(err){own.forEach(x=>x.lease?.dispose());t.forEach(x=>x.dispose());mb.forEach(x=>x.close());mat?.dispose();throw err;}
 function dispose(){if(closed)return;closed=true;if(active){for(const x of own){if(x.o.material===mat)x.o.material=x.mat;if(x.o.geometry===x.lease)x.o.geometry=x.p;}if(root[sym])delete root[sym];active=false;}
   own.forEach(x=>x.lease.dispose());mat.dispose();t.forEach(x=>x.dispose());mb.forEach(x=>x.close());}
 return {install(){e(!closed&&!active,'lease not installable');stable();root[sym]=true;for(const x of own){x.o.geometry=x.lease;x.o.material=mat;}active=true;return this.info();},
   allowsWitness(id,mesh,geo,material){return active&&!closed&&own.some((x,i)=>ids[i]===id&&x.o===mesh&&x.p===geo&&x.mat===material&&x.o.geometry===x.lease&&x.o.material===mat&&x.o.matrix.equals(x.matrix));},
   dispose,info(){return {active,owners:[...ids],unchangedTriangles:5760,unchangedIndicesInDirectedCornerOrder:true,materialCount:1,encodedTextureBytes:490292,encodedChartBytes:138240};}};
}
