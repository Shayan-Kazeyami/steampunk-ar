import settings from './r7-material-review-data.mjs';

const equal=(a,b)=>{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const ks=Object.keys(a);return ks.length===Object.keys(b).length&&ks.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
};
const need=(p,message)=>{if(!p)throw Error('Material review refused: '+message);};
const checksum=async buffer=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',buffer))].map(x=>x.toString(16).padStart(2,'0')).join('');
const uvBytes=attr=>{
 need(attr?.itemSize===2&&!attr.normalized,'UV attribute changed');
 const out=new Uint8Array(attr.count*8),v=new DataView(out.buffer);
 for(let i=0;i<attr.count;i++){v.setFloat32(i*8,attr.getX(i),true);v.setFloat32(i*8+4,attr.getY(i),true);}
 return out;
};
const decodedUV=async(row,T)=>{
 const raw=Uint8Array.from(atob(row.candidateUvFloat32LEBase64),x=>x.charCodeAt(0));
 need(raw.byteLength===row.vertexCount*8&&await checksum(raw)===row.candidateUvSha256,'staged UV payload hash mismatch');
 const v=new DataView(raw.buffer),a=new Float32Array(row.vertexCount*2);
 for(let i=0;i<a.length;i++)a[i]=v.getFloat32(i*4,true);
 return new T.BufferAttribute(a,2);
};
const descendant=(node,root)=>{for(let o=node;o;o=o.parent)if(o===root)return true;return false;};
function primitiveObject(owner,row,parser){
 const list=[];
 owner.traverse(obj=>{
  if(obj.isMesh){
   const m=parser.associations.get(obj);
   if(m?.meshes===row.mesh&&m.primitives===row.primitive)list.push(obj);
  }
 });
 need(list.length===1,'wall receiver cannot be resolved uniquely: '+row.sourceId);
 return list[0];
}

// Preview-only. No transport writes, camera interaction, or global material mutation.
export async function createMaterialReview({T,gltf,wall,sha,render=()=>{}}){
 need(sha===settings.expectedR7SHA256,'different GLB hash');
 const groups=settings.variants.filter(v=>v.wall===wall);
 let alive=true;
 if(!groups.length)return {items:[],set(){return false;},dispose(){alive=false;}};
 const parser=gltf?.parser,doc=parser?.json;
 need(parser&&doc&&gltf.scene&&T?.BufferAttribute,'missing parser/renderer');
 const walls=gltf.scene.children.filter(o=>o.userData.wall===wall);
 need(walls.length===1,'active wall is not the pinned receiver');
 const root=walls[0], checked=new Map();
 const abort=new AbortController();
 const createBase=(slot,geo)=>{
  const base=slot.clone();
  if(!geo.getAttribute('tangent')){
   if(base.normalScale)base.normalScale.y*=-1;
   if(base.clearcoatNormalScale)base.clearcoatNormalScale.y*=-1;
  }
  if(geo.getAttribute('color'))base.vertexColors=true;
  if(!geo.getAttribute('normal'))base.flatShading=true;
  return base;
 };
 for(const v of groups){
  if(v.donorMaterialIndex!==undefined)need(equal(v.donorMaterial,doc.materials[v.donorMaterialIndex]),'approved donor record changed');
  const rows=[];
  for(const row of v.receivers){
   const n=doc.nodes[row.node],prims=doc.meshes[row.mesh].primitives,p=prims[row.primitive];
   need(n?.extras?.sourceId===row.sourceId&&n.mesh===row.mesh&&equal(row.definition,p)&&equal(row.expectedSiblingMaterials,prims.map(x=>x.material)),'pinned node/primitive record changed: '+row.sourceId);
   need(equal(v.originalMaterial,doc.materials[p.material]),'stock material record changed: '+row.sourceId);
   const owner=await parser.getDependency('node',row.node);
   need(descendant(owner,root),'not attached to selected stock wall: '+row.sourceId);
   const mesh=primitiveObject(owner,row,parser),geo=mesh.geometry;
   need(geo.getAttribute('position')?.count===row.vertexCount&&geo.index?.count===row.indexCount,'receiver buffer count changed');
   need(!Array.isArray(mesh.material)&&await checksum(uvBytes(geo.getAttribute(row.uvAttribute)))===row.stockUvSha256,'stock chart bytes changed: '+row.sourceId);
   const newUV=row.candidateUvFloat32LEBase64?await decodedUV(row,T):null;
   rows.push({mesh,geo,mat:mesh.material,newUV});
  }
  checked.set(v.id,{v,rows,active:[],generation:0});
 }
 function release(rec){
  for(const x of rec.active){
   // Restore conditionally if another independent review lane owns the mesh now.
   if(x.m === x.row.mesh.material)x.row.mesh.material=x.row.mat;
   if(x.g === x.row.mesh.geometry)x.row.mesh.geometry=x.row.geo;
   x.m?.dispose();x.g?.dispose();
  }
  rec.active.length=0;
 }
 let picture=null,pictureWait=null;
 async function bitmap(v){
  if(picture)return picture;
  if(!pictureWait)pictureWait=(async()=>{
   const url=new URL(v.texture,import.meta.url);
   need(url.origin===new URL(import.meta.url).origin,'trial asset origin changed');
   const response=await fetch(url,{redirect:'error',signal:abort.signal});
   need(response.ok,'C110 trial PNG unavailable');
   const data=await response.arrayBuffer();
   need(await checksum(data)===v.textureSHA256,'trial texture hash mismatch');
   const image=await createImageBitmap(new Blob([data],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
   if(!alive){image.close();return null;}
   need(image.width===512&&image.height===512,'trial dimensions changed');
   picture=image;return picture;
  })().catch(e=>{pictureWait=null;throw e;});
  return pictureWait;
 }
 async function set(id,enabled){
  const rec=checked.get(id);if(!rec||!alive)return false;
  const serial=++rec.generation;
  if(!enabled){release(rec);render();return true;}
  if(rec.active.length)return true;
  const {v,rows}=rec;let donor=null,img=null;
  if(v.donorMaterialIndex!==undefined)donor=await parser.getDependency('material',v.donorMaterialIndex);
  if(v.operation==='rgb-trial')img=await bitmap(v);
  if(!alive||serial!==rec.generation)return false;
  const result=[];
  try{
   for(const row of rows){
    need(row.mesh.geometry===row.geo&&row.mesh.material===row.mat,'another review owns this receiver');
    let g=null,m=null,tx=null;
    const state={row,m,g};result.push(state);
    if(v.operation==='rgb-trial'){
     need(row.mat.map?.channel===2&&row.mat.alphaTest===.25&&img,'C110 alpha/UV selector changed');
     m=row.mat.clone();state.m=m;
     // Texture.clone shares a Source; assign an independent Source, not .image.
     tx=row.mat.map.clone();tx.source=new T.Source(img);tx.needsUpdate=true;
     m.map=tx;state.tx=tx;
    }else{
     g=row.geo.clone();state.g=g;
     if(v.operation==='uv1-donor')g.setAttribute('uv1',row.newUV);
     else{
      if(v.operation==='uv0-chart-test')g.setAttribute('uv1',row.geo.getAttribute('uv').clone());
      g.setAttribute('uv',row.newUV);
     }
     if(donor){
      m=createBase(donor,g);state.m=m;
      if(v.operation==='uv0-donor-tuned'){m.color.setRGB(.35,.35,.35);m.normalScale.set(0,0);}
     }
    }
   }
  }catch(e){for(const t of result){t.tx?.dispose();t.m?.dispose();t.g?.dispose();}throw e;}
  for(const t of result){if(t.g)t.row.mesh.geometry=t.g;if(t.m)t.row.mesh.material=t.m;}
  rec.active=result;
  render();return true;
 }
 // Release the cloned RGB map too; originals retain their existing Source and ImageBitmap.
 function restore(rec){
  for(const t of rec.active)t.tx?.dispose();
  release(rec);
 }
 return {
  items:groups.map(({id,label,note})=>({id,label,note})),
  async set(id,on){
   if(!on&&alive&&checked.has(id)){
    const rec=checked.get(id);++rec.generation;restore(rec);render();return true;
   }
   return set(id,on);
  },
  dispose(){
   if(!alive)return;alive=false;abort.abort();
   for(const rec of checked.values()){++rec.generation;restore(rec);}
   picture?.close();picture=null;
  },
 };
}
