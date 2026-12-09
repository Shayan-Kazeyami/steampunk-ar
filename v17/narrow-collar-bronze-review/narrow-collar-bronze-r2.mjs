/** Camera-off Narrow material-only restoration. These maps are not a tiling family. */
const PIN={"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","keeper":"8c4b992356deed12490b4f3277ef37bbbc058b33b26d7d14d1d258c725e7c260","V80Authority":"95cd97a1c53143c7d1141931e5dbb65e6a9fc6057ab61e80769810cf13577a0d","roles":[{"key":"n4174/keeper-mesh","pose":[0.589526355266571,0,0,0,0,-0.5895302295684814,-5.1538368239789634e-08,0,0,5.1538009415708075e-08,-0.5895261168479919,0,-1.7951521158465766e-07,0.05895301699638367,-7.20015236765903e-07,1],"up":"n4174"},{"key":"n4176/keeper-mesh","pose":[0.589526355266571,0,0,0,0,-0.5895302295684814,-5.1538368239789634e-08,0,0,5.1538009415708075e-08,-0.5895261168479919,0,-1.7951521158465766e-07,0.05895301699638367,-7.20015236765903e-07,1],"up":"n4176"},{"key":"n4175/keeper-mesh","pose":[0.589526355266571,0,0,0,0,-0.5895302295684814,-5.1538368239789634e-08,0,0,5.1538009415708075e-08,-0.5895261168479919,0,-1.7951521158465766e-07,0.05895301699638367,-7.20015236765903e-07,1],"up":"n4175"}],"stock":["514be2b99b86705044dc7d65eeb9a896dca5ee42dd0c5c0f6e264d5fdf619b86","36496170b87275ffb409269a7017115cafece0ca70467d6323e152cdba0eaa23","modular_pipes_pvc_metal-modular_pipes_pvc_rough"],"attributes":{"position":{"length":749,"components":3,"type":"Float32Array","sha":"022b35d925b2713457af0bab188df6d310d808463896deffafb7267912969876"},"normal":{"length":749,"components":3,"type":"Float32Array","sha":"69cd50ca7af3769e0365ec37f8ca20afd35da52185fd321556df44ff3bba5500"},"uv":{"length":749,"components":2,"type":"Float32Array","sha":"a326878457073e0b5fc52c3962c8694a07e3c180c463684c88a989ef4982c9fd"},"index":{"length":3456,"components":1,"type":"Uint16Array","sha":"8ff3d3bfa9cfb850ee96ea0cbb7444b64844fc72de3dd9a9d6f043f7f04ca083"}},"controls":{"rgb":[0.42,0.39,0.45],"env":0.6,"rough":0.78,"metal":0.94,"norm":0.8,"spec":0.4},"textures":{"base":{"file":"base.webp","sha256":"489bcd5da0951faa7e545efd8a9d14df28ab4a86f6e1dee13556df41f470602a","bytes":9404},"normal":{"file":"normal.webp","sha256":"75a39e5b8e8299e61c09ce12fde0476033552ace4bdd9d9da7fe7a8d33625531","bytes":8086},"orm":{"file":"orm.webp","sha256":"38d3bd57376392da834cc7bd303fab4d5f97587f2bed6457347c8eaebb5581c3","bytes":10660}}};
const need=(ok,m)=>{if(!ok)throw Error('Narrow authored collar bronze: '+m);};
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-10);
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const locks=new WeakSet();
export async function prepareNarrowAuthoredCollars({T,assembly,manifest,sceneSHA,bankPins,cameraOff,assetsURL}){
  const root=assembly.nodes.get('n4190'),asset=manifest.assets.kg12;
  need(T?.REVISION==='158'&&cameraOff===true&&assembly?.stats?.wallId==='narrow'&&root?.userData.sceneId==='n4190'&&sceneSHA===PIN.scene&&
    bankPins?.keeper?.sha256===PIN.keeper&&asset?.bank==='keeper'&&asset.sourceMeshIndex===11&&asset.primitives.length===1&&
    asset.primitives[0].index===0&&asset.primitives[0].material===8&&!locks.has(root),'wrong stock compact receiver, unsafe mode or duplicate lease');
  need(typeof assetsURL==='string'&&new URL(assetsURL).origin===location.origin,'assets must be same-origin');
  const seats=PIN.roles.map(role=>{
    const mp=manifest.walls.narrow.objects.find(x=>x.id===role.key),holder=assembly.nodes.get(role.key),draw=holder?.children[0];
    need(mp?.mesh==='kg12'&&mp.parent===role.up&&!mp.wantedTextureOverride&&same(mp.pose.matrix,role.pose)&&
      holder?.parent?.userData.sceneId===role.up&&holder.parent.parent===root&&holder.children.length===1&&
      draw?.isMesh&&!draw.isInstancedMesh&&same(holder.matrix.elements,role.pose),'missing exact seat '+role.key);
    return {holder,draw};
  });
  const source=assembly.resolvePrimitive('kg12',0,8),g=source.geometry,stock=source.material;
  need(stock?.name==='modular_pipes_pvc'&&stock.isMeshStandardMaterial&&!stock.isMeshPhysicalMaterial&&stock.side===T.DoubleSide&&
    stock.transparent===false&&stock.alphaTest===0&&stock.map?.name===PIN.stock[0]&&stock.normalMap?.name===PIN.stock[1]&&
    stock.roughnessMap?.name===PIN.stock[2]&&stock.roughnessMap===stock.metalnessMap&&
    [stock.map,stock.normalMap,stock.roughnessMap].every(t=>t.channel===0),'stock finish or chart changed');
  const attrs={...g.attributes,index:g.index};
  need(g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(attrs).sort().join(',')==='index,normal,position,uv'&&
    seats.every(x=>x.draw.geometry===g&&x.draw.material===stock),'stock geometry, grouping or users changed');
  for(const [k,value] of Object.entries(attrs)){
    const exp=PIN.attributes[k],a=value.array;
    need(exp&&value.count===exp.length&&value.itemSize===exp.components&&a.constructor.name===exp.type&&
      await hex(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))===exp.sha,'receiver accessor changed: '+k);
  }
  const cleanup=t=>{t.dispose();t.image?.close?.();};
  async function readTexture(k){
    const meta=PIN.textures[k],res=await fetch(new URL(meta.file,assetsURL),{cache:'force-cache',signal:AbortSignal.timeout(6500)});
    need(res.ok&&/image\/webp/i.test(res.headers.get('content-type')??''),'texture unavailable '+k);
    const a=await res.arrayBuffer();
    need(a.byteLength===meta.bytes&&await hex(a)===meta.sha256,'texture content changed '+k);
    const b=new Blob([a],{type:'image/webp'});
    let t;
    if(typeof createImageBitmap==='function')t=new T.Texture(await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'none'}));
    else{const u=URL.createObjectURL(b);try{t=await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
    if(t.image.width!==512||t.image.height!==512){cleanup(t);throw Error('collar UV0 atlas resolution changed');}
    t.name='V80 Narrow authored Bronze UV0 '+k;t.flipY=false;t.channel=0;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
    t.colorSpace=k==='base'?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
    return t;
  }
  const ready=await Promise.allSettled(['base','normal','orm'].map(readTexture)),bad=ready.find(x=>x.status==='rejected');
  if(bad){for(const x of ready)if(x.status==='fulfilled')cleanup(x.value);throw bad.reason;}
  const tex=ready.map(x=>x.value),[base,normal,orm]=tex;
  if(locks.has(root)||!seats.every(({holder,draw},i)=>draw.geometry===g&&draw.material===stock&&holder.parent?.userData.sceneId===PIN.roles[i].up&&same(holder.matrix.elements,PIN.roles[i].pose))){
    tex.forEach(cleanup);throw Error('collars changed while texture assets loaded');}
  const cfg=PIN.controls;
  const bronze=new T.MeshPhysicalMaterial({name:'Narrow | authored Bronze procedural (shared local UV0 atlas)',side:stock.side,ior:1.45,map:base,normalMap:normal,metalnessMap:orm,roughnessMap:orm,
    metalness:cfg.metal,roughness:cfg.rough,envMapIntensity:cfg.env,specularIntensity:cfg.spec});
  bronze.color.setRGB(...cfg.rgb,T.LinearSRGBColorSpace);bronze.normalScale.set(cfg.norm,cfg.norm);
  let on=false,closed=false;locks.add(root);
  function set(value){
    need(!closed&&typeof value==='boolean'&&locks.has(root)&&seats.every(({holder,draw},i)=>draw.geometry===g&&
      draw.material===(on?bronze:stock)&&holder.parent?.userData.sceneId===PIN.roles[i].up&&same(holder.matrix.elements,PIN.roles[i].pose)),
      'collar lease drifted');
    if(value===on)return;
    for(const {draw} of seats)draw.material=value?bronze:stock;
    on=value;
  }
  return {set,report(){return {on,receivers:PIN.roles.map(x=>x.key),uv0Unchanged:true,geometryUnchanged:true,
      originalObjectSlot:'Bronze procedural / Pipe',geometryTriangleDelta:0,visibleDrawDelta:0,newMaterialCount:on?1:0,newTextureCount:on?3:0,
      encodedAtlasBytes:on?28150:0,scope:'camera-off; three exact seats share one authored local UV0 atlas',lighting:'portable BRDF, not installed print or phone proof'};},
    dispose(){if(closed)return;set(false);closed=true;locks.delete(root);bronze.dispose();tex.forEach(cleanup);}};
}
