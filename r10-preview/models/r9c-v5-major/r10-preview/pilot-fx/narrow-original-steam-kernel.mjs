const STEAM_VERTEX="attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}";
const STEAM_FRAGMENT="varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}";
const SPARK_VERTEX="attribute vec2 particleUV;attribute float heat;varying vec2 vParticle;varying float vHeat;void main(){vParticle=particleUV;vHeat=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const SPARK_FRAGMENT="varying vec2 vParticle;varying float vHeat;void main(){float center=1.-smoothstep(.08,.88,abs(vParticle.y));float tip=smoothstep(.0,.77,vParticle.x)*(1.-smoothstep(.91,1.,vParticle.x));float alpha=tip*center*vHeat;if(alpha<.023)discard;vec3 copper=vec3(1.,.24,.025);vec3 hot=vec3(1.,.94,.72);gl_FragColor=vec4(mix(copper,hot,smoothstep(.34,.95,vHeat*center)),alpha);}";
const LIMITS=[36,28,30,27,30,29], PERIODS=[3,5.4,5.8,6.1,4.9,5.3];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=(a,b)=>{const x=42915.619*Math.sin(143.171*a+79.49*b+38.23);return x-Math.floor(x);};
function localFrame(T,root){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(), box=new T.Box3(), b=new T.Box3(), m=new T.Matrix4();
 root.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();}
  else if(o.geometry&&!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  const src=o.isInstancedMesh?o.boundingBox:o.geometry?.boundingBox;if(!src||src.isEmpty())return;
  box.union(b.copy(src).applyMatrix4(m.multiplyMatrices(inverse,o.matrixWorld)));
 });
 return box.isEmpty()?null:box;
}
const finite=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const SIGNED_NARROW_ASSET='e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';

function narrowPuffExpansion(lifeProgress){
 const t=clamp((lifeProgress-.03)/(.34-.03),0,1);
 return .48*t*t*(3-2*t);
}
function narrowPuffBroaden(lifeProgress, phase){
 const t=clamp((lifeProgress-.045)/(.34-.045),0,1);
 return .90*t*t*(3-2*t)*(.92+.08*Math.cos(phase));
}
export function mountR38DraftEffects({THREE:T,modelRoot,rows,assetHash,wallId,invalidate=()=>{}}){
 if(!T||!modelRoot?.isObject3D||!Array.isArray(rows)||!/^[a-f0-9]{64}$/.test(assetHash??''))return {count:0,tick(){},dispose(){}};
 const box=localFrame(T,modelRoot);if(!box)return {count:0,tick(){},dispose(){}};
 const span=box.getSize(new T.Vector3());
 const scale=clamp(Math.min(span.x,span.y)/.82,.35,2.35);
 const ids=new Set(),steam=[],sparks=[];
 for(const row of rows){
  if(row.wallId!==wallId||ids.has(row.id)||row.assetHash!==assetHash||!finite(row.direction))continue;
  const dir=new T.Vector3(...row.direction);if(dir.lengthSq()<1e-9)continue;dir.normalize();
  let pt;
  if(row.space==='model-root-local'&&finite(row.point))pt=new T.Vector3(...row.point);
  else if(row.space==='model-bounds'&&finite(row.fraction)){
   const f=row.fraction;if(f[0]<0||f[0]>1||f[1]<0||f[1]>1||f[2]<1||f[2]>1.2)continue;
   pt=new T.Vector3(box.min.x+f[0]*span.x,box.min.y+f[1]*span.y,box.min.z+f[2]*span.z+Math.max(.0001,span.y*.002));
  }
  if(!pt)continue;
  const item={id:row.id,pt,dir};
  if(row.type==='Steam'){
   item.u=new T.Vector3().crossVectors(dir,Math.abs(dir.z)<.97?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
   item.v=new T.Vector3().crossVectors(dir,item.u).normalize();
   item.expandPuff=wallId==='narrow'&&assetHash===SIGNED_NARROW_ASSET&&row.id==='NW-T1';
   steam.push(item);
  }else if(row.type==='Spark'){item.heading=Math.atan2(dir.y,dir.x);sparks.push(item);}
  else continue;
  ids.add(row.id);
 }
 let dead=false,init=null, smokeObj=null,sparkObj=null,w=null,x=null,g=null,mat=null;
 function makeAttr(d,k,a,n){return d.setAttribute(k,new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage)).getAttribute(k);}
 let smokePos,fade,puff,n=0;
 for(let j=0;j<steam.length;j++){steam[j].n=j%2===0?38:26;n+=steam[j].n;}
 if(n){
  w=new T.BufferGeometry();smokePos=makeAttr(w,'position',new Float32Array(n*3),3);fade=makeAttr(w,'puffFade',new Float32Array(n),1);puff=makeAttr(w,'puffSize',new Float32Array(n),1);
  x=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,uniforms:{viewportHeight:{value:720}},vertexShader:STEAM_VERTEX,fragmentShader:STEAM_FRAGMENT});
  smokeObj=new T.Points(w,x);smokeObj.name='R38 soft steam';smokeObj.visible=false;smokeObj.frustumCulled=false;smokeObj.renderOrder=6;
  smokeObj.onBeforeRender=renderer=>{x.uniforms.viewportHeight.value=renderer.getDrawingBufferSize(new T.Vector2()).y;};
  modelRoot.add(smokeObj);
 }
 let sparkPos,heat,nS=0;
 for(let j=0;j<sparks.length;j++){sparks[j].n=LIMITS[j%LIMITS.length];nS+=sparks[j].n;}
 if(nS){
  g=new T.BufferGeometry();sparkPos=makeAttr(g,'position',new Float32Array(nS*18),3);heat=makeAttr(g,'heat',new Float32Array(nS*6),1);
  const uv=new Float32Array(nS*12);
  for(let j=0;j<nS;j++)uv.set([0,-1,0,1,1,-1,1,-1,0,1,1,1],j*12);
  g.setAttribute('particleUV',new T.BufferAttribute(uv,2));g.setDrawRange(0,0);
  mat=new T.ShaderMaterial({side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthTest:true,depthWrite:false,vertexShader:SPARK_VERTEX,fragmentShader:SPARK_FRAGMENT});
  sparkObj=new T.Mesh(g,mat);sparkObj.name='R38 glowing contact streaks';sparkObj.visible=false;sparkObj.frustumCulled=false;sparkObj.renderOrder=7;modelRoot.add(sparkObj);
 }
 const v=new T.Vector3();
 function tick(nowMs){
  if(dead||!Number.isFinite(nowMs)||!ids.size)return;
  if(init===null||nowMs<init)init=nowMs;
  const t=(nowMs-init)/1000;
  let at=0, any=false,m=0;
  if(smokeObj){
   for(let j=0;j<steam.length;j++){
    const {pt,dir,u,v:pv,n,expandPuff}=steam[j],first=j%2===0,phase=(t+(first?.15:2.9))%(first?5.1:7.3);
    for(let i=0;i<n;i++,at++){
     const age=phase-.033*i,l=age/(first?1.84:1.64);
     if(l<=0||l>=1){fade.array[at]=0;continue;}
     any=true;
     const d=.024*l*scale,f=l*l*(3-2*l),a=2.39996*i,c=1-Math.exp(-3.7*age);
     v.copy(pt).addScaledVector(dir,.077*c*scale).addScaledVector(u,Math.cos(a)*d).addScaledVector(pv,Math.sin(a)*d);
     v.x+=scale*f*(.014*Math.sin(6.2*age+a)+.007*Math.sin(13.4*age-.75*a));
     v.y+=scale*(.092*l*l+f*(.009*Math.sin(5.5*age-a)+.004*Math.cos(11.1*age+.54*a)));
     v.z+=scale*f*(.012*Math.cos(5.1*age+a)+.005*Math.sin(14.2*age+a));
     smokePos.setXYZ(at,v.x,v.y,v.z);
     // Retain the vent-sized emergence, then vary the broader cloud across its particles.
     const expansion=expandPuff?narrowPuffExpansion(l):0;
     const broaden=expandPuff?narrowPuffBroaden(l,a):0;
     fade.array[at]=.72*Math.min(1,14*l)*Math.pow(1-l,1.55)/((1+.24*expansion)*(1+.12*broaden));
     puff.array[at]=(.014+.108*l)*scale*(1+expansion)*(1+broaden);
    }
   }
   smokeObj.visible=any;smokePos.needsUpdate=fade.needsUpdate=puff.needsUpdate=true;
  }
  if(sparkObj){
   for(let j=0;j<sparks.length;j++){
    const {pt,dir,heading,n}=sparks[j],p=PERIODS[j%PERIODS.length],phase=t+.05-.17*j,loop=Math.floor(phase/p),seed=1+401*j+29*Math.max(0,loop),tr=phase-loop*p-.14*random(seed,91);
    if(loop<0||tr<0||tr>.77)continue;
    for(let i=0;i<n;i++){
     const a=k=>random(seed,13*i+k),life=.16+.46*a(1),age=tr-.135*a(0);
     if(age<0||age>life)continue;
     const az=(i%7===0?heading+2.3:heading)+1.63*(a(2)-.5),speed=.18+.54*a(3),dx=speed*Math.cos(az),dy=speed*Math.sin(az),dz=.015+.09*a(4)+dir.z*speed*.25,tail=Math.max(0,age-(.017+.053*a(5)));
     const travel=t=>(1-Math.exp(-3.4*t))/3.4;
     let sx=pt.x+scale*dx*travel(age),sy=pt.y+scale*(dy*travel(age)-.18*age*age),sz=pt.z+scale*(.009+dz*age);
     let tx=pt.x+scale*dx*travel(tail),ty=pt.y+scale*(dy*travel(tail)-.18*tail*tail),tz=pt.z+scale*(.009+dz*tail);
     const width=scale*(.00135+.002*a(6));
     if(Math.hypot(sx-tx,sy-ty)<width){tx=sx-width*Math.cos(az);ty=sy-width*Math.sin(az);}
     const dist=Math.hypot(sx-tx,sy-ty),nx=-(sy-ty)*width/dist,ny=(sx-tx)*width/dist;
     sparkPos.array.set([tx-.37*nx,ty-.37*ny,tz,tx+.37*nx,ty+.37*ny,tz,sx-nx,sy-ny,sz,sx-nx,sy-ny,sz,tx+.37*nx,ty+.37*ny,tz,sx+nx,sy+ny,sz],m*18);
     heat.array.fill((.78+.22*a(7))*Math.pow(1-age/life,.68),m*6,m*6+6);m++;
    }
   }
   g.setDrawRange(0,m*6);sparkPos.needsUpdate=heat.needsUpdate=true;sparkObj.visible=m>0;
  }
  invalidate();
 }
 return {count:ids.size,tick,dispose(){if(dead)return;dead=true;smokeObj?.removeFromParent();sparkObj?.removeFromParent();w?.dispose();x?.dispose();g?.dispose();mat?.dispose();invalidate();}};
}

