// The glTF is an asset vault, never the scene. The independent manifest owns every pose.
// Pass the project's already-configured GLTFLoader (including its Draco/KTX decoders).
const fail = message => { throw new Error('asset-bank: '+message); };
const need = (ok,message) => { if (!ok) fail(message); };
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const J=0x4e4f534a, B=0x004e4942, MAGIC=0x46546c67;
function unpack(bytes) {
  const v=new DataView(bytes);
  if (bytes.byteLength<4 || v.getUint32(0,true)!==MAGIC)
    return {doc:JSON.parse(new TextDecoder().decode(bytes)),bin:null};
  need(bytes.byteLength>=20 && v.getUint32(4,true)===2 && v.getUint32(8,true)===bytes.byteLength,'bad GLB header');
  let doc=null,bin=null;
  for(let at=12;at<bytes.byteLength;){
    need(at+8<=bytes.byteLength,'truncated GLB chunk');
    const n=v.getUint32(at,true), tag=v.getUint32(at+4,true);at+=8;
    need(n%4===0&&at+n<=bytes.byteLength,'bad GLB chunk bounds');
    if(tag===J){need(!doc&&at===20,'invalid JSON chunk');doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,at,n)));}
    if(tag===B){need(!bin,'duplicate BIN chunk');bin=new Uint8Array(bytes,at,n);}
    at+=n;
  }
  need(doc,'missing GLB JSON');return {doc,bin};
}
function repack(doc,bin) {
  const json=JSON.stringify(doc);if(!bin)return json;
  const u=new TextEncoder().encode(json),n=Math.ceil(u.length/4)*4;
  const a=new Uint8Array(28+n+bin.length),v=new DataView(a.buffer);
  for(const [i,x] of [[0,MAGIC],[4,2],[8,a.length],[12,n],[16,J],[20+n,bin.length],[24+n,B]])v.setUint32(i,x,true);
  a.fill(0x20,20,20+n);a.set(u,20);a.set(bin,28+n);return a.buffer;
}
function assetsToLoad(manifest,wallIds) {
  need(manifest?.assets&&typeof manifest.assets==='object','missing assets');
  if(wallIds==null)return Object.keys(manifest.assets);
  const ids=new Set();for(const wallId of wallIds) {
    const wall=manifest.walls?.[wallId];need(wall,'unknown wall '+wallId);
    for(const r of wall.objects)if(r.mesh!=null)ids.add(r.mesh);
  } return [...ids];
}
function walkTextures(v,out){
  if(!v||typeof v!=='object')return;
  for(const [k,x] of Object.entries(v)) {
    if(k==='extras')continue;
    if(k.endsWith('Texture') && Number.isInteger(x?.index))out.add(x.index);
    else if(k!=='index')walkTextures(x,out);
  }
}
export async function createAssetBank({T,loader,url,manifest,wallIds,fetchImpl=globalThis.fetch,baseURL=globalThis.location?.href,bytes=null,expectedSHA256=null,imagePool=null}={}) {
  need(T?.Matrix4 && loader?.parseAsync,'pass matching THREE and a configured GLTFLoader');
  const resolvedURL=new URL(url,baseURL);
  let raw=bytes;
  if(!raw){
    const response=await fetchImpl(resolvedURL.href);need(response.ok,'vault fetch '+response.status+' '+resolvedURL);
    raw=await response.arrayBuffer();
  }
  if(ArrayBuffer.isView(raw))raw=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  need(raw instanceof ArrayBuffer,'invalid vault bytes');
  if(expectedSHA256) {
    const hash=await globalThis.crypto.subtle.digest('SHA-256',raw);
    const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
    need(hex===expectedSHA256.toLowerCase(),'vault hash mismatch');
  }
  const {doc,bin}=unpack(raw);
  need(doc.asset?.version==='2.0'&&Array.isArray(doc.meshes),'expected a glTF 2.0 vault');
  const aliases=new Map(),idxs=new Set(),textures=new Set();
  for(const id of assetsToLoad(manifest,wallIds)){
    const a=manifest.assets[id], mi=a?.sourceMeshIndex, m=doc.meshes[mi];
    need(a&&Number.isSafeInteger(mi)&&mi>=0&&m,'unknown source mesh '+id);
    need(Array.isArray(a.primitives)&&a.primitives.length>0&&a.primitives.length===m.primitives?.length,'primitive count '+id);
    const seen=new Set();for (const p of a.primitives){
      const pi=p.index, d=m.primitives[pi],mat=d?.material??null;
      need(Number.isSafeInteger(pi)&&pi>=0&&d&&!seen.has(pi),'invalid/duplicate primitive '+id+'/'+pi);
      seen.add(pi);need(mat===(p.material??null)&&(d.mode??4)===(p.mode??4),'primitive identity mismatch '+id+'/'+pi);
      need((d.mode??4)===4,'unsupported non-triangle '+id+'/'+pi);
      if(mat!==null){need(doc.materials?.[mat],'invalid material '+mat);walkTextures(doc.materials[mat],textures);}
    }
    aliases.set(id,mi);idxs.add(mi);
  }
  need(idxs.size>0,'empty selection');
  // Keep numeric mesh/material/accessor indices unchanged. Nodes in this transient scene
  // are one identity prototype per requested source: no wall seats, clips or old transforms.
  const meshIndices=[...idxs];doc.nodes=meshIndices.map(mesh=>({mesh}));doc.scenes=[{nodes:doc.nodes.map((_,i)=>i)}];doc.scene=0;
  delete doc.skins;delete doc.cameras;delete doc.animations;
  if(doc.extensions)delete doc.extensions.KHR_lights_punctual;
  const packed=repack(doc,bin), loadPath=resolvedURL.protocol==='data:'?'':new URL('.',resolvedURL).href;
  const gltf=await (imagePool?imagePool.parse(loader,packed,loadPath):loader.parseAsync(packed,loadPath));
  const parser=gltf.parser, parts=new Map(),geos=new Set(),mats=new Set(),tex=new Set(),rigs=new Set();
  let disposed=false;
  const release=()=>{
    if(disposed)return;disposed=true;
    // Camera-off detached viewer owns these parsed results. Texture.dispose() does not
    // close GLTFLoader's ImageBitmaps; the huge exact pack otherwise accumulates them
    // over a seven-wall switch sequence. Release each unique decoded backing once.
    const bitmaps=new Set();
    const track=x=>{if(Array.isArray(x))x.forEach(track);else if(x&&typeof x.close==='function')bitmaps.add(x);};
    for(const s of rigs)s.dispose();for(const g of geos)g.dispose();for(const m of mats)m.dispose();
    for(const t of tex){track(t.source?.data??t.image);t.dispose();}
    for(const data of bitmaps)if(!imagePool?.owns(data))data.close();
    parts.clear();geos.clear();mats.clear();tex.clear();rigs.clear();
  };
  try{
    gltf.scene.traverse(o=>{
      if(!o.geometry)return;
      need(!o.isInstancedMesh&&o.isMesh&&o.geometry.isBufferGeometry&&o.material?.isMaterial,'invalid vault prototype');
      const identity=parser.associations.get(o);
      need(identity&&idxs.has(identity.meshes)&&Number.isInteger(identity.primitives),'missing loader mesh/primitive association');
      const mi=identity.meshes,pi=identity.primitives,p=doc.meshes[mi].primitives[pi];
      const k=mi+':'+pi;need(p&&!parts.has(k),'duplicate/unknown loader primitive '+k);
      const ma=parser.associations.get(o.material)?.materials;
      need(ma==null||ma===(p.material??null),'loader material mismatch '+k);
      parts.set(k,Object.freeze({geometry:o.geometry,material:o.material,materialIndex:p.material??null,meshIndex:mi,primitiveIndex:pi}));
      geos.add(o.geometry);mats.add(o.material);
      for(const v of Object.values(o.material))if(v?.isTexture)tex.add(v);
    });
    for(const mi of idxs)for(let pi=0;pi<doc.meshes[mi].primitives.length;pi++)need(parts.has(mi+':'+pi),'missing resolved primitive '+mi+':'+pi);
    // GLTFLoader otherwise turns some image failures into a null texture and continues.
    await Promise.all([...textures].map(async i=>{const t=await parser.getDependency('texture',i);need(t?.isTexture,'texture '+i+' failed to load');tex.add(t);}));
  }catch(e){release();throw e;}
  const resolvePrimitive=(id,pi,materialIndex)=>{
    need(!disposed,'bank disposed');const p=parts.get(aliases.get(id)+':'+pi);
    need(p&&aliases.has(id),'unknown primitive '+id+'/'+pi);
    if(materialIndex!==undefined)need(p.materialIndex===materialIndex,'requested material mismatch '+id+'/'+pi);
    return p;
  };
  const pending=new WeakMap();
  const adaptSpecial=({row,host,nodes,manifest:sceneManifest=manifest,resolvePrimitive:resolver=resolvePrimitive})=>{
    need(!disposed,'bank disposed');
    need(row.camera===undefined&&row.light===undefined&&!row.instances,'unsupported special camera/light/instance combination '+row.id);
    const source=sceneManifest.assets[row.mesh];need(source,'missing special mesh '+row.id);
    const skin=row.skin==null?null:sceneManifest.skins?.[row.skin];
    need(row.skin==null||skin,'unknown skin '+row.skin);need(skin||row.weights,'unsupported special '+row.id);
    const made=[];
    for(const p of source.primitives) {
      const {geometry,material}=resolver(row.mesh,p.index,p.material);
      if(skin)need(geometry.getAttribute('skinIndex')&&geometry.getAttribute('skinWeight'),'missing skin attributes '+row.id);
      const child=skin?new T.SkinnedMesh(geometry,material):new T.Mesh(geometry,material);
      const weights=row.weights??source.weights;
      if(weights){need(Array.isArray(weights)&&weights.every(Number.isFinite)&&child.morphTargetInfluences?.length===weights.length,'invalid morph weights '+row.id);child.morphTargetInfluences.splice(0,weights.length,...weights);}
      host.add(child);made.push(child);
    }
    if(skin){let q=pending.get(nodes);if(!q){q=[];pending.set(nodes,q);}q.push({key:row.skin,skin,made});}
  };
  const finalizeWall=({nodes,anchor})=>{
    need(!disposed,'bank disposed');anchor.updateMatrixWorld(true);
    const q=pending.get(nodes)||[],perWall=new Map();
    for(const {key,skin,made} of q){
      let rig=perWall.get(key);
      if(!rig){
        const ibm=skin.inverseBindMatrices;
        need(Array.isArray(skin.joints)&&skin.joints.length&&new Set(skin.joints).size===skin.joints.length,'invalid joints '+key);
        need(Array.isArray(ibm)&&ibm.length===skin.joints.length,'missing ordered inverse binds '+key);
        const bones=skin.joints.map(id=>{const b=nodes.get(id);need(b?.isBone,'unresolved joint '+id);return b;});
        const inv=ibm.map((m,i)=>{need(Array.isArray(m)&&m.length===16&&m.every(Number.isFinite),'invalid inverse bind '+key+'/'+i);return new T.Matrix4().fromArray(m);});
        rig=new T.Skeleton(bones,inv);perWall.set(key,rig);rigs.add(rig);
      }
      for(const c of made)c.bind(rig,new T.Matrix4());
    }
    pending.delete(nodes);
  };
  return Object.freeze({resolvePrimitive,adaptSpecial,finalizeWall,dispose:release,stats:Object.freeze({assetIds:aliases.size,sourceMeshes:idxs.size,primitives:parts.size,geometries:geos.size,materials:mats.size,textures:tex.size})});
}
