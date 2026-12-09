// Detached Garage Right preview lane. No effect, movement, keeper or 82 edit.
const sourceSHA='7a439b7b9d312555d9a002199722d337e223277acf71175f9de26551633d01b6';
const keeperSHA='c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5';
const sceneProof='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const owners=Object.freeze({
 n459:[576,'n412','Pipe-04.8mm.025.1'],n461:[864,'n413','Pipe-04.8mm.026.1'],
 n463:[432,'n418','Pipe-14.4mm.034.1'],n465:[504,'n419','Pipe-14.4mm.035.1'],
 n467:[432,'n429','Pipe-30mm.047.1'],n469:[240,'n432','Pipe-30mm.049.1']
});
const assert=(ok,msg)=>{if(!ok)throw Error('Garage Right SG-10 signed fasteners: '+msg);};
const hex=a=>[...new Uint8Array(a)].map(c=>c.toString(16).padStart(2,'0')).join('');
export async function stageGRSG10BoltFinish({pair,manifest,loader,sourceURL,sceneSHA,bankSHA,signal}){
  assert(pair?.nodes&&pair.stats?.wallId==='garage-right'&&sceneSHA===sceneProof&&bankSHA===keeperSHA,'scene or keeper identity is wrong');
  const roster=manifest.walls['garage-right']?.objects,asset=manifest.assets?.kg10,stock=pair.resolvePrimitive('kg10',0,7);
  assert(asset?.bank==='keeper'&&asset.sourceMeshIndex===9&&asset.primitives.length===1&&asset.primitives[0].material===7,'original fastener asset changed');
  const locate=()=>Object.entries(owners).map(([id,[count,parent,name]])=>{
    const owner=pair.nodes.get(id), row=roster?.find(s=>s.id===id);
    assert(row?.name===name&&row.mesh==='kg10'&&row.parent===parent&&row.instances?.length===count&&owner?.parent===pair.nodes.get(parent),'original group order or mounts changed at '+id);
    const hits=[];owner?.traverse(o=>{if(o.isInstancedMesh&&o.geometry?.index?.count===114)hits.push(o);});
    assert(hits.length===1&&hits[0].count===count&&hits[0].geometry.attributes.position.count===24&&hits[0].material?.name==='Bronze procedural.002'&&!hits[0].material.map,'expected stock mesh or finish absent at '+id);
    const d=hits[0];
    assert(d.geometry===stock.geometry&&d.material===stock.material,'stock primitive identity changed at '+id);
    return {id,d,geometry:d.geometry,material:d.material,matrix:d.matrix.elements.slice(),transform:d.instanceMatrix.array.slice()};
  });
  const rows=locate();
  const url=new URL(sourceURL);
  assert(url.origin===location.origin&&url.pathname.endsWith('/gr-sg10-wip78-crop-uv1.glb'),'unexpected asset path');
  const r=await fetch(url,{signal,cache:'no-store'});
  // HTTP Content-Length can be compressed; verify the decoded bytes and their signed hash below.
  assert(r.ok,'signed asset missing');
  const b=await r.arrayBuffer();
  assert(b.byteLength===170708&&hex(await crypto.subtle.digest('SHA-256',b))===sourceSHA,'asset bytes changed');
  let gltf=null,geo=null,mat=null,active=false,retired=false;
  const unchanged=(row)=>row.d.count===owners[row.id][0]&&row.d.matrix.elements.every((v,i)=>v===row.matrix[i])&&row.d.instanceMatrix.array.length===row.transform.length&&row.d.instanceMatrix.array.every((v,i)=>v===row.transform[i]);
  function set(wanted){
    assert(!retired,'lease already retired');
    if(wanted===active)return;
    // Refuse changes if another active lane acquired an owner. No partial mutations.
    for(const r of rows)assert(unchanged(r)&&r.d.geometry===(active?geo:r.geometry)&&r.d.material===(active?mat:r.material),'owner changed at '+r.id);
    for(const r of rows){r.d.geometry=wanted?geo:r.geometry;r.d.material=wanted?mat:r.material;}
    active=wanted;
  }
  function clear(){
    if(retired)return;
    for(const r of rows){
      if(r.d.geometry===geo)r.d.geometry=r.geometry;
      if(r.d.material===mat)r.d.material=r.material;
    }
    active=false;retired=true;
    const maps=new Set(['map','normalMap','metalnessMap','roughnessMap'].map(k=>mat?.[k]).filter(Boolean));
    const images=new Set([...maps].map(m=>m.image).filter(Boolean));
    for(const m of maps)m.dispose();
    for(const im of images)im.close?.();
    mat?.dispose();geo?.dispose();
  }
  try{
    gltf=await loader.parseAsync(b,new URL('.',url).href);
    assert(!signal?.aborted,'wall changed during asset load');
    const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
    assert(meshes.length===1,'asset mesh count changed');
    ({geometry:geo,material:mat}=meshes[0]);
    const u=geo.getAttribute('uv1');
    assert(geo.index?.count===114&&geo.getAttribute('position').count===38&&u?.count===38
      &&mat.name==='GR WIP78 | shared signed authored collar and fastener bronze on UV1'
      &&['map','normalMap','metalnessMap','roughnessMap'].every(k=>mat[k]?.channel===1)
      &&mat.roughnessMap?.source===mat.metalnessMap?.source,'signed chart or PBR texture channels changed: '+JSON.stringify({name:mat.name,indices:geo.index?.count,verts:geo.getAttribute('position').count,uv1:u?.count,channels:['map','normalMap','metalnessMap','roughnessMap'].map(k=>mat[k]?.channel),shared:mat.roughnessMap?.source===mat.metalnessMap?.source}));
    for(const row of rows)for(const key of ['position','normal','uv']){
      const a=row.geometry.getAttribute(key),b=geo.getAttribute(key);
      assert(a.itemSize===b.itemSize,'attribute width '+key);
      for(let i=0;i<114;i++){
        const j=row.geometry.index.getX(i),k=geo.index.getX(i);
        for(let c=0;c<a.itemSize;c++)assert(a.array[j*a.itemSize+c]===b.array[k*b.itemSize+c],'drawn corner changed at '+row.id+'/'+key);
      }
    }
    return Object.freeze({set,dispose:clear,report:()=>({
      active,groups:rows.map(r=>r.id),instances:rows.reduce((n,r)=>n+r.d.count,0),
      trianglesPerFastener:38,unchangedInstanceMatrices:rows.every(unchanged)
    })});
  }catch(e){clear();throw e;}
}


