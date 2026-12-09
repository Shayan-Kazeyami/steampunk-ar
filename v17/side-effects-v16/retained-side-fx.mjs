// One classic R38 preset for every exact wall model. Placement may change; emission does not.
const EPS=1e-4;
function transformRun(vertices,start,n,frame,x0,y0,z0){
  const [x,y,z]=frame.origin,[a,b,c]=frame.basis,k=frame.scale;
  for(let i=start;i<start+n*3;i+=3){
    const dx=(vertices[i]-x0)*k,dy=(vertices[i+1]-y0)*k,dz=(vertices[i+2]-z0)*k;
    vertices[i]=x+dx*a[0]+dy*b[0]+dz*c[0];
    vertices[i+1]=y+dx*a[1]+dy*b[1]+dz*c[1];
    vertices[i+2]=z+dx*a[2]+dy*b[2]+dz*c[2];
  }
}
// Public Right Garage R38 extracted, with a neutral fixture adapter.
const s=(array)=>array;
var U=Object.freeze([[.187036,-.311471,.1835,2.24,3,.8,36],[.295418,.335307,.162755,-.95,5.4,2.02,28],[-.291309,.319918,.162753,-1.05,5.8,3.05,30],[.107182,.34888,.161777,1.17,6.1,4.14,27],[-.312092,-.110387,.179679,-.62,4.9,1.38,30],[-.213195,-.255826,.192513,-.81,5.3,5.16,29]].map(Object.freeze)),B=U.reduce(function(e,r){return e+r[6]},0),N=function(e,r){return(t=42915.619*Math.sin(143.171*e+79.49*r+38.23))-Math.floor(t);var t};

const X=[["right",[.30932679772377014,-.017052168026566505,.23791805654764175],[[77301,78828],[79660,79664],[79672,79723],[229944,231442],[232309,232318],[232326,232383]],1],["left",[-.3791047930717468,-.2655700147151947,.24272846430540085],[[82981,84528],[85353,85359],[85369,85420],[235736,237216],[238082,238090],[238094,238150]],-1]];

function sparks(e,r,frames){return (function(e,r){var t=new e.BufferGeometry,n=new Float32Array(18*B),a=new Float32Array(12*B),o=new Float32Array(6*B);t.setAttribute("position",new e.BufferAttribute(n,3).setUsage(e.DynamicDrawUsage)),t.setAttribute("particleUV",new e.BufferAttribute(a,2)),t.setAttribute("heat",new e.BufferAttribute(o,1).setUsage(e.DynamicDrawUsage));for(var i=0;i<B;i++)a.set([0,-1,0,1,1,-1,1,-1,0,1,1,1],12*i);t.setDrawRange(0,0);var l=new e.ShaderMaterial({transparent:!0,depthTest:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,vertexShader:"attribute vec2 particleUV;attribute float heat;varying vec2 vParticle;varying float vHeat;void main(){vParticle=particleUV;vHeat=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vParticle;varying float vHeat;void main(){float center=1.-smoothstep(.08,.88,abs(vParticle.y));float tip=smoothstep(.0,.77,vParticle.x)*(1.-smoothstep(.91,1.,vParticle.x));float alpha=tip*center*vHeat;if(alpha<.023)discard;vec3 copper=vec3(1.,.24,.025);vec3 hot=vec3(1.,.94,.72);gl_FragColor=vec4(mix(copper,hot,smoothstep(.34,.95,vHeat*center)),alpha);}"}),u=new e.Mesh(t,l);u.name="Gear contact hot metal particles",u.frustumCulled=!1,u.visible=!1,u.renderOrder=7,r.add(u);var c=null,d=null,f=null,g=0,p=!1,m=0;function h(e,r,t){for(var a=s(t,7),frame=frames[U.indexOf(t)],i=a[0],l=a[1],u=a[2],c=a[3],d=a[6],f=function(t){var a=function(e){return N(r,13*t+e)},s=.135*a(0),d=.16+.46*a(1),f=e-s;if(f<0||f>d)return 1;var g=(t%7==0?c+2.3:c)+1.63*(a(2)-.5),p=.18+.54*a(3),h=p*Math.cos(g),b=p*Math.sin(g),_=.015+.09*a(4),v=.017+.053*a(5),y=Math.max(0,f-v),w=(1-Math.exp(-3.4*f))/3.4,x=(1-Math.exp(-3.4*y))/3.4,S=i+h*w,A=l+b*w-.18*f*f,M=u+.025+_*f,E=i+h*x,P=l+b*x-.18*y*y,R=.00135+.002*a(6),L=1-f/d;Math.hypot(S-E,A-P)<R&&(E=S-R*Math.cos(g),P=A-R*Math.sin(g));var G=Math.hypot(S-E,A-P),k=-(A-P)*R/G,C=(S-E)*R/G,O=.37*k,T=.37*C,I=u+.025+_*y;n.set([E-O,P-T,I,E+O,P+T,I,S-k,A-C,M,S-k,A-C,M,E+O,P+T,I,S+k,A+C,M],18*m),transformRun(n,18*m,6,frame,i,l,u),o.fill((.78+.22*a(7))*Math.pow(L,.68),6*m,6*m+6),m++},g=0;g<d;g++)f(g)}return{count:()=>u.visible?t.drawRange.count/6:0,trigger:function(){return null!==d&&!p&&(f=d,g++,!0)},update:function(e,r){if(!p){if(!r||!Number.isFinite(e))return u.visible=!1,void(c=d=f=null);d=e,(null===c||e<c)&&(c=e);var n=e-c;null!==f&&e-f>.77+.66&&(f=null),m=0;for(var a=0;a<U.length;a++){if(!frames[a])continue;var o=U[a],i=o[4],s=n-o[5],l=Math.floor(s/i),b=1+401*a+29*Math.max(0,l),_=null!==f?e-f-.1*a:s-l*i-.14*N(b,91);(null!==f||l>=0)&&_>=0&&_<=.77&&h(_,null!==f?900+17*g+a:b,o)}t.setDrawRange(0,6*m),t.attributes.position.needsUpdate=m>0,t.attributes.heat.needsUpdate=m>0,u.visible=m>0}},cleanup:function(){p||(p=!0,r.remove(u),t.dispose(),l.dispose())}}})(e,r);}
function steam(e,r,frames){
var _=new Float32Array(192),v=new Float32Array(64),y=new Float32Array(64),w=new e.BufferGeometry;w.setAttribute("position",new e.BufferAttribute(_,3).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffFade",new e.BufferAttribute(v,1).setUsage(e.DynamicDrawUsage)),w.setAttribute("puffSize",new e.BufferAttribute(y,1).setUsage(e.DynamicDrawUsage));var x=new e.ShaderMaterial({transparent:!0,depthTest:!0,depthWrite:!1,uniforms:{viewportHeight:{value:720}},vertexShader:"attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}",fragmentShader:"varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}"}),S=new e.Points(w,x);S.name="Valve 020 seam steam simulation",S.frustumCulled=!1,S.visible=!1,S.renderOrder=6,r.add(S),S.onBeforeRender=function(e){return x.uniforms.viewportHeight.value=e.domElement.height};
 const updatePoints=function(e,r){for(var t=r.map(function(r,t){return r>=0&&r<2.95?r:0===t?e%5.1:(e+2.9)%7.3}),n=!1,a=0;a<64;a++){var o=a<38;if(!frames[o?0:1]){v[a]=0;continue;}var i=o?a:a-38,s=t[o?0:1]-.033*i,l=s/(o?1.84:1.64),u=2.39996*i,c=1-Math.exp(3.7*-s);if(l<=0||l>=1)v[a]=0;else{n=!0;var d=.024*l,f=l*l*(3-2*l),g=f*(.014*Math.sin(6.2*s+u)+.007*Math.sin(13.4*s-.75*u)),p=f*(.009*Math.sin(5.5*s-u)+.004*Math.cos(11.1*s+.54*u)),m=f*(.012*Math.cos(5.1*s+u)+.005*Math.sin(14.2*s+u));_.set([(o?.324:-.3654)+(o?.069:-.048)*c+Math.cos(u)*d+g,(o?-.0168:-.2653)+.092*l*l+Math.sin(u)*d+p,(o?.183:.185)+.037*c+Math.sin(1.41*u)*d+m],3*a),transformRun(_,3*a,1,frames[o?0:1],o?.324:-.3654,o?-.0168:-.2653,o?.183:.185),v[a]=(r[o?0:1]<2.65?.72:.29)*Math.min(1,14*l)*Math.pow(1-l,1.55),y[a]=(.014+.108*l)*frames[o?0:1].scale}}S.visible=n;for(var h=0,b=Object.values(w.attributes);h<b.length;h++)b[h].needsUpdate=!0};
 let start=null;let A=[-Infinity,-Infinity], E=[3.4,7.5], last=-Infinity, turns=[0,0], angles=[0,0], lift=[0,0];
 function reset(){start=null;last=-Infinity;A=[-Infinity,-Infinity];E=[3.4,7.5];angles=[0,0];lift=[0,0];S.visible=false;v.fill(0);}
 function turn(name,now){
  if(start===null||!Number.isFinite(now))return false;
  let fired=false;X.forEach(([id],i)=>{if(frames[i]&&(!name||name===id)&&now-A[i]>2.4){A[i]=now;turns[i]++;fired=true;}});return fired;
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

export const R38_SOURCE_SHA256='1a0eed4ea649ea99fe7091a13f42a11737d1657d9b8525c3bace186801746206';
export const CLASSIC_R38_COUNTS=Object.freeze({sparkSites:6,steamSites:2,sparkSlots:180,steamSlots:64});
const sources={
 'garage-right':[8997840,'988353239f94d8d5f90e3c03742d3f44cd6c0d0ca6648fde412e5e6a1380c2c0'],
 'garage-left':[43745404,'889f80d1f2817a29d3ea01ad9395379fd5833890bc1d2f1598ba57154bc7ffb9'],
 'narrow':[20595192,'678d67aa84f456adcb35759a734847aba98963d1d48788115d640ffdb268e614'],
 'house':[119912180,'e3f11e157951c313a02a5f7bf8e188475458bffb40ba8c80510572ca1e9f028a'],
 'left-side':[7416480,'83006bac4179870e51536febd642243e15754afdb6e689b28bf31eb0f5b31c86'],
 'right-side':[8389012,'5041495479e22313a382dbda6114012e0a26621aad5035c54027fa9224f6c79a'],
 'driveway':[27154392,'4ed8086fd426cae2e5b57349367459b77a5b5ccfbc901b2514fef65d85f63534']
};
for(const v of Object.values(sources))Object.freeze(v);
export const VERIFIED_CONTAINER_PINS=Object.freeze(sources);
const digestRE=/^[a-f0-9]{64}$/;
const accepted=(s)=>typeof s==='string'&&s.length>=4;
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vector=(v)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const wallID=(w)=>w==='left'?'left-side':w==='right'?'right-side':w;
function basisValid(m){
  if(!Array.isArray(m)||m.length!==3||!m.every(vector))return false;
  const [a,b,c]=m;
  return m.every(v=>Math.abs(dot(v,v)-1)<=EPS)&&[dot(a,b),dot(a,c),dot(b,c)].every(v=>Math.abs(v)<=EPS)&&dot(cross(a,b),c)>1-EPS;
}
// Compensate host uniform transform by its reciprocal. R38 scene units therefore
// stay R38 scene units; a wall cannot resize the trails/plume through its profile.
function inverseUniformScale(root){
  root.updateWorldMatrix(true,false);
  const m=root.matrixWorld.elements;
  const q=[[m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]]];
  const n=q.map(x=>Math.hypot(...x));
  if(!n.every(x=>Number.isFinite(x)&&x>1e-6)||n.some(x=>Math.abs(x/n[0]-1)>EPS))return null;
  if(!basisValid(q.map((x,i)=>x.map(v=>v/n[i]))))return null;
  return 1/n[0];
}
function frameFor(site,id,pin,scale){
  if(site?.id!==id||site.assetSha256!==pin||site.space!=='model-root'||!vector(site.origin)||
    !basisValid(site.basis)||Object.hasOwn(site,'scale')||
    ![site.node,site.mesh,site.primitive,site.triangle].every(i=>Number.isSafeInteger(i)&&i>=0)||
    !accepted(site.review?.reviewer)||!digestRE.test(site.review?.frontSha256??'')||
    !digestRE.test(site.review?.obliqueSha256??'')||site.review.frontSha256===site.review.obliqueSha256)return null;
  return {origin:[...site.origin],basis:site.basis.map(x=>[...x]),scale};
}
/**
 * Supply the host root parsed from modelBytes and your reviewed eight-site manifest.
 * Side-wall .gltf dependencies must already have been verified by the host loader
 * against its immutable sidecar manifest; the JSON hash alone cannot prove textures.
 * Changing any wall-specific emission parameters is not an available API.
 * Geometric bindings and screen framing still require human visual review.
 */
async function mountClassic({THREE,modelRoot,modelBytes,bindings,wall,mode,reducedMotion=true,sidecarsVerified=false}={},partial){
  const hold=reason=>({ready:false,reason});
  const id=wallID(wall);
  if(mode!=='camera-off-preview')return hold('preview_only');
  if(!Object.hasOwn(VERIFIED_CONTAINER_PINS,id))return hold('unknown_wall');
  if(!THREE||!modelRoot?.isObject3D)return hold('model_root_required');
  if((id==='left-side'||id==='right-side')&&sidecarsVerified!==true)return hold('sidecar_check_required');
  const [length,pin]=VERIFIED_CONTAINER_PINS[id], bytes=modelBytes instanceof ArrayBuffer?new Uint8Array(modelBytes):modelBytes;
  if(!ArrayBuffer.isView(bytes)||bytes.byteLength!==length)return hold('unpinned_model_bytes');
  const sha=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sha!==pin)return hold('wrong_model_hash');
  if(bindings?.assetSha256!==sha||wallID(bindings?.wall)!==id)return hold('missing_current_bindings');
  if(Object.hasOwn(bindings,'scale')||Object.hasOwn(bindings,'overrides'))return hold('per_wall_tuning_is_not_allowed');
  const {gears,valves}=bindings;
  if(!Array.isArray(gears)||gears.length!==6||!Array.isArray(valves)||valves.length!==2)return hold('expected_six_gears_two_valves');
  const scale=inverseUniformScale(modelRoot);
  if(scale===null)return hold('nonuniform_or_reflected_root');
  const gf=gears.map((site,i)=>site===null&&partial?null:frameFor(site,'spark-'+(i+1),pin,scale));
  const vf=valves.map((site,i)=>site===null&&partial?null:frameFor(site,i===0?'steam-right':'steam-left',pin,scale));
  if([...gf,...vf].some((f,i)=>!f&&!(partial&&[...gears,...valves][i]===null)))return hold('unverified_binding_or_handedness');
  const locs=[...gf,...vf].filter(Boolean).map(f=>f.origin.join(','));
  if(!locs.length)return hold('no_witnessed_placements');
  if(new Set(locs).size!==locs.length)return hold('duplicate_binding_positions');
  const api=attachDonor({THREE,modelRoot,gf,vf,reducedMotion});
  return Object.freeze({...api,coverage:Object.freeze({sparkSites:gf.filter(Boolean).length,steamSites:vf.filter(Boolean).length,complete:locs.length===8,placementProofOnly:partial})});
}
export const mountClassicR38Wall=(opts)=>mountClassic(opts,false);
// A detached placement test can render existing witnessed sites. It never
// substitutes dummy positions, redistributes particles, or admits the full wall.
export const mountClassicR38PlacementProof=(opts)=>mountClassic(opts,true);

// Pure scene attachment separated from hash gating for deterministic dependency tests.
function attachDonor({THREE,modelRoot,gf,vf,reducedMotion}){
  const group=new THREE.Group();group.name='garage-right-r38-visuals';group.visible=false;
  let spark=null,vapour=null,on=false,visible=false,removed=false,reduced=reducedMotion!==false,last=null;
  function reconcile(){
    const allowed=on&&visible&&!removed&&!reduced;
    if(allowed&&!spark){
      spark=sparks(THREE,group,gf);vapour=steam(THREE,group,vf);
      modelRoot.add(group);group.visible=true;last=null;
    }else if(!allowed&&spark){
      spark.cleanup();vapour.dispose();group.removeFromParent();
      group.visible=false;spark=null;vapour=null;last=null;
    }
  }
  return Object.freeze({ready:true,
    setEnabled(v){if(!removed){on=v===true;reconcile();}},
    setVisible(v){if(!removed){visible=v===true;if(!visible)on=false;reconcile();}},
    setReducedMotion(v){if(!removed){reduced=v!==false;if(reduced)on=false;reconcile();}},
    update(t){if(spark&&Number.isFinite(t)){last=t;spark.update(t,true);vapour.update(t,true);}},
    burst(){return spark?.trigger()??false;},
    turnValve(id){return last!==null&&['left','right'].includes(id)?(vapour?.turn(id,last)??false):false;},
    inspect(){return{mounted:group.parent===modelRoot,sparks:spark?.count()??0,steam:vapour?.count()??0,removed};},
    dispose(){removed=true;reconcile();}
  });
}




const attachVerifiedV15ShaderBody=attachDonor;
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const OWNER=Symbol.for('steampunk.v16.detachedSideFXOwner');
const gain=(wall,t,i)=>{
 if(wall==='right-side'){const x=(t+6.5+.17*i)%9.7;return 1-.44*Math.exp(-((x-.29)**2)/.012)-.2*Math.exp(-((x-.67)**2)/.021);}
 const x=(t+.93*i)%13;return x>=11.30&&x<=11.45?.25:x>=11.58&&x<=11.70?.40:1;
};
export function mountSideFx(T,assembly,reg,{wall,variant,observedV16Digest,expectedBankDigests,space='camera-off-preview'}={}){
 assert(space==='camera-off-preview'&&observedV16Digest===reg.requiresV16ManifestSHA256,'FX preview/manifest guard');
 assert(!assembly.anchor[OWNER],'FX duplicate owner');
 const rows=reg.variants[variant].filter(x=>x.wall===wall);
 const roles=wall==='left-side'?['amber-1','amber-2','amber-3','amber-4']:
   wall==='right-side'?['amber-1','amber-2','amber-3','steam-left']:null;
 assert(roles&&rows.length===roles.length&&roles.every(id=>rows.some(r=>r.cue===id&&r.state==='EXACT_RECEIVER'&&r.kind===(id==='steam-left'?'steam':'lamp'))),'FX unknown wall or approved-set mismatch');
 const root=assembly.anchor.children[0];root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 const rowMap=new Map(),clones=new Map();
 for (const r of rows){
  assert(expectedBankDigests[r.currentBank]===r.newBankPin,'FX bank pin mismatch '+r.cue);
  const n=assembly.nodes.get(r.currentNode),mesh=n?.children[r.sourcePrimitive];
  assert(n?.name===r.name&&mesh?.isMesh&&!mesh.isInstancedMesh&&mesh.visible&&mesh.material.name===r.currentMaterial,'FX primitive identity '+r.cue);
  assert(n.parent===root,'FX pose ancestry');
  mesh.updateWorldMatrix(true,false);
  const M=inv.clone().multiply(mesh.matrixWorld),cur=M.clone().transpose().elements;
  assert(Math.max(...cur.map((x,i)=>Math.abs(x-r.currentWallMatrixRowMajor.flat()[i])))<1e-7,'FX current pose mismatch '+r.cue);
  if(r.cueFrame){
   const f=r.cueFrame;
   const index=mesh.geometry.index,pos=mesh.geometry.attributes.position;
   const sv=f.vertexIndices.map((k,i)=>{
    assert(index.getX(f.triangle*3+i)===k,'FX stored triangle index changed');
    const v=new T.Vector3().fromBufferAttribute(pos,k);
    assert(v.distanceTo(new T.Vector3(...f.nodeLocalTriangle[i]))<1e-8,'FX triangle position changed');
    return v.applyMatrix4(M);
   });
   const dir=sv[1].clone().sub(sv[0]).cross(sv[2].clone().sub(sv[0])).normalize().multiplyScalar(Math.sign(M.determinant()));
   const hit=sv.reduce((a,b,i)=>a.addScaledVector(b,f.barycentric[i]),new T.Vector3());
   assert(hit.distanceTo(new T.Vector3(...f.witnessContact))<1e-7&&dir.dot(new T.Vector3(...f.witnessNormal))>.999999,'FX signed hit changed');
   assert(dir.dot(new T.Vector3(...f.origin).sub(hit))>0,'FX launch behind receiver');
  }else{
   assert(mesh.material.emissiveIntensity===12&&mesh.material.emissive.isColor,'FX bulb old role changed');
   assert(Math.max(...mesh.material.emissive.toArray().map((x,i)=>Math.abs(x-r.emissive[i])))<1e-7,'FX authored emission color changed');
  }
  rowMap.set(r.cue,{r,mesh,stock:mesh.material});
 }
 assert(new Set(Array.from(rowMap.values(),x=>x.mesh)).size===rowMap.size,'FX duplicate mesh receiver');
 const key={};assembly.anchor[OWNER]=key;
 let attached=null,dead=false,active=null;
 function stop(){
  attached?.dispose();attached=null;
  for(const h of rowMap.values())if(h.mesh.material===clones.get(h.r.cue))h.mesh.material=h.stock;
  active=null;
 }
 function arm(ids){
  assert(!dead&&ids.length>0&&ids.every(id=>rowMap.has(id)),'FX unverified or detached cue');stop();
  active=ids;
  const frame=Object.fromEntries(ids.filter(id=>rowMap.get(id).r.cueFrame).map(id=>[id,rowMap.get(id).r.cueFrame]));
  for(const id of ids){const h=rowMap.get(id);if(h.r.kind==='lamp')assert(h.mesh.material===h.stock,'FX another material owner');}
  if(Object.keys(frame).length){
   attached=attachVerifiedV15ShaderBody({THREE:T,modelRoot:root,gf:Array(6).fill(null),vf:[null,frame['steam-left']??null],reducedMotion:true});
   attached.setReducedMotion(false);attached.setVisible(true);attached.setEnabled(true);attached.update(0);
  }
 }
 function startTimeline(){arm([...rowMap.keys()]);}
 function sampleLamp(id,t){
  const h=rowMap.get(id),idx=Number(id.split('-')[1])-1,delta=t===0?1:gain(wall,t,idx);
  assert(h.mesh.material===h.stock||h.mesh.material===clones.get(id),'FX unknown material owner');
  if(delta===1){h.mesh.material=h.stock;return {strength:12};}
  if(!clones.has(id))clones.set(id,h.stock.clone());
  const m=clones.get(id);m.emissiveIntensity=12*delta;h.mesh.material=m;return {strength:m.emissiveIntensity};
 }
 function seek(t){
  assert(!dead&&active?.length&&Number.isFinite(t)&&t>=0,'FX play before selecting verified cue');
  attached?.update(t);
  return {particles:attached?.inspect()??null,lamps:Object.fromEntries(active.filter(id=>rowMap.get(id).r.kind==='lamp').map(id=>[id,sampleLamp(id,t)]))};
 }
 return {startTimeline,seek,stop,cues:[...rowMap.keys()],dispose(){if(dead)return;stop();dead=true;for(const m of clones.values())m.dispose();if(assembly.anchor[OWNER]===key)delete assembly.anchor[OWNER];}};
}
