const SK='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const KP='c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5';
const active=new WeakSet(), req=(ok,msg)=>{if(!ok)throw Error('GR upper-right seat trial: '+msg)};
const near=(a,b,e)=>Math.abs(a-b)<=e;
export function mountUpperRightPipeSupports({T,assembly,sceneSHA,bankPins,packet}){
 req(T?.REVISION==='158'&&assembly?.stats?.wallId==='garage-right'&&sceneSHA===SK&&bankPins?.keeper?.sha256===KP&&!active.has(assembly),'exact compact motion/stock guard');
 const n=assembly.nodes,w=n.get('n470'), j=n.get('n468'), pipe=n.get('n431'), backing=n.get('n246');
 const collar=j?.children?.find(x=>x.isInstancedMesh), brass=pipe?.children?.find(x=>x.isMesh), plate=backing?.children?.find(x=>x.isMesh);
 req(w?.parent===assembly.anchor&&j&&collar?.count===20&&collar.geometry.index.count===1704&&brass?.geometry?.index?.count===7632&&plate?.geometry?.index?.count===6,'exact original pipe, foot donor, or backing source changed');
 req(packet?.length===2&&packet.map(s=>s.terminalInstance).join(',')==='0,9'&&packet.map(s=>s.footDonorInstance).join(',')==='10,19','two authorized endpoints only');
 w.updateWorldMatrix(true,true);
 const floor=new T.Matrix4().copy(w.matrixWorld).invert(), at=new T.Matrix4(), rel=new T.Matrix4(), p=new T.Vector3(), bb=new T.Box3();
 function geomData(o,m){
  const v=o.geometry.attributes.position;
  bb.makeEmpty();
  for(let i=0;i<v.count;i++)bb.expandByPoint(p.fromBufferAttribute(v,i).applyMatrix4(m));
  return bb.clone();
 }
 function collarMatrix(i){collar.getMatrixAt(i,at);return new T.Matrix4().multiplyMatrices(floor,collar.matrixWorld).multiply(at);}
 const pm=new T.Matrix4().multiplyMatrices(floor,plate.matrixWorld);
 const materials=[brass.material,collar.material];
 req(materials.every(m=>m?.isMaterial&&!m.transparent)&&packet.every(s=>near(geomData(plate,pm).min.z,s.wallZ,1.5e-6)),'original solid wall and bronze material pointers required');
 const feet=[],segments=[];
 for(const s of packet){
  const terminal=geomData(collar,collarMatrix(s.terminalInstance)), tm=collarMatrix(s.footDonorInstance);
  req(s.endRingWall.length===24&&near(terminal.min.z-s.wallExtents[1],.000025,1.5e-6)&&terminal.getCenter(p).distanceTo(new T.Vector3(...s.centerWall,p.z))<1.5e-6,'terminal was moved or decoded incorrectly');
  tm.premultiply(new T.Matrix4().makeTranslation(...s.copyTranslationWall));
  const foot=collar.geometry.clone().applyMatrix4(tm);foot.computeBoundingBox();
  req(near(foot.boundingBox.min.z-s.wallZ,.000025,1.5e-6)&&near(s.wallExtents[0]-foot.boundingBox.max.z,.000025,1.5e-6),'copied original foot seat drift');
  feet.push(foot);
  const ring=s.endRingWall,L=s.wallExtents[0],H=s.wallExtents[1],c=s.centerWall;
  const pos=[],norm=[],uv=[],idx=[];
  const push=(x,y,z,a,b,d,u,v)=>{pos.push(x,y,z);norm.push(a,b,d);uv.push(u,v);};
  for(let j=0;j<=24;j++){
   const [x,y]=ring[j%24],l=Math.hypot(x-c[0],y-c[1]),a=(x-c[0])/l,b=(y-c[1])/l;
   for(const z of [L,H])push(x,y,z,a,b,0,j/24,z===L?0:(H-L)/.055);
  }
  for(let j=0;j<24;j++){const x=j*2;idx.push(x,x+2,x+1,x+2,x+3,x+1);}
  for(const [z,sign] of [[L,-1],[H,1]]){
   const k=pos.length/3;
   for(const [x,y] of ring)push(x,y,z,0,0,sign,(x-c[0])*55+.5,(y-c[1])*55+.5);
   for(let j=1;j<23;j++)if(sign<0)idx.push(k,k+j+1,k+j);else idx.push(k,k+j,k+j+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);segments.push(g);
 }
 function merge(a){
  const g=new T.BufferGeometry(),names=Object.keys(a[0].attributes);
  req(a.every(x=>Object.keys(x.attributes).join(',')===names.join(',')),'nonmatching signed attributes');
  for(const k of names){const attr=a[0].getAttribute(k),values=a.flatMap(x=>Array.from(x.getAttribute(k).array));
   g.setAttribute(k,new T.BufferAttribute(new attr.array.constructor(values),attr.itemSize,attr.normalized));}
  let skip=0,idx=[];for(const x of a){for(let i=0;i<x.index.count;i++)idx.push(x.index.getX(i)+skip);skip+=x.attributes.position.count;x.dispose();}
  g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 const g=new T.Group();g.name='Detached right upper piping support seat';
 const feetDraw=new T.Mesh(merge(feet),materials[1]), sleeveDraw=new T.Mesh(merge(segments),materials[0]);g.add(feetDraw,sleeveDraw);
 let disposed=false, on=false;active.add(assembly);
 return {set(v){req(!disposed&&typeof v==='boolean','disposed seat trial');if(v===on)return;on=v;if(v)w.add(g);else g.removeFromParent();},
   report(){return {on,drawCount:2,triangles:g.children.reduce((a,b)=>a+b.geometry.index.count/3,0),sourceMaterials:materials.map(x=>x.name)}},
   dispose(){if(disposed)return;g.removeFromParent();feetDraw.geometry.dispose();sleeveDraw.geometry.dispose();on=false;disposed=true;active.delete(assembly);}};
}
