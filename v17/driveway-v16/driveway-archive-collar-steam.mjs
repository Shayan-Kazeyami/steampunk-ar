// Isolated V16 Driveway review only. Current exact collars and unmodified Pass09 steam body.
const PLAN={"base":"881621baafc984236eb9f127318a9bbcfc028c3c","scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","root":"n18656","archiveModel":"968c0416f48d9e5ded74a9bd1763463f7d5e43571cf90c2442cf8bcc4dd602e3","banks":{"keeper":"e3a99e0c4964e41942e22e6a8d40b923560cb848077d9ad05bfc4efd525a25b8","v07_sources":"85210d1f1642d2d84c0893e392311102cdec08de9853b4ca43b7ee1f5867771b","fallback":"798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89","v11-driveway-gauges":"0c995ca11ca7d12025e2c5be9bc3945488d46f5b20e6ef3d3e2b3e3a5ce4fbaf"},"rows":[{"side":"right","sourceCollar":"c0683","origin":[0.26093931,0.1650909,0.04167772],"launchStandoffM":0.005996202767191497,"sourceStandoffM":0.005999996393033745,"rebindingDeltaDepthM":3.7936258422480162e-06,"current":{"z":0.035681517232808505,"tri":329,"currentSeat":"n18841/i23","material":"Bronze","path":[["n18841","V15 Driveway | GPU V80 collars"],["n18656","V15 | Driveway"]],"meshName":"","triVerts":[[0.2620126771433304,0.1660578776470857,0.035620974407374745],[0.2603977092297695,0.1646424791098334,0.035709499776543516],[0.26205723359544136,0.16469680579425094,0.03570949982785445]],"triBary":[0.3160963344159491,0.6651541171000745,0.018749548483976364],"normal":[-0.002122471969235635,0.06483448756910266,0.9978937740733689],"matrix":[0.002202247269451618,-0.06727233529090881,-3.5990175092592835e-05,0,-0.0672723650932312,-0.002202248200774193,-2.0799981736985274e-09,0,-1.1754754041248816e-06,3.5970973840449005e-05,-0.06730837374925613,0,0.2600388824939728,0.16463631391525269,0.025276703760027885,1]},"archive":{"z":0.035677723606966256,"tri":212299,"currentSeat":null,"material":"Driveway_Mobile_Atlas","path":null,"meshName":"Plane046","triVerts":[[0.26034910790622234,0.16600672900676727,0.0356268435716629],[0.26042540185153484,0.16383926570415497,0.03570316359400749],[0.2620434295386076,0.16542671620845795,0.03570316359400749]],"triBary":[0.33333306594659373,0.3333355284919496,0.3333314055614567],"normal":[-0.03335514897474815,0.03399762978517303,0.9988651536648291],"matrix":null}},{"side":"left","sourceCollar":"c0079","origin":[-0.42302461,-0.02110567,0.04167772],"launchStandoffM":0.005983089491479021,"sourceStandoffM":0.005999996320826248,"rebindingDeltaDepthM":1.690682934722687e-05,"current":{"z":0.03569463050852098,"tri":421,"currentSeat":"n18841/i7","material":"Bronze","path":[["n18841","V15 Driveway | GPU V80 collars"],["n18656","V15 | Driveway"]],"meshName":"","triVerts":[[-0.42251048983286904,-0.019951998388263996,0.03561954090136375],[-0.4241256393142724,-0.021367097692782035,0.035709525803545264],[-0.4224661079643365,-0.021312980071051476,0.03570952562335521]],"triBary":[0.16553004052723164,0.3321151499716842,0.5023548095010842],"normal":[-0.0021490181527479644,0.06590353899383528,0.9978236844598685],"matrix":[-1.1705984661602997e-06,3.612082946347073e-05,0.06730837374925613,0,-0.06727264821529388,-0.0021937733981758356,7.304389093576447e-09,0,0.00219377176836133,-0.0672726035118103,3.613978697103448e-05,0,-0.42448410391807556,-0.02138439193367958,0.025276729837059975,1]},"archive":{"z":0.03567772367917375,"tri":206830,"currentSeat":null,"material":"Driveway_Mobile_Atlas","path":null,"meshName":"Plane046","triVerts":[[-0.42250563390553,-0.019955769181251526,0.0356268435716629],[-0.42412363179028034,-0.021360069513320923,0.03570316359400749],[-0.4224445689469576,-0.02200116217136383,0.03570316359400749]],"triBary":[0.33333211983186417,0.3333324557682869,0.333335424399849],"normal":[0.014399267928588609,0.03771260744702518,0.999184877949355],"matrix":null}}]};
function transformRun(vertices,start,n,frame,x0,y0,z0){
  const [x,y,z]=frame.origin,[a,b,c]=frame.basis,k=frame.scale;
  for(let i=start;i<start+n*3;i+=3){
    const dx=(vertices[i]-x0)*k,dy=(vertices[i+1]-y0)*k,dz=(vertices[i+2]-z0)*k;
    vertices[i]=x+dx*a[0]+dy*b[0]+dz*c[0];
    vertices[i+1]=y+dx*a[1]+dy*b[1]+dz*c[1];
    vertices[i+2]=z+dx*a[2]+dy*b[2]+dz*c[2];
  }
}
const X=[["right",[.30932679772377014,-.017052168026566505,.23791805654764175],[[77301,78828],[79660,79664],[79672,79723],[229944,231442],[232309,232318],[232326,232383]],1],["left",[-.3791047930717468,-.2655700147151947,.24272846430540085],[[82981,84528],[85353,85359],[85369,85420],[235736,237216],[238082,238090],[238094,238150]],-1]];
function steam(e,r,frames){
var _=new Float32Array(192),v=new Float32Array(64),y=new Float32Array(64),w=new e.BufferGeometry;w.setAttribute("position",new e.BufferAttribute(_,3).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffFade",new e.BufferAttribute(v,1).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffSize",new e.BufferAttribute(y,1).setUsage(e.DynamicDrawUsage));var x=new e.ShaderMaterial({transparent:!0,depthTest:!0,depthWrite:!1,uniforms:{viewportHeight:{value:720}},vertexShader:"attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}",fragmentShader:"varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}"}),S=new e.Points(w,x);S.name="Valve 020 seam steam simulation",S.frustumCulled=!1,S.visible=!1,S.renderOrder=6,r.add(S),S.onBeforeRender=function(e){return x.uniforms.viewportHeight.value=e.domElement.height};
 const updatePoints=function(e,r){for(var t=r.map(function(r,t){return r>=0&&r<2.95?r:0===t?e%5.1:(e+2.9)%7.3}),n=!1,a=0;a<64;a++){var o=a<38,i=o?a:a-38,s=t[o?0:1]-.033*i,l=s/(o?1.84:1.64),u=2.39996*i,c=1-Math.exp(3.7*-s);if(l<=0||l>=1)v[a]=0;else{n=!0;var d=.024*l,f=l*l*(3-2*l),g=f*(.014*Math.sin(6.2*s+u)+.007*Math.sin(13.4*s-.75*u)),p=f*(.009*Math.sin(5.5*s-u)+.004*Math.cos(11.1*s+.54*u)),m=f*(.012*Math.cos(5.1*s+u)+.005*Math.sin(14.2*s+u));_.set([(o?.324:-.3654)+(o?.069:-.048)*c+Math.cos(u)*d+g,(o?-.0168:-.2653)+.092*l*l+Math.sin(u)*d+p,(o?.183:.185)+.037*c+Math.sin(1.41*u)*d+m],3*a),transformRun(_,3*a,1,frames[o?0:1],o?.324:-.3654,o?-.0168:-.2653,o?.183:.185),v[a]=(r[o?0:1]<2.65?.72:.29)*Math.min(1,14*l)*Math.pow(1-l,1.55),y[a]=.014+.108*l}}S.visible=n;for(var h=0,b=Object.values(w.attributes);h<b.length;h++)b[h].needsUpdate=!0};
 let start=null;let A=[-Infinity,-Infinity], E=[3.4,7.5], last=-Infinity, turns=[0,0], angles=[0,0], lift=[0,0];
 function reset(){start=null;last=-Infinity;A=[-Infinity,-Infinity];E=[3.4,7.5];angles=[0,0];lift=[0,0];S.visible=false;v.fill(0);}
 function turn(name,now){
  if(start===null||!Number.isFinite(now))return false;
  let fired=false;X.forEach(([id],i)=>{if((!name||name===id)&&now-A[i]>2.4){A[i]=now;turns[i]++;fired=true;}});return fired;
 }
 function update(now,tracked=true){
  if(!tracked||!Number.isFinite(now)){reset();return;}
  if(start===null||now<last){reset();start=now;}last=now;
  const u=now-start;for(let i=0;i<2;i++)if(u>=E[i]){if(now-A[i]>5){A[i]=now;turns[i]++;}E[i]=u+(i===0?9.4:11.2);}
  const age=A.map(t=>now-t);
  X.forEach(([, ,,sign],i)=>{const n=age[i]/2.4,a=sign*(.36*Math.sin(u*(i===0?1.45:1.13)+1.4*i)+.08*Math.sin(.73*u+.6*i)),w=n>=0&&n<1?Math.sin(n*Math.PI)**2:0;angles[i]=a*(1-w)+sign*Math.PI*.56*w;
  const t=age[i];lift[i]=1.12*(t>=0&&t<4.3?(1-Math.exp(-6*t))*Math.exp(-1.18*Math.max(0,t-.92)):0)+.012*Math.sin(1.2*u+1.9*i);});
  updatePoints(u,age);
 }
 return {update,turn,reset,count:()=>S.visible?v.reduce((n,a)=>n+(a>0),0):0,
  status:()=>({turns:turns.slice(),ages:A.map(x=>last-x).map(x=>Number.isFinite(x)?x:null),angles:angles.slice(),lift:lift.slice()}),
  dispose(){S.removeFromParent();w.dispose();x.dispose();}};
}

const used=new WeakSet();
const checkDW=(v,s)=>{if(!v)throw Error('Driveway collar steam: '+s);};
const sameDW=(a,b,tol)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=tol);
export function mountDrivewayCollarSteam({T,pair,manifest,variant,sceneSHA,bankPins,cameraOff}){
 checkDW(cameraOff===true&&variant==='compact'&&T.REVISION==='158'&&pair.stats.wallId==='driveway','review is limited to compact camera-off Driveway');
 checkDW(sceneSHA===PLAN.scene&&Object.entries(PLAN.banks).every(([key,value])=>bankPins?.[key]?.sha256===value),'different scene or bank');
 checkDW(!used.has(pair.anchor),'duplicate vapour lease');
 const root=pair.nodes.get(PLAN.root);
 const owner=pair.nodes.get('n18841');
 const data=manifest.walls.driveway.objects.find(x=>x.id==='n18841'),asset=manifest.assets?.kg11;
 checkDW(root?.parent===pair.anchor&&owner?.parent===root&&data?.mesh==='kg11'&&asset?.bank==='keeper'&&asset?.sourceMeshIndex===10&&asset.primitives[0]?.material===0,'changed collar host or mesh source');
 root.updateWorldMatrix(true,true);
 const ir=root.matrixWorld.clone().invert();
 const template=pair.resolvePrimitive('kg11',0,0);
 const actual=PLAN.rows.map(r=>{
  const key=r.current.currentSeat, row=data.instances.find(x=>x.id===key),seat=pair.seats.get(key);
  const part=seat?.items[0];
  checkDW(row&&seat?.items.length===1&&part?.mesh?.isInstancedMesh&&part.mesh.parent===owner&&part.mesh.geometry===template.geometry&&part.mesh.material===template.material&&Number.isInteger(part.index),'missing exact collar '+key);
  const m=new T.Matrix4();
  part.mesh.getMatrixAt(part.index,m);
  if(!sameDW(m.elements,seat.matrix.elements,3e-8))throw Error('Current instance and claimed collar seat disagree');
  const w=ir.clone().multiply(part.mesh.matrixWorld).multiply(m);
  checkDW(sameDW(w.elements,r.current.matrix,2e-8),'collar matrix changed '+key);
  const index=part.mesh.geometry.index,pos=part.mesh.geometry.attributes.position;
  const tri=r.current.tri, vv=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(pos,index.getX(tri*3+i)).applyMatrix4(w));
  checkDW(sameDW(vv.flatMap(v=>v.toArray()),r.current.triVerts.flat(),1e-8),'collar face changed '+key);
  const forward=vv[1].clone().sub(vv[0]).cross(vv[2].clone().sub(vv[0])).normalize();
  const point=vv.reduce((a,v,i)=>a.addScaledVector(v,r.current.triBary[i]),new T.Vector3());
  const src=new T.Vector3(...r.origin);
  checkDW(forward.z>.995&&Math.hypot(src.x-point.x,src.y-point.y)<1e-8&&Math.abs(src.z-point.z-r.launchStandoffM)<2e-8,'forward collar witness changed '+key);
  return {side:r.side,seat:key,frame:{origin:r.origin,scale:.72,basis:[[1,0,0],[0,1,0],[0,0,1]]},launchGap:src.z-point.z};
 });
 const group=new T.Group();
 group.name='V16 review | Driveway original decorative collar vapour';
 const donor=steam(T,group,actual.map(x=>x.frame));
 checkDW(group.children.length===1&&group.children[0].isPoints,'unexpected donor construction');
 group.children[0].name='Driveway | 64 archived decorative puffs';
 root.add(group);used.add(pair.anchor);
 let closed=false,last=0;
 function sample(t){
  checkDW(!closed&&Number.isFinite(t)&&t>=last,'bad detached steam timeline');
  donor.update(t,true);last=t;
  return donor.count();
 }
 function reset(){
  checkDW(!closed,'disposed steam');
  donor.reset();last=0;
 }
 function dispose(){
  if(closed)return;
  closed=true;try{donor.dispose();}finally{group.removeFromParent();used.delete(pair.anchor);}
 }
 function read(){
  const attrs=group.children[0]?.geometry?.attributes;
  const f=attrs?.puffFade?.array;
  return {name:'Decorative steam; no sparks or mechanical turn',sideCounts:f?[Array.from(f.slice(0,38)).filter(x=>x>0).length,Array.from(f.slice(38)).filter(x=>x>0).length]:[0,0],capacity:64,sparks:0,seconds:last,cols:actual.map(x=>[x.seat,x.launchGap]),disposed:closed,turns:donor.status().turns};
 }
 return {sample,reset,dispose,read};
}

