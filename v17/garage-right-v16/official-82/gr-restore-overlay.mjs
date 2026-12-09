/* V16 Garage Right exact-ID, material-only local review. No model or live update. */
const requireThat=(x,msg)=>{if(!x)throw Error(msg)};
const binToHex=ab=>Array.from(new Uint8Array(ab),v=>v.toString(16).padStart(2,'0')).join('');
async function fetchMap(T,desc,color){
  const response=await fetch(new URL(desc.uri,import.meta.url),{cache:'no-store'});
  requireThat(response.ok,'Texture unreachable at '+desc.uri);
  const bytes=await response.arrayBuffer(),sha=binToHex(await crypto.subtle.digest('SHA-256',bytes));
  requireThat(bytes.byteLength===desc.bytes&&sha===desc.sha256,'Texture bytes changed: '+desc.uri);
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
  try{
    const q=await new T.TextureLoader().loadAsync(url);
    q.wrapS=q.wrapT=T.RepeatWrapping;q.minFilter=T.LinearMipmapLinearFilter;q.magFilter=T.LinearFilter;
    q.flipY=false;q.channel=2;q.colorSpace=color;q.needsUpdate=true;return q;
  } finally {URL.revokeObjectURL(url);}
}
function materialName(n){return String(n??'').replace(/[|:]/g,'').replace(/[\s_]/g,'').toLowerCase();}
function sameMaterial(a,b){return materialName(a)===materialName(b);}
function geometryChart(T,mesh){
  const pos=mesh.geometry.getAttribute('position'), UV=mesh.geometry.getAttribute('uv'), ix=mesh.geometry.index;
  if(!pos||!UV||UV.count!==pos.count||!ix)return {reason:'missing matching UV0/POSITION/index'};
  const vec=[new T.Vector3(),new T.Vector3(),new T.Vector3()], x=new T.Vector3(),y=new T.Vector3();
  const m=mesh.matrixWorld.clone();
  if(mesh.isInstancedMesh){const s=new T.Matrix4();mesh.getMatrixAt(0,s);m.multiply(s);}
  let total=0,uvArea=0,collapsed=0,degenerate=0,largestY=0;const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(let i=0;i<UV.count;i++){
    const u=UV.getX(i),v=UV.getY(i);
    if(!Number.isFinite(u)||!Number.isFinite(v))return {reason:'nonfinite authored UV0'};
    lo[0]=Math.min(u,lo[0]);lo[1]=Math.min(v,lo[1]);hi[0]=Math.max(u,hi[0]);hi[1]=Math.max(v,hi[1]);
  }
  for(let i=0;i<ix.count;i+=3){
    const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
    for(const [j,k] of [a,b,c].entries())vec[j].fromBufferAttribute(pos,k).applyMatrix4(m);
    const w=x.subVectors(vec[1],vec[0]).cross(y.subVectors(vec[2],vec[0])).length()*.5;
    const uv=Math.abs((UV.getX(b)-UV.getX(a))*(UV.getY(c)-UV.getY(a))-(UV.getY(b)-UV.getY(a))*(UV.getX(c)-UV.getX(a)))*.5;
    if(w<=1e-13){degenerate++;continue;}
    total+=w;
    if(uv<1e-12){collapsed+=w;continue;}
    uvArea+=uv;
  }
  if(!total||!uvArea||collapsed/total>.008)return {reason:'existing UV0 has no/more than 0.8% collapsed surface area',collapsedAreaFraction:total?collapsed/total:null};
  return {lo,hi,worldUvAreaDensity:Math.sqrt(uvArea/total),collapsedAreaFraction:collapsed/total,degenerateTriangles:degenerate};
}
export async function loadGRRestore(T,pair,manifest,manifestPin,draw){
  const cfg=await (await fetch(new URL('gr-restore-receivers.json',import.meta.url),{cache:'no-store'})).json();
  requireThat(manifestPin===cfg.scenePin&&pair.anchor.name==='garage-right | tracking anchor','Not the pinned exact GR receiver manifest');
  const nodes=new Map(manifest.walls['garage-right'].objects.map(o=>[o.id,o]));
  function resolve(r){
    const p=nodes.get(r.node),asset=manifest.assets[r.asset];
    requireThat(p?.mesh===r.asset&&p.name===r.name&&asset?.bank===r.bank&&asset?.sourceMeshIndex===r.sourceMeshIndex&&asset.primitives[r.primitive]?.material===r.material,'Source identity changed: '+r.node+':'+r.primitive);
    const group=pair.nodes.get(r.node),children=group?.children.filter(a=>a.isMesh)??[];
    requireThat(children.length===asset.primitives.length,'Primitive fanout is not one-to-one: '+r.node);
    const m=children[r.primitive];
    requireThat(m.geometry.index?.count===r.triangles*3&&m.geometry.getAttribute('position')?.count===r.vertexCount&&(m.isInstancedMesh?m.count:1)===r.seatCount,'Decoded draw shape/count changed at '+r.node+':'+r.primitive);
    requireThat(sameMaterial(m.material.name,r.materialName),'Decoded material expected '+r.materialName+' but got '+m.material.name+' at '+r.node);
    return m;
  }
  const resolveDonor=(id,p=0)=>{
    const o=pair.nodes.get(id), m=o?.children.filter(o=>o.isMesh)?.[p];
    requireThat(m?.material?.isMaterial,'Missing donor: '+id);
    return m.material;
  };
  const b=resolveDonor('n425'), dark=resolveDonor('n442');
  requireThat(sameMaterial(b.name,'STEAMPUNK | Shared Bronze B')&&[b.map,b.roughnessMap,b.metalnessMap,b.normalMap].every(x=>x?.channel===2),'Bronze B material or channels are not the source contract');
  requireThat(sameMaterial(dark.name,'V15 | Perimeter Dark Metal'),'Wrong perimeter dark metal donor');
  const [col,orm,nrm]=await Promise.all([fetchMap(T,cfg.roleSources.BronzeCTextures.Base,T.SRGBColorSpace),fetchMap(T,cfg.roleSources.BronzeCTextures.ORM,T.NoColorSpace),fetchMap(T,cfg.roleSources.BronzeCTextures.Normal,T.NoColorSpace)]);
  const C=b.clone();C.name='M03 Bronze C | verified GR pipe tile';C.map=col;C.metalnessMap=C.roughnessMap=orm;C.normalMap=nrm;
  const redRecipe=cfg.roleSources.RedRecipe.pbrMetallicRoughness;
  const red=new T.MeshStandardMaterial({name:'M04 Authored red | exact GR wheel paint',color:new T.Color().setRGB(...redRecipe.baseColorFactor.slice(0,3)),metalness:redRecipe.metallicFactor,roughness:redRecipe.roughnessFactor,side:T.FrontSide});
  const cleanup=[C,red,col,orm,nrm];
  const cache=new Map();
  function bronzeAt(sc,du,dv){
    const key=[sc,du,dv].map(x=>x.toPrecision(8)).join('/');
    if(cache.has(key))return cache.get(key);
    const k=b.clone();k.name='Shared Bronze B | GR existing UV0, scoped tile';
    const M=new Map();
    for(const slot of ['map','metalnessMap','roughnessMap','normalMap']){
      const old=b[slot];let tex=M.get(old);
      if(!tex){tex=old.clone();tex.channel=0;tex.repeat.set(sc,sc);tex.offset.set(du,dv);tex.rotation=0;tex.center.set(0,0);tex.matrixAutoUpdate=true;tex.updateMatrix();tex.needsUpdate=true;M.set(old,tex);cleanup.push(tex);}
      k[slot]=tex;
    }
    cache.set(key,k);cleanup.push(k);
    return k;
  }
  const assignments=[],held=[];
  const initial=new Map();
  pair.anchor.traverse(o=>{if(o.isMesh)initial.set(o,{material:o.material,geometry:o.geometry,matrix:o.matrix.elements.slice(),world:o.matrixWorld.elements.slice(),parent:o.parent,uv:Object.entries(o.geometry.attributes).filter(([id])=>id.startsWith('uv')).map(([id,a])=>[id,a,a.version]),instance:o.instanceMatrix?.version});});
  try{
   for(const r of cfg.roleAllowlist){
    try{
      const m=resolve(r);
      let paint=null,chart=null;
      if(r.role==='bronzeC'){
        const u0=m.geometry.getAttribute('uv'),u2=m.geometry.getAttribute('uv2');
        requireThat(u0&&u2&&u0.count===u2.count,'Expected identical aliased UV0/UV2');
        for(let i=0;i<u0.count;i++)requireThat(u0.getX(i)===u2.getX(i)&&u0.getY(i)===u2.getY(i),'UV0/UV2 values differ');
        paint=C;
      } else if(r.role==='authoredRed') paint=red;
      else if(r.role==='existingDarkMetal') paint=dark;
      else if(r.role==='bronzeBChart'){
        chart=geometryChart(T,m);requireThat(!chart.reason,chart.reason);
        let scale=r.repeatScale??(47.73929138136803/chart.worldUvAreaDensity);
        requireThat(Number.isFinite(scale)&&scale>=.05&&scale<=180,'Existing UV0 scale outside bounded authored comparison range: '+scale);
        const shift=r.shiftToOrigin??true;
        const u=shift?-chart.lo[0]*scale:0,v=shift?-chart.lo[1]*scale:0;
        paint=bronzeAt(scale,u,v);
        chart.repeat=scale;chart.offset=[u,v];
      }
      requireThat(paint?.isMaterial,'Missing replacement');
      assignments.push({r,m,paint,chart});
    }catch(e){held.push({node:r.node,primitive:r.primitive,role:r.role,reason:String(e.message??e)});}
   }
   requireThat(assignments.some(x=>x.r.role==='authoredRed')&&assignments.some(x=>x.r.role==='bronzeBChart'),'Exact required red/bronze classes did not validate');
  }catch(e){for(const q of cleanup)q.dispose();throw e;}
  let on=false;
  const byObject=new Map(assignments.map(x=>[x.m,x]));
  requireThat(byObject.size===assignments.length,'A drawable mapped twice');
  function audit(){
    let materialChanges=0,unapproved=0,geometryOrTransformChanges=0,matrixMismatch=0;
    pair.anchor.updateMatrixWorld(true);
    for(const [o,i]of initial){
      const replacement=byObject.get(o);
      if(o.material!==i.material){materialChanges++;if(!replacement||o.material!==replacement.paint)unapproved++;}
      if(o.geometry!==i.geometry||o.parent!==i.parent||JSON.stringify(o.matrix.elements)!==JSON.stringify(i.matrix)||o.instanceMatrix?.version!==i.instance||i.uv.some(([k,a,v])=>o.geometry.getAttribute(k)!==a||a.version!==v))geometryOrTransformChanges++;
      if(JSON.stringify(o.matrixWorld.elements)!==JSON.stringify(i.world))matrixMismatch++;
    }
    return {materialChanges,unapproved,geometryOrTransformChanges,matrixMismatch,checkedDrawables:initial.size};
  }
  function set(enabled){
    for(const x of assignments)x.m.material=enabled?x.paint:initial.get(x.m).material;
    on=enabled;draw();
    const a=audit();
    requireThat(a.unapproved===0&&a.geometryOrTransformChanges===0&&a.matrixMismatch===0&&a.materialChanges===(enabled?assignments.length:0),'Unexpected draw state after restore: '+JSON.stringify(a));
    return a;
  }
  return {set,audit,report:()=>({enabled:on,applied:assignments.map(({r,chart})=>({node:r.node,primitive:r.primitive,role:r.role,mesh:r.asset,seatCount:r.seatCount,triangles:r.triangles,chart})),held,knownHolds:cfg.blockedScope,audit:audit()}),dispose(){set(false);for(const q of cleanup)q.dispose();}};
}
