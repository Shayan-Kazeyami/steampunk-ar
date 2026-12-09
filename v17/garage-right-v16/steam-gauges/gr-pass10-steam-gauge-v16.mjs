// Detached Garage Right Pass 10 visual trial. No sparks, camera, material, light, or mesh ownership changes.
// Steam's shader/point trajectory bodies below are byte-equal to source R38 module c52ae38170f6fa42eb335b66d6a0cf9bf425f3aaf3af72bac122548c37526a68.
const proof = {"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","route":"garage-right","banks":{"keeper":"c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5","v07_sources":"6d4f767bf6d64efb841c0608d0556a4d990b4917856a2832b58177f9eb423df6","fallback":"81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a","g016":"2a160a9751e1d249d9169a7d7401f05eb73a9e642beec6847215f6ebb3feacf8","v11_watch_g042":"aa894b719b9ca633252e2006b3fa425fb1391a1a5c5505037055f32fb638a1ae"},"valves":[{"id":"n456/keeper-mesh","mesh":"kg09","primitive":0,"face":907,"verts":[[0.3361397126499328,-0.017436497421116998,0.23811453382301467],[0.33891512841507637,-0.01480200708162819,0.23801472072081659],[0.3337179167187258,-0.016045350631060086,0.2385518884925607]],"depthDelta":6.525927392525555e-05,"originalClearance":-0.04953554069907379,"clearance":-0.04960079997299904},{"id":"n457/keeper-mesh","mesh":"kg09","primitive":0,"face":1311,"verts":[[-0.37178827959215843,-0.264912870746387,0.24287728086480576],[-0.37229467197288757,-0.26484547592399943,0.24352871219096253],[-0.3720821516937209,-0.26564440622621316,0.24352921857433074]],"depthDelta":-0.00026986225360642324,"originalClearance":-0.05294550932665426,"clearance":-0.05267564707304784}],"needles":[{"id":"n250","clip":"a11","geometryAsset":"m38","name":"GR recovered | Steam Pressure Gauge.019_Needle","pivot":[0.31256669759750366,-0.12885664403438568,0.13939687609672546],"restQ":[0,0,0,1],"meta":{"gauge_boost_value":24,"gauge_idle_value":12,"gauge_response_seconds":0.9,"gauge_source_angle_degrees":-41.5436694040739,"gauge_tick_angles":[235.31428571428484,192.3999999999993,142.93333333333266,92.14999999999931,41.00000000000017,-8.99999999999983,-59.80000000000075],"gauge_tick_values":[0,5,10,15,20,25,30]}},{"id":"n251","clip":"a12","geometryAsset":"m39","name":"GR recovered | Steam Pressure Gauge.020_Needle","pivot":[-0.28217244148254395,0.003989233635365963,0.1397014707326889],"restQ":[0,0,0,1],"meta":{"gauge_boost_value":27,"gauge_idle_value":15,"gauge_response_seconds":1.2,"gauge_source_angle_degrees":-41.5436694040739,"gauge_tick_angles":[235.31428571428484,192.3999999999993,142.93333333333266,92.14999999999931,41.00000000000017,-8.99999999999983,-59.80000000000075],"gauge_tick_values":[0,5,10,15,20,25,30]}}]};
export const mechanicalNeedleClips=Object.freeze(proof.needles.map(n=>n.clip));
const leases=new WeakMap();
const fail=(v,x)=>{if(!v)throw Error('GR steam preview held: '+x)};
const eq=(a,b,tol=0)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=tol);
function makeSteam(e,r){
 var _=new Float32Array(192),v=new Float32Array(64),y=new Float32Array(64),w=new e.BufferGeometry;w.setAttribute("position",new e.BufferAttribute(_,3).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffFade",new e.BufferAttribute(v,1).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffSize",new e.BufferAttribute(y,1).setUsage(e.DynamicDrawUsage));var x=new e.ShaderMaterial({transparent:!0,depthTest:!0,depthWrite:!1,uniforms:{viewportHeight:{value:720}},vertexShader:"attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}",fragmentShader:"varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}"}),S=new e.Points(w,x);S.name="Valve 020 seam steam simulation",S.frustumCulled=!1,S.visible=!1,S.renderOrder=6,r.add(S),S.onBeforeRender=function(e){return x.uniforms.viewportHeight.value=e.domElement.height};
 const sm=(function(e,r){for(var t=r.map(function(r,t){return r>=0&&r<2.95?r:0===t?e%5.1:(e+2.9)%7.3}),n=!1,a=0;a<64;a++){var o=a<38,i=o?a:a-38,s=t[o?0:1]-.033*i,l=s/(o?1.84:1.64),u=2.39996*i,c=1-Math.exp(3.7*-s);if(l<=0||l>=1)v[a]=0;else{n=!0;var d=.024*l,f=l*l*(3-2*l),g=f*(.014*Math.sin(6.2*s+u)+.007*Math.sin(13.4*s-.75*u)),p=f*(.009*Math.sin(5.5*s-u)+.004*Math.cos(11.1*s+.54*u)),m=f*(.012*Math.cos(5.1*s+u)+.005*Math.sin(14.2*s+u));_.set([(o?.324:-.3654)+(o?.069:-.048)*c+Math.cos(u)*d+g,(o?-.0168:-.2653)+.092*l*l+Math.sin(u)*d+p,(o?.183:.185)+.037*c+Math.sin(1.41*u)*d+m],3*a),v[a]=(r[o?0:1]<2.65?.72:.29)*Math.min(1,14*l)*Math.pow(1-l,1.55),y[a]=.014+.108*l}}S.visible=n;for(var h=0,b=Object.values(w.attributes);h<b.length;h++)b[h].needsUpdate=!0});

 // Exact R38 automatic triggers, isolated from the independent sparks owner and its RNG.
 const history=[-Infinity,-Infinity], next=[3.4,7.5];
 let elapsed=-1,disposed=false;
 function step(t){
  fail(!disposed&&Number.isFinite(t)&&t>=elapsed&&t>=0,'time is not monotonic');
  if(elapsed===-1){history[0]=0;history[1]=0;}
  elapsed=t;
  for(let i=0;i<2;i++)if(t>=next[i]){
   if(t-history[i]>5)history[i]=t;
   next[i]=t+(i===0?9.4:11.2);
  }
  sm(t,history.map(h=>t-h));
  const perValve=[0,0]; for(let k=0;k<v.length;k++)if(S.visible&&v[k]>0)perValve[k<38?0:1]++;
  return {seconds:t,steamPointsVisible:perValve[0]+perValve[1],perValve,storedPointSlots:v.length};
 }
 return {step,dispose(){if(disposed)return;disposed=true;S.removeFromParent();w.dispose();x.dispose();}};
}
export function mountGarageRightSteamGauges({T,assembly,manifest,sceneSHA,bankPins,wallId,mode,materialProof,projectionOnly}){
 fail(T?.REVISION==='158'&&sceneSHA===proof.scene&&mode==='camera-off-3d'&&wallId===proof.route&&projectionOnly===true,'wrong mode, explicit trial, wall or scene identity');
 fail(Object.keys(bankPins??{}).length===Object.keys(proof.banks).length&&Object.entries(proof.banks).every(([k,v])=>bankPins[k]===v),'bank hash changed');
 fail(materialProof?.applied===82&&materialProof?.backwallApplied===3&&materialProof?.roles?.authoredRed===2,'approved material/red/backwall state has changed');
 const root=assembly?.nodes?.get('n470');
 fail(assembly?.stats.wallId===proof.route&&root?.parent===assembly.anchor&&!leases.has(root)&&!root.children.some(x=>x.name==='Valve 020 seam steam simulation'),'missing exact root or duplicate steam owner');
 const sources=new Map(manifest.walls[wallId].objects.map(r=>[r.id,r]));
 root.updateWorldMatrix(true,true);
 const rootInv=root.matrixWorld.clone().invert();const activeMaterials=[];
 function loadedDraw(id,asset,prim){
  const n=assembly.nodes.get(id),row=sources.get(id);
  fail(n&&row?.mesh===asset,'wrong seat '+id);
  const part=assembly.resolvePrimitive(asset,prim,manifest.assets[asset].primitives[prim].material);
  const matches=n.children.filter(x=>x.isMesh&&!x.isInstancedMesh&&x.geometry===part.geometry);
  fail(matches.length===1&&matches[0].visible,'lost static owner at '+id);
  return {n,row,part,draw:matches[0]};
 }
 for(const v of proof.valves){
  const {n,part,draw}=loadedDraw(v.id,v.mesh,v.primitive);
  fail(draw.material!==part.material&&draw.material.name==='M04 Authored red | exact GR wheel paint','signed red is not applied at '+v.id);
  const rel=rootInv.clone().multiply(n.matrixWorld),ix=part.geometry.getIndex(),pos=part.geometry.getAttribute('position');
  fail(ix&&ix.count>v.face*3+2,'missing checked projected receiver');
  for(let c=0;c<3;c++){
   const at=new T.Vector3().fromBufferAttribute(pos,ix.getX(v.face*3+c)).applyMatrix4(rel).toArray();
   fail(eq(at,v.verts[c],2e-6),'checked valve face does not match '+v.id);
  }
  activeMaterials.push({draw,material:draw.material});
 }
 fail(activeMaterials[0].material===activeMaterials[1].material,'authored red wheels no longer share the signed material');
 for(const [id,asset,prim] of [['n246','m34',0],['n441','m118',0],['n446','m123',1]]){
  const {draw,part}=loadedDraw(id,asset,prim);
  fail(draw.material!==part.material&&draw.material?.name==='Metal plates old','approved original backing not active on '+id);
  activeMaterials.push({draw,material:draw.material});
 }
 const owners=proof.needles.map(v=>{
  const {n,row,draw}=loadedDraw(v.id,v.geometryAsset,0);
  fail(n.parent===root&&row.name===v.name&&eq(row.pose.translation,v.pivot)&&eq(n.position.toArray(),v.pivot,1e-7)&&eq(row.pose.rotation,v.restQ)&&eq(row.pose.scale,[1,1,1])&&eq(n.scale.toArray(),[1,1,1],1e-6),'pressure needle does not retain exact pivot/axes '+v.id);
  const m=v.meta;
  return {n,draw,id:v.id,m,q:new T.Quaternion().fromArray(v.restQ),last:n.quaternion.clone(),value:m.gauge_idle_value};
 });
 let active=true,prior=-1;
 const axis=new T.Vector3(0,0,1),dq=new T.Quaternion(),steam=makeSteam(T,root);
 const handle=Object.freeze({
  step(t){
   fail(active&&activeMaterials.every(x=>x.draw.material===x.material),'review material owner changed or controller closed');
   const w=steam.step(t);
   const dt=Math.max(1/120,Math.min(.1,prior<0?1/60:t-prior));prior=t;
   const needles=[];
   for(const [i,n] of owners.entries()){
    const m=n.m,vs=m.gauge_tick_values,angs=m.gauge_tick_angles;
    const surge=.5-.5*Math.cos(t*2*Math.PI/(i===0?9.4:11.2));
    const target=m.gauge_idle_value+(m.gauge_boost_value-m.gauge_idle_value)*Math.min(1,.28*surge+(w.steamPointsVisible>0?.63:0));
    n.value+=(target-n.value)*(1-Math.exp(-dt/m.gauge_response_seconds));
    const v=Math.max(vs[0],Math.min(vs.at(-1),n.value));let j=0;while(j<vs.length-2&&v>vs[j+1])j++;
    const ang=angs[j]+(angs[j+1]-angs[j])*(v-vs[j])/(vs[j+1]-vs[j]);
    n.n.quaternion.copy(n.q).multiply(dq.setFromAxisAngle(axis,(ang-m.gauge_source_angle_degrees)*Math.PI/180));
    n.n.updateMatrix();
    needles.push({id:n.id,value:v,target,angle:ang,rotation:n.n.quaternion.toArray()});
   }
   return {...w,needles};
  },
  dispose(){if(!active)return;active=false;steam.dispose();for(const n of owners){n.n.quaternion.copy(n.last);n.n.updateMatrix();}leases.delete(root);}
 });
 leases.set(root,handle);return handle;
}
