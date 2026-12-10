import {PINS} from './r7-exterior-draft-data.mjs';
const MODEL='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const KEY=Symbol.for('r7.private.exteriorReview');
const check=(ok,msg)=>{if(!ok)throw Error('R7 exterior draft: '+msg);};
const dig=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)), b=>b.toString(16).padStart(2,'0')).join('');
const LABEL='All staged exterior holdouts (diagnostic)';
const name='review-all-exterior-drafts';
export function createExteriorReview({T,gltf,wall,sha,render=()=>{},diagnostic=false}={}){
 check(diagnostic===true,'separate approval route required');
 check(sha===MODEL&&T?.REVISION==='158'&&PINS[wall],'model/wall pin');
 const plan=PINS[wall];
 const root=gltf.scene.children.find(o=>o.userData?.wall===wall&&o.userData.sourceId===plan.root);
 check(root&&!root[KEY],'unknown root or duplicate exterior lease');
 root[KEY]=true;
 const lease=[];const acquired=[];
 let live=true,generation=0,on=false;
 function stop(){
  for(const v of lease.splice(0).reverse())v();
  on=false;
 }
 function scope(){
  return {wall,enabled:on,draftHiddenTriangles:plan.mask,reviewHighlightTriangles:plan.highlight,productionApproved:false};
 }
 function child(parent,mesh,renderOrder){
  mesh.renderOrder=renderOrder;mesh.name='R7 PRIVATE: '+mesh.name;parent.add(mesh);
 }
 async function mount(row,id){
  const owner=await gltf.parser.getDependency('node',row.node);
  if(!live||id!==generation)return null;
  check(owner?.userData?.sourceId===row.id,'owner '+row.id);
  const assoc=gltf.parser.associations;
  const spec=gltf.parser.json.nodes[row.node];
  check(gltf.parser.json.meshes[spec.mesh]?.primitives?.length>row.primitive,'primitive index '+row.id);
  const realPrims=[owner,...owner.children].filter(o=>o.isMesh);
  const mesh=realPrims.find(o=>assoc.get(o)?.primitives===row.primitive)??realPrims[row.primitive];
  check(mesh?.isMesh&&!mesh.isInstancedMesh&&!Array.isArray(mesh.material),'primitive '+row.id);
  const geo=mesh.geometry, p=geo.attributes.position, I=geo.index;
  check(p&&!p.isInterleavedBufferAttribute&&p.count===row.verts&&I?.count===row.triangles*3,'shape '+row.id);
  root.updateWorldMatrix(true,true);
  const M=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld).elements;
  check(M.every((q,i)=>Math.abs(q-row.matrix[i])<1e-7),'wall matrix '+row.id);
  const [ph,ih]=await Promise.all([dig(Float32Array.from(p.array)),dig(Uint32Array.from(I.array))]);
  if(!live||id!==generation)return null;
  check(ph===row.position&&ih===row.index,'decoded geometry '+row.id);
  return {row,mesh,geo,p,I};
 }
 function bind(b){
  const {row,mesh,geo,p,I}=b;
  if(row.mode==='mask'){
   check(row.partial.length===0&&!mesh.material.transparent&&(geo.groups.length===0||geo.groups.length===1&&geo.groups[0].count===I.count),'mask must target one opaque complete primitive');
   const selected=new Set(row.faces),idx=[],rest=[];
   for(let i=0;i<I.count;i+=3)(selected.has(i/3)?idx:rest).push(I.getX(i),I.getX(i+1),I.getX(i+2));
   check(idx.length===3*selected.size,'mask ordinal count');
   const a=geo.clone(), b=geo.clone();a.clearGroups();b.clearGroups();a.setIndex(rest);b.setIndex(idx);
   a.setDrawRange(0,rest.length);b.setDrawRange(0,idx.length);
   const stock=mesh.material, reverse=stock.clone();
   reverse.side=T.BackSide;
   const depth=new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,side:T.FrontSide});
   const backObject=new T.Mesh(b,reverse),depthObject=new T.Mesh(b,depth);
   backObject.name='preserve reverse face '+row.id;depthObject.name='outward depth-only '+row.id;
   child(mesh,backObject,mesh.renderOrder);child(mesh,depthObject,-10000);
   mesh.geometry=a;
   lease.push(()=>{mesh.remove(backObject,depthObject);if(mesh.geometry===a)mesh.geometry=geo;a.dispose();b.dispose();depth.dispose();reverse.dispose();});
  }else{
   const pts=[];
   for(const f of row.faces)for(let c=0;c<3;c++){const i=I.getX(3*f+c);pts.push(p.getX(i),p.getY(i),p.getZ(i));}
   for(const z of row.partial)for(const tr of z.mask)for(const k of tr){
    const ii=[0,1,2].map(c=>I.getX(3*z.face+c));
    pts.push(ii.reduce((a,i,c)=>a+k[c]*p.getX(i),0),ii.reduce((a,i,c)=>a+k[c]*p.getY(i),0),ii.reduce((a,i,c)=>a+k[c]*p.getZ(i),0));
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   const m=new T.MeshBasicMaterial({color:0xff68dc,transparent:true,opacity:.58,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   const v=new T.Mesh(g,m);v.name='held candidate marker '+row.id;child(mesh,v,20);
   lease.push(()=>{mesh.remove(v);g.dispose();m.dispose();});
  }
 }
 async function set(label,enabled){
  check(label===name,'unknown control');
  if(!live)return false;
  const id=++generation;stop();
  if(!enabled){render();return false;}
  try{
   const b=await Promise.all(plan.rows.map(p=>mount(p,id)));
   if(!live||id!==generation||b.includes(null))return false;
   for(const q of b)bind(q);
   on=true;render();return true;
  }catch(e){
   if(id===generation){stop();render();}
   throw e;
  }
 }
 function dispose(){if(!live)return;live=false;generation++;stop();delete root[KEY];}
 const item={id:name,label:LABEL,note:plan.mask+' exact outward-only draft faces hide color and retain depth; '+plan.highlight+' held candidate triangles appear magenta with original color/depth retained. No optical or AR approval.',defaultEnabled:true};
 return {items:[item],set,dispose,state:scope,ready:Promise.resolve(null)};
}
