const scenePin='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const bankPin='ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052';
const pHash='20f98937e68289e450b137e895b5d91d9e6a0fdf7016cbbb85a59ef3f6a8943f', iHash='18689a54c1ff754be58500b2ed77a6c75b025be96f6d01fef89c42da1c953f34';
const installed=new WeakSet();
const posePIN={"n641":[0.48537422285483695,0.001980982633707168,-7.632891388571628e-11,0,2.490361886071523e-10,-4.187618581990949e-08,0.49679404497146445,0,0.001980982390441696,-0.485374163250687,-4.09145644591581e-08,0,-7.914326663022945e-07,0.44259998389903754,0.162154807747871,1],"n643":[0.48537422285483695,0.001980982633707168,-7.632891388571628e-11,0,2.490361886071523e-10,-4.187618581990949e-08,0.49679404497146445,0,0.001980982390441696,-0.485374163250687,-4.09145644591581e-08,0,-0.4689191227221735,-2.602323304401466e-06,0.16215469664661875,1],"n644":[-0.48537422268141145,-0.0019810251254626546,7.632533204761923e-11,0,2.490361886071523e-10,-4.187618581990949e-08,0.49679404497146445,0,-0.0019810248822024006,0.4853741630772615,4.0914564465840115e-08,0,0.468917600735954,-2.537478682729244e-06,0.1621547553989644,1],"n689":[0.48537422285483695,0.001980982633707168,-7.632891388571628e-11,0,2.490361886071523e-10,-4.187618581990949e-08,0.49679404497146445,0,0.001980982390441696,-0.485374163250687,-4.09145644591581e-08,0,-0.00071966607356444,0.3361273407936096,0.17889641225337982,1]};
const currentEdges={n641:'1852cb996f59a800d89a2caf9ffcee7de524b25275680f65e747281cea2e16eb',n643:'ccc221772f536780ec97ce0491c3127ebb8f794f97262b78893d1d0d5b6cd3dc',n644:'415638b7502dacd61255f312866e9b5d02c29983a139170e8c81c513a17ebee8',n689:'cf3b0746766a4736d91830b32da583dd2aeb58c6633b27490d0d8311135ce9ec'};
const required=(v,m)=>{if(!v)throw Error('GL inner top '+m)};
async function hash(a){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');}
export async function prepareGLTopInner({T,assembly,manifest,sceneSHA,banks,still,cameraOff}){
 required(cameraOff===true&&sceneSHA===scenePin&&banks?.fallback?.sha256===bankPin&&assembly?.stats?.wallId==='garage-left'&&still()&&!installed.has(assembly),'review gate');
 const node=assembly.nodes.get('n3960'),donor=assembly.nodes.get('n471');
 const rows=new Map(manifest.walls['garage-left'].objects.map(r=>[r.id,r]));
 required(node?.parent===assembly.anchor&&donor?.parent===node&&node.position.toArray().every((v,i)=>v===[0,1.15,0][i])&&
 node.quaternion.toArray().every((v,i)=>v===[0,0,0,1][i])&&node.scale.toArray().every(v=>v===1),'mount transform');
 required(rows.get('n471')?.mesh==='m134'&&rows.get('n641')?.mesh==='m278'&&rows.get('n689')?.mesh==='m326','structural owner IDs');
 const [source]=donor.children.filter(o=>o.isMesh),GP=source?.geometry?.attributes?.position,map=source?.geometry?.attributes?.uv;
 required(source?.geometry.index.count===6&&GP?.count===4&&map?.count===4&&source.material?.side===T.DoubleSide&&source.material.depthWrite&&!source.material.transparent
 &&source.material.map?.wrapS===T.RepeatWrapping&&source.material.map?.wrapT===T.RepeatWrapping&&await hash(GP.array)===pHash&&await hash(Uint32Array.from(source.geometry.index.array))===iHash,'n471 exact bronze or 2T chart drift');
 node.updateWorldMatrix(true,true);
 const relative=node.matrixWorld.clone().invert();
 const held=[];
 for(const [id,digest] of Object.entries(currentEdges)){
  const owner=assembly.nodes.get(id), items=owner?.children?.filter(o=>o.isMesh)??[];
  const fits=(o)=>relative.clone().multiply(o.matrixWorld).elements.every((v,i)=>Math.abs(v-posePIN[id][i])<2e-7);
  const identities=await Promise.all(items.map(async o=>[o,await hash(o.geometry.attributes.position.array)]));
  const hit=identities.filter(([o,q])=>q===digest&&fits(o));
  required(hit.length>0,'exact warm edge geometry and fixed relative pose '+id);
  held.push(...hit.map(([o])=>[o,o.geometry,owner,fits]));
 }
 const pinned=()=>still()&&donor.parent===node&&source.parent===donor&&source.visible&&source.geometry.attributes.position===GP&&source.geometry.attributes.uv===map&&held.every(([o,g,owner,fits])=>o.parent===owner&&o.geometry===g&&fits(o));
 required(pinned()&&!installed.has(assembly),'stale gap visit');
 const red=[-0.437841,.437828]; // exact current near lip contacts at x; round toward the measured fascia underlap
 const x0=Math.min(...Array.from({length:4},(_,i)=>GP.getX(i))),x1=Math.max(...Array.from({length:4},(_,i)=>GP.getX(i))),z0=Math.min(...Array.from({length:4},(_,i)=>GP.getZ(i))),z1=Math.max(...Array.from({length:4},(_,i)=>GP.getZ(i))),y0=GP.getY(0);
 const aux=Array.from({length:4},(_,i)=>[GP.getX(i),GP.getZ(i),map.getX(i),map.getY(i)]),uvAt=(x,z)=>{
  const A=aux.find(a=>a[0]===x0&&a[1]===z0),B=aux.find(a=>a[0]===x1&&a[1]===z0),C=aux.find(a=>a[0]===x0&&a[1]===z1);
  required(A&&B&&C,'source affine span');
  return [2,3].map(i=>A[i]+(x-x0)/(x1-x0)*(B[i]-A[i])+(z-z0)/(z1-z0)*(C[i]-A[i]));
 };
 const pos=[],uv=[],normal=[],indices=[];
 // Only the two spans missing between the inner fascia's existing side lips. Reuse n471's recessed depth and exact bronze chart.
 for(const [lo,hi] of [[red[0],x0],[x1,red[1]]]){
  const i=pos.length/3;
  for(const [x,z] of [[lo,z0],[hi,z0],[lo,z1],[hi,z1]]){pos.push(x,y0,z);uv.push(...uvAt(x,z));normal.push(0,-1,0);}
  indices.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 const sideSpans=[
  [-1,[-.43784263,.25656654,.13415373],[-.43783264,y0,.13415374],[-.43783810,.25656654,.16382956],[-.43783910,y0,.16382958]],
  [ 1,[ .43783319,.25657691,.13415373],[ .43784313,y0,.13415374],[ .43783333,.25657691,.16382964],[ .43783232,y0,.16382965]],
 ];
 for(const [sign,a,b,c,d] of sideSpans){
  const i=pos.length/3;
  for(const P of [a,b,c,d]){pos.push(...P); uv.push(...uvAt(x0+(P[1]-a[1]),P[2]));normal.push(-sign,0,0);}
  if(sign<0)indices.push(i,i+1,i+2,i+2,i+1,i+3);else indices.push(i,i+2,i+1,i+2,i+3,i+1);
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeBoundingSphere();
 const m=new T.Mesh(geom,source.material);m.name='GL | 8T opaque upper inner top and side liner (review)';m.castShadow=false;m.receiveShadow=false;
 let on=false,closed=false;installed.add(assembly);
 return {
  set(v){required(!closed&&(!v||pinned()),'stale candidate');if(v)node.add(m);else m.removeFromParent();on=v;return on;},
  mesh:m,
  report:()=>({active:on,cameraOff:true,root:'n3960',beam:'n641',donor:'n471',addedTriangles:8,topTriangles:4,shortInnerSideTriangles:4,rearPanelBasis:"n689 authored upper backer edges; side finish shares original n471",passingSourceCoverageOnly:true,depth:[z0,z1],y:y0,unchangedCenter:[x0,x1],twoSeparateOutsideCenterSpans:[[red[0],x0],[x1,red[1]]] }),
  dispose(){if(closed)return;closed=true;on=false;m.removeFromParent();geom.dispose();installed.delete(assembly);}
 };
}
