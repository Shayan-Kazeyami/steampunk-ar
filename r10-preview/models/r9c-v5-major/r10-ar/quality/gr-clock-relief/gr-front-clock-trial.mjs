import {R10_PIN,r12Asset} from '../../r10-asset-pin.mjs?v=r12-assets';

const SIDE_CLOCK = '1242ad074610d62b48d98c05380116761e4736ae2932a1f97dbc26b7823e8144';
const MATERIAL = 0;
const HANDS = 4213;
const TILT = [.7071065902709961,0,0,.7071069478988647];
const STOCK_TRANSLATION = [0,-.033039554953575134,-4.9014232672561775e-8];
const STOCK_SCALE = [.9999998807907104,.9999999403953552,1];
const SPACERS = {node:4625,id:'R6C-GR-clock-spacers',parent:5004,mesh:313,view:394,
  vertices:200,indices:528,sha:'410f298beccc0012e55c50fb23bc9ef2481996ba4037af624b01b6124dcc5474'};
const ROTORS = [
 {node:4202,id:'n325',parent:HANDS,mesh:263,view:337,vertices:6746,indices:32640,
  sha:'178c96542ddc7af43ff7686db1d39f6af58f6df68a36e3ecbc84791e712cf131',profile:[.2222,.22104035251475754,.221255]},
 {node:4210,id:'n332',parent:HANDS,mesh:269,view:343,vertices:5881,indices:21564,
  sha:'61dce20d57aa2052e03c66adbb02bb02dc4f21509eab6dc43b16e2b255d0e425',profile:[.22698,.2275845952978512,.227515]},
];
const PIVOT = [0,-.09475907502686202,.17902908138036125];
const SHIFT = -.04579901;
const leases = new WeakSet();
const near = (a,b) => a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<2e-7);

async function digest(bytes) {
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
  .map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function fetchPinned(name,length,sha,signal) {
 const response=await fetch(r12Asset(name),{signal,credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('Front clock trial payload unavailable');
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength!==length||await digest(bytes)!==sha)throw Error('Front clock trial payload changed');
 return bytes;
}
async function spacerGeometry(T,signal) {
 const [meta,bytes]=await Promise.all([
  fetchPinned('gr-clock-spacer-relief.json',1462,'c6f37780e878cce8e9e94cff99ad92e020a3184d402354dcea136d23b682da73',signal),
  fetchPinned('gr-clock-spacer-relief.bin',26656,'9f9f6800f486fe39f66d04c2ad2a5b527c9c4aa557c8b42cd58faba9c55f63ae',signal),
 ]);
 const layout=JSON.parse(new TextDecoder().decode(meta)).layout;
 const geometry=new T.BufferGeometry();
 geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes,layout.index.byteOffset,layout.index.count),1));
 const uv={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',TEXCOORD_2:'uv2',TEXCOORD_3:'uv3'};
 for(const [raw,name] of Object.entries(uv)){
  const {byteOffset,count,itemSize}=layout[raw];
  geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(bytes,byteOffset,count*itemSize),itemSize));
 }
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}

function reliefGeometry(T,mesh,toWall,toMesh,profile) {
 const geometry=mesh.geometry.clone();
 const pos=geometry.getAttribute('position'), norm=geometry.getAttribute('normal');
 const p=new T.Vector3(),n=new T.Vector3();
 const normalToWall=new T.Matrix3().getNormalMatrix(toWall),normalToMesh=new T.Matrix3().getNormalMatrix(toMesh);
 const [anchor,raw,target]=profile.map(z=>z+SHIFT);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(toWall);
  const profilePosition=(p.z-anchor)/(raw-anchor);
  const u=Math.max(0,Math.min(1,profilePosition));
  if(u===0)continue;
  p.z+=(target-raw)*u*u;
  p.applyMatrix4(toMesh);pos.setXYZ(i,p.x,p.y,p.z);
  n.fromBufferAttribute(norm,i).applyMatrix3(normalToWall);
  if(profilePosition<=1)n.z/=1+2*u*(target-raw)/(raw-anchor);
  n.applyMatrix3(normalToMesh).normalize();norm.setXYZ(i,n.x,n.y,n.z);
 }
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}

export async function mountGarageRightFrontClockTrial({
 T,gltf,root,assetSHA256,clockSHA256,readBufferView,signal,isCurrent,
}){
 const live=()=>isCurrent?.()&&!signal?.aborted;
 if(T?.REVISION!=='158'||assetSHA256!==R10_PIN.sha256||clockSHA256!==SIDE_CLOCK||
    root?.userData.sourceId!=='n470'||gltf?.scene.children[0]!==root||!live()||leases.has(root))return null;
 if(typeof readBufferView!=='function')throw Error('Front clock trial reader missing');
 leases.add(root);
 const candidates=[];
 let installed=false;
 try {
  const parser=gltf.parser;
  const json=parser.json;
  const [clock,anchor]=await Promise.all([parser.getDependency('node',HANDS),parser.getDependency('node',5004)]);
  if(anchor!==root||clock.parent!==root||clock.userData.sourceId!=='n335'||
     !near(clock.position.toArray(),[0,-.09475910663604736,.21375276148319244])||
     !near(clock.scale.toArray(),[.48017752170562744,1.3719356060028076,.48017746210098267])||
     !near(clock.quaternion.toArray(),TILT))throw Error('Front clock frame changed');
  const busy=new Set((json.animations??[]).flatMap(clip=>clip.channels.map(channel=>channel.target.node)));
  const components=await Promise.all([SPACERS,...ROTORS].map(async part=>{
   const node=json.nodes[part.node];
   const primitive=json.meshes[part.mesh]?.primitives[0];
   const mesh=await parser.getDependency('node',part.node);
   const parent=part.parent===5004?root:clock;
   if(busy.has(part.node)||node?.extras?.sourceId!==part.id||node.mesh!==part.mesh||
      !json.nodes[part.parent].children.includes(part.node)||mesh.parent!==parent||
      !mesh.isMesh||mesh.isInstancedMesh||!mesh.matrixAutoUpdate||!mesh.visible||
      mesh.material?.name!=='Bronze'||primitive?.material!==MATERIAL||
      !near(mesh.position.toArray(),part.profile?STOCK_TRANSLATION:[0,0,-.03639611974358559])||
      !near(mesh.scale.toArray(),part.profile?STOCK_SCALE:[1,1,1])||
      !near(mesh.quaternion.toArray(),[0,0,0,1])||
      mesh.geometry.attributes.position.count!==part.vertices||mesh.geometry.index?.count!==part.indices||
      primitive.extensions?.KHR_draco_mesh_compression?.bufferView!==part.view||
      await digest(await readBufferView(part.view))!==part.sha)throw Error('Front clock source changed '+part.id);
   return {part,mesh,stock:mesh.geometry,material:mesh.material};
  }));
  const spacers=await spacerGeometry(T,signal);
  candidates.push(spacers);
  if(!live())return null;
  clock.updateMatrix();
  const parent=clock.matrix.clone();
  const inverse=parent.clone().invert();
  const [base,...rotors]=components;
  for(const row of rotors){
   row.mesh.updateMatrix();
   row.rest=row.mesh.matrix.clone();
   row.toWall=parent.clone().multiply(row.rest);
   row.relief=reliefGeometry(T,row.mesh,row.toWall,row.toWall.clone().invert(),row.part.profile);
   candidates.push(row.relief);
  }
  base.mesh.geometry=spacers;
  for(const row of rotors){row.mesh.geometry=row.relief;row.mesh.matrixAutoUpdate=false;}
  installed=true;
  const hinge=new T.Matrix4().makeTranslation(...PIVOT),hingeInverse=hinge.clone().invert();
  const turn=new T.Matrix4(),draw=new T.Matrix4();
  let closed=false;
  function dispose(){
   if(closed)return;
   closed=true;
   for(const row of components)row.mesh.geometry=row.stock;
   for(const row of rotors){row.mesh.matrix.copy(row.rest);row.mesh.matrixAutoUpdate=true;row.mesh.matrixWorldNeedsUpdate=true;}
   for(const geometry of candidates)geometry.dispose();
   leases.delete(root);
  }
  return Object.freeze({
   sample(seconds){
    if(closed||!Number.isFinite(seconds)||seconds<0)return;
    if(components.some(row=>row.mesh.material!==row.material)){dispose();return;}
    const theta=.145*Math.sin(2.16*seconds);
    if(theta===0){
     for(const row of rotors){row.mesh.matrix.copy(row.rest);row.mesh.matrixWorldNeedsUpdate=true;}
     return;
    }
    draw.copy(inverse).multiply(hinge).multiply(turn.makeRotationZ(theta)).multiply(hingeInverse);
    for(const row of rotors){row.mesh.matrix.copy(draw).multiply(row.toWall);row.mesh.matrixWorldNeedsUpdate=true;}
   },
   report:()=>({owners:ROTORS.map(row=>row.id),fixedSpacerTriangles:448,angleRadians:.145,rateRadiansPerSecond:2.16}),
   dispose,
  });
 }finally{
  if(!installed){for(const geometry of candidates)geometry.dispose();leases.delete(root);}
 }
}
