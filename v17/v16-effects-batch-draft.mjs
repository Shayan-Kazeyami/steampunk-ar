const active=new WeakSet();
const names={'garage-right':'Garage Right','garage-left':'Garage Left',narrow:'Narrow',house:'House','left-side':'Left Side','right-side':'Right Side',driveway:'Driveway'};
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<10);
const fract=x=>x-Math.floor(x);
const vs='attribute float alphaIn; attribute float radius; varying float a; uniform float heightPx; void main(){a=alphaIn; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(radius*heightPx*projectionMatrix[1][1]/max(.05,-mv.z),1.,40.);}';
const fs='varying float a; uniform bool steam; void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p); if(d>1.||a<.002)discard; float f=steam?exp(-3.6*d)*(1.-smoothstep(.55,1.,d)):1.-smoothstep(.3,1.,d); gl_FragColor=vec4(steam?vec3(.88,.89,.87):vec3(1.,.55,.14),a*f);}';
export function mountV16EffectsBatch({T,assembly,wallId,rootId,data,cameraOff,enabled=false,viewportHeight=()=>720,ownerDepth=()=>0}){
 if(!enabled||cameraOff!==true)throw Error('Requires the opt-in camera-off draft');
 const root=assembly?.nodes?.get(rootId), rows=data?.walls?.[names[wallId]];
 if(!root?.isObject3D||!Array.isArray(rows)||active.has(root))throw Error('Missing root, effect scope, or duplicate lease');
 if(rows.some(r=>!vec(r.position)||!vec(r.direction)||!['spark','steam'].includes(r.effect)||!['draft','detached','toggle','default','hold'].includes(r.state)))throw Error('Bad effect data');
 root.updateWorldMatrix(true,true);
 const list=rows.filter(x=>x.state!=='default'&&x.state!=='hold').map((r,i)=>{
  const found=assembly.nodes.get(String(r.owner).split(' ')[0]),owner=found?.isObject3D&&found!==root?found:null;
  const origin=new T.Vector3(...r.position);
  return {...r,owner,origin,d:new T.Vector3(...r.direction).normalize(),seed:i+1,
   start:owner?root.worldToLocal(owner.getWorldPosition(new T.Vector3())):null};
 });
 const group=new T.Group();group.name='V17 effects placement review';root.add(group);active.add(root);
 const up=new T.Vector3(0,1,0),x=new T.Vector3(1,0,0),world=new T.Vector3(),side=new T.Vector3(),cross=new T.Vector3(),o=new T.Vector3();
 const batches=['spark','steam'].flatMap(k=>{
  const jets=list.filter(r=>r.effect===k),steam=k==='steam',n=steam?24:18;
  if(!jets.length)return [];
  const g=new T.BufferGeometry(),p=new Float32Array(jets.length*n*3),a=new Float32Array(jets.length*n),z=new Float32Array(a.length);
  for(const [key,array,size] of [['position',p,3],['alphaIn',a,1],['radius',z,1]])g.setAttribute(key,new T.BufferAttribute(array,size).setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({uniforms:{heightPx:{value:720},steam:{value:steam}},vertexShader:vs,fragmentShader:fs,transparent:true,depthTest:true,depthWrite:false,blending:steam?T.NormalBlending:T.AdditiveBlending});
  const points=new T.Points(g,mat);points.frustumCulled=false;points.name=k;points.renderOrder=steam?10:11; group.add(points);
  return [{jets,steam,n,g,p,a,z,mat,points}];
 });
 let disposed=false;
 function tick(sec,{visible=true,nativeSteam=false}={}){
  if(disposed||!Number.isFinite(sec))return false;
  group.visible=visible;if(!visible)return false;
  root.updateWorldMatrix(true,false);
  for(const b of batches){
   b.mat.uniforms.heightPx.value=viewportHeight();let shown=false;
   for(const [i,r] of b.jets.entries()){
    o.copy(r.origin);
    if(r.owner){o.add(root.worldToLocal(r.owner.getWorldPosition(world)).sub(r.start));const dz=ownerDepth(r.owner);if(Number.isFinite(dz))o.z+=dz;}
    side.crossVectors(r.d,Math.abs(r.d.y)<.95?up:x).normalize();cross.crossVectors(r.d,side).normalize();
    for(let j=0;j<b.n;j++){
     const k=i*b.n+j,h=r.seed*.617+j*.379,rad=6.2831853*fract(h);
     // Offset each spark emitter's short burst. Steam spreads as it rises.
     const t=b.steam?fract(sec*.64+h*.618):fract(sec*(.73+fract(r.seed*.37)*.26)+r.seed*.29-j*.006);
     const v=b.steam?t:Math.min(1,t/.22),speed=.76+fract(h*2.7)*.42;
     const dt=(b.steam?.105:.063)*v*speed,dy=(b.steam?.093:-.026)*v*v;
     const s=(b.steam?.037:.010)*v*(.22+fract(h*2.7));
     const u=Math.cos(rad)*s,w=Math.sin(rad)*s;
     b.p[k*3]=o.x+r.d.x*dt+side.x*u+cross.x*w;
     b.p[k*3+1]=o.y+r.d.y*dt+side.y*u+cross.y*w+dy;
     b.p[k*3+2]=o.z+r.d.z*dt+side.z*u+cross.z*w;
     b.a[k]=(b.steam&&nativeSteam&&r.state==='toggle')?0:b.steam?.30*Math.sin(Math.PI*t)*Math.pow(1-t,.9):v<1?.71*(1-v)*(1-Math.exp(-v*20)):0;
     b.z[k]=b.steam?.012+.038*v:(.0025+fract(h*3.9)*.0015)*(1-.32*v);shown||=b.a[k]>.002;
    }
   }
   for(const attr of Object.values(b.g.attributes))attr.needsUpdate=true;
   b.points.visible=shown;
  }
  return batches.length>0;
 }
 return Object.freeze({tick,counts:{selected:rows.length,draft:list.length,native:rows.filter(r=>r.state==='default').length,held:rows.filter(r=>r.state==='hold').length,tracked:list.filter(r=>r.owner).length},
  hide(){group.visible=false;},dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const b of batches){b.g.dispose();b.mat.dispose();}active.delete(root);}});
}
