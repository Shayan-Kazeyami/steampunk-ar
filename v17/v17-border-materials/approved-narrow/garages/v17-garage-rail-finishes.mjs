// Detached V17 camera-off Narrow donor finish review. No AR or deployment.
const PIN='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const GR='81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a';
const GL='ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052';
const RIMS={n641:[0,1,2,3],n642:[0,1,2,3],n643:[0,1,13,14],n644:[0,1,13,14]};
const GR_POS=['38a478f6474502f783de50a2ff26c2ff20d4de570ec87dbf64067fabb9bace7c','35f3ee750da070f3bebd365c56adf2f05d1002bcd6d6882e60c2af59477afc67'];
const GR_IDX=['beabe77b25fc7e5a071d0a192247b359a3b863b2ca9ee52aa6de0e1d7b7eec43','a1f853bb64262f6e68da34cc535c36f26bbda5f5054cca1b84ec1501f70dfa6b'];
const active=new WeakSet();
const check=(p,msg)=>{if(!p)throw Error('Garage border review: '+msg);};
const digest=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(x=>x.toString(16).padStart(2,'0')).join('');
const equal=(a,b)=>a?.length===b?.length&&a.every((v,i)=>Object.is(v,b[i]));
const attrs=['position','normal','uv','uv1'];
const maps=['map','normalMap','roughnessMap','metalnessMap'];
const isSurface=m=>m?.isMeshStandardMaterial===true&&maps.every(k=>m[k]?.isTexture===true)&&!m.transparent&&!m.alphaTest&&m.depthWrite;
export async function prepareV17NarrowGarageBorders({T,assembly:a,manifest,sceneSHA,wallId,bankSHA,variant,cameraOff,tiles,replaceRightCenter=false,still=()=>true,redraw=()=>{}}){
 check(T?.REVISION==='158'&&sceneSHA===PIN&&variant==='compact'&&cameraOff===true&&still()&&a?.stats?.wallId===wallId,'wrong preview scene');
 check((wallId==='garage-right'&&bankSHA===GR)||(wallId==='garage-left'&&bankSHA===GL),'wrong bank');
 const root=a.nodes.get(wallId==='garage-right'?'n470':'n3960'), rows=manifest.walls[wallId]?.objects;
 check(root?.parent===a.anchor&&!active.has(root),'owner missing or busy');
 const created=[], targets=[], textures=new Map();
 check(tiles?.dark?.isMeshPhysicalMaterial&&tiles?.bronze?.isMeshStandardMaterial,'authenticated Narrow material pair required');
 const getTile=(kind,stock)=>{
  const m=tiles[kind].clone();created.push(m);
  m.side=stock.side;m.depthWrite=stock.depthWrite;m.depthTest=stock.depthTest;
  for(const k of maps){
   const t=m[k];if(!t)continue;
   if(!textures.has(t)){const n=t.clone();n.channel=3;n.needsUpdate=true;created.push(n);textures.set(t,n);}
   m[k]=textures.get(t);
  }
  return m;
 };
 const make=(q,kinds)=>{
  const g=q.geo.index?q.geo.toNonIndexed():q.geo.clone();created.push(g);
  check(!g.hasAttribute('uv3')&&!g.hasAttribute('tangent'),'unexpected UV3 or tangent basis');
  const p=g.getAttribute('position'), uv=new Float32Array(p.count*2), order=[[],[],[]];
  const point=new T.Vector3(), inverse=a.anchor.matrixWorld.clone().invert(), matrix=new T.Matrix4().multiplyMatrices(inverse,q.d.matrixWorld);
  for(let i=0;i<p.count;i++){
   const k=kinds[Math.floor(i/3)];order[k].push(i);if(k===0)continue;
   point.fromBufferAttribute(p,i).applyMatrix4(matrix);
   const repeat=k===1?6.477:1.043;
   uv[2*i]=point.x*repeat;uv[2*i+1]=point.y*repeat;
  }
  g.setAttribute('uv3',new T.BufferAttribute(uv,2));g.setIndex(order.flat());g.clearGroups();
  let start=0;const materials=[];
  for(const [k,index] of order.entries())if(index.length){g.addGroup(start,index.length,materials.length);start+=index.length;materials.push(k===0?q.material:getTile(k===1?'dark':'bronze',q.material));}
  return {...q,newGeo:g,newMat:materials};
 };
 a.anchor.updateWorldMatrix(true,true);
 const face=(id,asset,p,mat,parent)=>{
  check(rows.some(x=>x.id===id&&x.mesh===asset&&x.parent===parent)&&manifest.assets[asset]?.primitives[p]?.material===mat,'manifest drift '+id);
  const h=a.nodes.get(id),ref=a.resolvePrimitive(asset,p,mat),d=h?.children.filter(x=>x.isMesh&&!x.isInstancedMesh)[p];
  check(h?.parent===a.nodes.get(parent)&&d&&ref&&d.visible,'owner drift '+id);return {h,ref,d,geo:d.geometry,material:d.material};
 };
 try{
 if(wallId==='garage-right'){
  const rim=face('n30','m9',0,2,'n470'),center=face('n30','m9',1,195,'n470');
  const dark=face('n443','m120',0,3,'n445');
  check(center.material===dark.material&&center.material.name==='Dark Metal Marked.001'&&center.material.map.name==='c6bba483d399584c4cc96fd07bfbc7ed032eb219542611b4a3b9b5683635efa8','authored dark restore must already be active');
  check(rim.material===rim.ref.material&&rim.material.name==='Bronze Rugged Cast Metal.004'&&rim.material.map.name==='a4dda865545d418b53175b1b8aad467549e6882b3fe86bf526f2bf7c5e4b65e7'&&rim.material.map.wrapS===T.RepeatWrapping&&rim.material.map.wrapT===T.RepeatWrapping,'GR original repeat rim drift');
  for(const [i,q] of [rim,center].entries()){
   check(q.geo===q.ref.geometry&&isSurface(q.material)&&await digest(q.geo.getAttribute('position').array)===GR_POS[i]&&await digest(Uint16Array.from(q.geo.index.array))===GR_IDX[i],'GR geometry/material drift');
   if(i===0||replaceRightCenter)targets.push(make(q,Array.from({length:q.geo.index.count/3},(_,j)=>i===0?(j<60?2:0):(j>=32?1:0))));
  }
 }else{
  const donor=face('n472','m135',0,26,'n3960');
  check(donor.ref.material===donor.material&&donor.geo===donor.ref.geometry&&isSurface(donor.material)&&donor.material.map.name==='7700a0d9054534682d1c424ef3ddff2bebac4d3ddbc2d95d70cc298950479532'&&maps.every(k=>donor.material[k].channel===1&&donor.material[k].wrapS===T.RepeatWrapping&&donor.material[k].wrapT===T.RepeatWrapping),'GL original bronze maps/UV1 binding drift');
  let steel=null;
  for(const [i,[id,rim]] of Object.entries(RIMS).entries()){
   const q=face(id,'m'+(278+i),0,195,'n689');
   check(isSurface(q.material)&&q.material.name==='V15 | Perimeter Dark Metal | Authored Steel Repeat'&&q.material.map.channel===2&&q.geo.index===null&&!q.geo.groups.length&&q.geo.getAttribute('uv2')?.count===54,'GL signed steel lease not active');
   const expect=q.ref.geometry.toNonIndexed();
   try{check(attrs.every(k=>equal(q.geo.getAttribute(k)?.array,expect.getAttribute(k)?.array)),'GL decoded face order/material UV drift');}finally{expect.dispose();}
   if(!steel)steel=q.material;
   check(steel===q.material,'GL steel lease split');
   const front=q.geo.getAttribute('normal'),kinds=Array.from({length:18},(_,j)=>rim.includes(j)?2:front.getY(j*3)>.999?1:0);
   check(kinds.filter(k=>k===1).length===6&&kinds.filter(k=>k===2).length===4,'GL front/return ordinals drift');
   targets.push(make(q,kinds));
  }
 }
 check(still()&&!active.has(root)&&targets.every(q=>q.d.geometry===q.geo&&q.d.material===q.material),'lease drift before mount');
 active.add(root);
 }catch(e){for(const x of created)x.dispose();throw e;}
 let on=false,dead=false;
 return {
  set(v){
   check(!dead&&typeof v==='boolean','invalid state');
   if(v===on)return;
   check(!v||still(),'stale visit');
   check(targets.every(q=>q.d.geometry===(on?q.newGeo:q.geo)&&q.d.material===(on?q.newMat:q.material)),'another owner changed a border');
   for(const q of targets){q.d.geometry=v?q.newGeo:q.geo;q.d.material=v?q.newMat:q.material;}
   on=v;redraw();
  },
  dispose(){if(dead)return;dead=true;for(const q of targets)if(q.d.geometry===q.newGeo&&q.d.material===q.newMat){q.d.geometry=q.geo;q.d.material=q.material;}for(const x of created)x.dispose();active.delete(root);redraw();},
  report(){const left=wallId==='garage-left';return {wall:wallId,on,centerFaces:left?24:replaceRightCenter?16:0,rimFrontFaces:left?16:60,extraDraws:on?(left?8:replaceRightCenter?2:1):0,transformsChanged:0,drawsTouched:targets.length};}
 };
}
