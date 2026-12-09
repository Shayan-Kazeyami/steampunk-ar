/** V80 Narrow dark middle only. Prepared after stock R3 liner and authored bronze rims. */
const SOURCE={"chart":{"48":[-0.11626443373745587,-1.672628731336502],"49":[-0.11626443373745587,-2.051251747976252],"50":[-0.18195409009229024,-1.672628731336502],"51":[-0.5517879253925457,-2.0512521532878196],"52":[-0.18195409009229024,3.6134718868253373],"53":[-0.5517879253925457,3.9920949034650874],"54":[-0.11626443373745587,3.6134718868253373],"55":[-0.11626443373745587,3.9920949034650874],"56":[0.16711320173965305,3.6134718868253373],"57":[0.16711320173965305,3.9920949034650874],"58":[0.23280285809448742,3.6134718868253373],"59":[0.6114238481764005,3.9920949034650874],"60":[0.23280285809448742,-1.672628731336502],"61":[0.6114238481764005,-2.0512521532878196],"62":[0.16711320173965305,-1.672628731336502],"63":[0.16711320173965305,-2.051251747976252]},"scale":3.3999998569488525,"tiles":{"albedo":{"path":"albedo.webp","bytes":278780,"sha":"d969cc70e1f186bfa5a0fbf82a2ada1017bab6b2f227a0c342a05d77f075abf5","seams":{"v":{"wrapP95":13.0,"neighborP95":13.0},"u":{"wrapP95":16.0,"neighborP95":15.0}}},"roughness":{"path":"roughness.webp","bytes":156584,"sha":"ebce11f7f685d42ca91ac1a04a13550f6310de26ebc58a7c4be589dfb71fcea3","seams":{"v":{"wrapP95":25.0,"neighborP95":25.0},"u":{"wrapP95":30.0,"neighborP95":24.0}}},"normal":{"path":"normal.webp","bytes":257556,"sha":"e83bd39679b1c694f10e1d52671c9a2de9932ec283d4409941ec7fcdf971b5d3","seams":{"v":{"wrapP95":6.0,"neighborP95":7.0},"u":{"wrapP95":9.0,"neighborP95":6.0}}}}};
const readHash=async array=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',array))].map(n=>n.toString(16).padStart(2,'0')).join('');
const need=(ok,msg)=>{if(!ok)throw Error('Narrow dark middle: '+msg);};
const leased=new WeakSet();
export async function prepareNarrowTexturedMiddle({T,assembly,liner,sceneSHA,bankSHA,assetsURL,cameraOff}){
  need(T?.REVISION==='158'&&assembly?.stats?.wallId==='narrow'&&cameraOff===true&&
   sceneSHA==='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1'&&
   bankSHA==='0a82e64159de77b227a02c836de0f053367ee05e8a1c6a385574676c35fa1530','exact camera-free Narrow build required');
  need(typeof assetsURL==='string'&&new URL(assetsURL).origin===location.origin,'expected same-origin source tiles');
  const rail=assembly.nodes.get('n4163'),parent=assembly.nodes.get('n4190'),parts=rail?.children.filter(x=>x.isMesh)??[];
  const [side,front,rim]=parts,roof=liner?.object,source=front?.material;
  need(parts.length===3&&side?.geometry.index.count===192&&front?.geometry.index.count===48&&rim?.geometry.index.count===180&&
   rim?.material.name==='V80 Narrow | repeat Bronze Rugged Cast rim','expected activated exact bronze partition');
  need(roof?.parent===parent&&roof?.userData.redInnerLiner&&roof?.geometry.index.count===36&&roof.geometry.attributes.position.count===8&&
   roof.material===source&&source?.name==='V15 | Perimeter Dark Metal'&&!source.map&&!source.transparent&&!leased.has(rail),'center closure or source finish changed');
  const receivers=[front,roof],geos=receivers.map(o=>o.geometry),[gFront,gRoof]=geos;
  need(geos.every(g=>!g.hasAttribute('uv3')&&!g.hasAttribute('tangent')),'reserved UV or tangent changed');
  const chart1=new Float32Array(gFront.attributes.position.count*2),seated=new Set(gFront.index.array);
  need(seated.size===16&&Array.from(seated).every(k=>SOURCE.chart[k]?.length===2),'authored front indices changed');
  for(const k of seated){
   const p=gFront.attributes.position,c=SOURCE.chart[k],sc=SOURCE.scale;
   need(Math.max(Math.abs(p.getX(k)*sc-c[0]),Math.abs(1+p.getY(k)*sc-c[1]),Math.abs(p.getZ(k)+.00527))<5e-5,'authored position/phase mismatch');
   chart1.set(c,k*2);
  }
  rail.updateWorldMatrix(true,true);roof.updateWorldMatrix(true,false);
  const toRail=rail.matrixWorld.clone().invert().multiply(roof.matrixWorld),gPos=gRoof.attributes.position,projected=[];
  for(let i=0;i<gPos.count;++i)projected.push(new T.Vector3().fromBufferAttribute(gPos,i).applyMatrix4(toRail));
  const zFront=Math.min(...projected.map(p=>p.z)),chart2=new Float32Array(gPos.count*2);
  // No source print face exists for the added sealed liner. Extend the signed center
  // plane through its front, with a .5:1 depth projection of the small recessed sides.
  // This keeps every return triangle's derivative chart non-degenerate, preserving 8 vertices.
  projected.forEach((p,i)=>{
    const z=.5*(p.z-zFront);
    chart2.set([SOURCE.scale*(p.x+z),1+SOURCE.scale*(p.y+z)],i*2);
  });
  for(let i=0;i<gRoof.index.count;i+=3){
    const [a,b,c]=Array.from(gRoof.index.array.slice(i,i+3),j=>2*j);
    const uvArea2=(chart2[b]-chart2[a])*(chart2[c+1]-chart2[a+1])-(chart2[b+1]-chart2[a+1])*(chart2[c]-chart2[a]);
    need(Math.abs(uvArea2)>1e-5,'unexpected degenerate liner UV');
  }
  async function readTile(role){
    const d=SOURCE.tiles[role],url=new URL(d.path,assetsURL);
    const resp=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(6400)});
    need(resp.ok&&/image\/webp/i.test(resp.headers.get('content-type')??''),'tile unavailable '+role);
    const b=await resp.arrayBuffer();need(b.byteLength===d.bytes&&await readHash(b)===d.sha,'tile bytes changed '+role);
    const blob=new Blob([b],{type:'image/webp'});
    let tex;
    if(typeof createImageBitmap==='function'){
     const img=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'});
     tex=new T.Texture(img);
    }else{
     const tmp=URL.createObjectURL(blob);
     try{tex=await new T.TextureLoader().loadAsync(tmp);}finally{URL.revokeObjectURL(tmp);}
    }
    if(tex.image.width!==512||tex.image.height!==512){tex.image?.close?.();tex.dispose();throw Error('Narrow dark middle: tile size changed');}
    tex.name='V80 Narrow Dark Metal '+role;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.flipY=false;tex.generateMipmaps=true;tex.channel=3;tex.colorSpace=role==='albedo'?T.SRGBColorSpace:T.NoColorSpace;tex.needsUpdate=true;
    return tex;
  }
  const cleanup=t=>{t.dispose();t.image?.close?.();};
  const ready=await Promise.allSettled(['albedo','roughness','normal'].map(readTile));
  const bad=ready.find(x=>x.status==='rejected');
  if(bad){for(const x of ready)if(x.status==='fulfilled')cleanup(x.value);throw bad.reason;}
  const [base,rough,normal]=ready.map(x=>x.value),textures=[base,rough,normal];
  const intact=()=>receivers.every((o,i)=>o.geometry===geos[i])&&roof.parent===parent&&side.parent===rail&&rim.parent===rail&&front.parent===rail;
  if(!intact()||leased.has(rail)||!receivers.every(o=>o.material===source)||geos.some(g=>g.hasAttribute('uv3'))){
    textures.forEach(cleanup);throw Error('Narrow dark middle: receiver changed during fetch');
  }
  const mat=new T.MeshPhysicalMaterial({name:'V80 Narrow | sourced Dark Metal Marked',map:base,roughnessMap:rough,
   normalMap:normal,side:source.side,metalness:.85,roughness:1,ior:1.45,specularIntensity:.20,envMapIntensity:source.envMapIntensity});
  mat.color.setRGB(.5,.5,.5,T.LinearSRGBColorSpace);
  mat.normalScale.set(1,-1);
  const attrs=[chart1,chart2].map(chart=>new T.BufferAttribute(chart,2));
  let on=false,closed=false;leased.add(rail);
  function set(next){
    need(!closed&&intact()&&typeof next==='boolean'&&receivers.every(o=>o.material===(on?mat:source))&&
      geos.every((g,i)=>g.getAttribute('uv3')===(on?attrs[i]:undefined)),'shared middle lease changed');
    if(next===on)return;
    receivers.forEach((o,i)=>{
      if(next){geos[i].setAttribute('uv3',attrs[i]);o.material=mat;}
      else{o.material=source;geos[i].deleteAttribute('uv3');}
    });
    on=next;
  }
  return {set,report(){return{on,material:mat.name,appearance:'V80 print-source dark rough metal; source normal, portable approximation of Blender lighting',
    sameMaterialOn16FrontAnd12LinerTriangles:true,frontUVExact:true,linerUVContinuous:true,drawDelta:0,triangleDelta:0,textureDelta:on?3:0,
    transferredBytes:on?Object.values(SOURCE.tiles).reduce((n,x)=>n+x.bytes,0):0};},
   dispose(){if(closed)return;set(false);closed=true;leased.delete(rail);mat.dispose();textures.forEach(cleanup);}
  };
}
