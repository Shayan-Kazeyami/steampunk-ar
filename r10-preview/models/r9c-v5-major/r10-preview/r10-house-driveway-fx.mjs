import {R10_PIN} from '../r10-ar/r10-asset-pin.mjs?v=r12-assets';
import {makeLampFlicker,mountFixtureBloom} from '../r10-ar/quality/r10-lamp-flicker-bloom.mjs';
import {registeredLampBloom} from '../r10-ar/quality/optical-trials.mjs?v=r12-assets';
export const EXACT_FX_SHA="535e2674a98b2b3ee5074b37385740062606113e4d47a158905df6df1ad8405c";
const STEAM=[{"id":"T1","owner":"n5107","position":[-0.22740182605512024,-0.1443984673404272,0.1308530139371855],"direction":[-0.22,0.77,0.72],"timeShift":3.18,"old":{"translation":[-0.2665252685546875,-0.17364399135112762,0.11336787790060043],"rotation":[-0.5000001192092896,0.4999999403953552,-0.5000001192092896,0.4999998211860657],"scale":[0.829562246799469,0.829562246799469,0.8295625448226929]},"current":{"translation":[-0.2665252685546875,-0.17364399135112762,0.07643492519855499],"rotation":[-0.5000001192092896,0.4999999403953552,-0.5000001192092896,0.4999998211860657],"scale":[0.829562246799469,0.829562246799469,0.8295625448226929]},"index":6701},{"id":"T2","owner":"n5108","position":[-0.38146766530216947,0.12287547423131844,0.14773739871780975],"direction":[0.21,0.77,0.72],"timeShift":3.71,"old":{"translation":[-0.3814678192138672,0.08375204354524612,0.1133677139878273],"rotation":[0,0.7071065902709961,-0.7071069478988647,5.882022424685829e-09],"scale":[0.8295624852180481,0.8295621871948242,0.8295621871948242]},"current":{"translation":[-0.3814678192138672,0.08375205099582672,0.07643476128578186],"rotation":[0,0.7071065902709961,-0.7071070075035095,5.8820233128642485e-09],"scale":[0.8295624256134033,0.8295621275901794,0.8295621275901794]},"index":6703}];
function makeArchiveSteam(THREE,anchor,e){
 const n=38, positions=new Float32Array(n*3),fade=new Float32Array(n),size=new Float32Array(n);
 const geometry=new THREE.BufferGeometry();
 for(const [key,data,components] of [['position',positions,3],['puffFade',fade,1],['puffSize',size,1]])geometry.setAttribute(key,new THREE.BufferAttribute(data,components).setUsage(THREE.DynamicDrawUsage));
 // Exact C187 R38 steam shaders copied from the pinned original, not a plain PointsMaterial.
 const material=new THREE.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,uniforms:{viewportHeight:{value:720}},vertexShader:"attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;\n    void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;\n    float modelScale=length(modelViewMatrix[0].xyz);gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}",fragmentShader:"varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;\n    float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;\n    gl_FragColor=vec4(.87,.88,.87,alpha);}"});
 const points=new THREE.Points(geometry,material);points.name=e.id;points.frustumCulled=false;points.renderOrder=6;points.visible=false;
 points.position.fromArray(anchor.position);points.scale.setScalar(anchor.scale);
 const from=new THREE.Vector3(.069,.092,.037).normalize(),to=new THREE.Vector3(...e.anchor.direction).normalize();
 points.quaternion.setFromUnitVectors(from,to);
 points.onBeforeRender=renderer=>{material.uniforms.viewportHeight.value=renderer.domElement.height;};
 function update(elapsed){
  const t=elapsed%5.1;let alive=false;
  for(let i=0;i<n;i++){
   const s=t-.033*i,l=s/1.84,u=2.39996*i,c=1-Math.exp(-3.7*s);
   if(l<=0||l>=1){fade[i]=0;continue;}
   alive=true;const d=.024*l,f=l*l*(3-2*l);
   const g=f*(.014*Math.sin(6.2*s+u)+.007*Math.sin(13.4*s-.75*u));
   const p=f*(.009*Math.sin(5.5*s-u)+.004*Math.cos(11.1*s+.54*u));
   const m=f*(.012*Math.cos(5.1*s+u)+.005*Math.sin(14.2*s+u));
   positions.set([.069*c+Math.cos(u)*d+g,.092*l*l+Math.sin(u)*d+p,.037*c+Math.sin(1.41*u)*d+m],3*i);
   fade[i]=.29*Math.min(1,14*l)*Math.pow(1-l,1.55);
   size[i]=.014+.108*l;
  }
  points.visible=alive;for(const a of Object.values(geometry.attributes))a.needsUpdate=true;
 }
 return {points,geometry,n,e,updateGarageSteam:update};
}
export function stockLampStep(previous,t,i,dt){
  const phase=t*(.59+i*.073)+i*2.399;
  const wave=.5+.5*Math.sin(phase+.65*Math.sin(phase*.43+i));
  const dip=Math.pow(wave,10);
  const desired=.95-.67*dip;
  return previous+(desired-previous)*(1-Math.exp(-dt/.22));
}

const claimedRoots = new WeakSet();

function admitsModel(assetSHA256, geometryLineage, wall) {
 if (assetSHA256 === EXACT_FX_SHA) return true;
 // Supply lineage only after the host has verified its pinned asset bytes.
 return /^[a-f0-9]{64}$/.test(assetSHA256 ?? '') &&
  geometryLineage?.assetSHA256 === assetSHA256 &&
  geometryLineage.sourceSHA256 === EXACT_FX_SHA &&
  (geometryLineage.geometryUnchanged === true ||
   assetSHA256 === R10_PIN.sha256 && geometryLineage.unchangedEffectWalls?.includes(wall));
}

export function mountR10HistoricalHouseDrivewayFX({
 T, gltf, root, assetSHA256, cameraOff = false, registeredXR = false, geometryLineage
} = {}) {
 const wall = root?.userData?.wall;
 const authorized = (cameraOff === true && registeredXR === false) ||
                    (cameraOff === false && registeredXR === true);
 if (!authorized || T?.REVISION !== '158' ||
     !admitsModel(assetSHA256, geometryLineage, wall) ||
     gltf?.scene?.children?.length !== 1 || gltf.scene.children[0] !== root ||
     !['house', 'driveway'].includes(wall) || claimedRoots.has(root)) return null;
 const j=gltf.parser.json,steam=[],lamps=[];let dead=false,last=0,lampTime=0;
 const check=(flag,msg)=>{if(!flag)throw Error('R10 FX '+msg)};
 const by=id=>{const a=[];root.traverse(o=>{if(o.userData.sourceId===id)a.push(o);});check(a.length===1,'missing or duplicated '+id);return a[0];};
 const near=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<2e-6);
 const compose=x=>new T.Matrix4().compose(new T.Vector3(...x.translation),new T.Quaternion(...x.rotation),new T.Vector3(...x.scale));
 if(wall==='house'){
  const configured=STEAM.map(c=>{
   const owner=by(c.owner), child=by(c.owner+'/keeper-mesh'),p=j.nodes[c.index];
   check(root.userData.sourceId==='n5118'&&owner.parent===root&&child.parent===owner&&child.isMesh&&child.geometry.index.count===3456,'House receiver role '+c.owner);
   check(p.extras.sourceId===c.owner&&near(owner.position.toArray(),c.current.translation)&&near(owner.quaternion.toArray(),c.current.rotation)&&near(owner.scale.toArray(),c.current.scale),'House receiver pose '+c.owner);
   // Historic point and vector were wall-relative. Move through old owner-local coordinates to the exact current pose.
   const rebase=compose(c.current).multiply(compose(c.old).invert());
   return {c,point:new T.Vector3(...c.position).applyMatrix4(rebase).toArray(),dir:new T.Vector3(...c.direction).transformDirection(rebase).toArray()};
  });
  for(const {c,point,dir} of configured){
   const p=makeArchiveSteam(T,{position:point,scale:.27},{id:'House-R10-'+c.id,anchor:{direction:dir}});
   root.add(p.points);steam.push({p,shift:c.timeShift});
  }
 }else if(wall==='driveway'){
  check(root.userData.sourceId==='n18656','Driveway root');
  for(let i=0;i<4;i++){
   const fixture=by('n18838/i'+i);by('n'+(18834+i));
   const children=fixture.children.filter(x=>x.isMesh&&!x.isInstancedMesh);
   check(children.map(x=>x.geometry.index.count).join(',')==='12516,5988,1290','Driveway fixture geometry '+i);
   const bulb=children[2],m=bulb.material;
   check(m.isMeshPhysicalMaterial&&m.name.startsWith('Bulb | warm envelope')&&m.emissiveIntensity===12&&near(m.emissive.toArray(),[1,.5400000214576721,.12999999523162842]),'Driveway bulb '+i);
   lamps.push({id:'n18838/i'+i,bulb,m,local:null,gain:1});
  }
 }
 const usingBloom=lamps.length>0&&(cameraOff||registeredLampBloom);
 const flickers=usingBloom?lamps.map(({id})=>makeLampFlicker(wall,id)):null;
 const bloom=usingBloom?mountFixtureBloom(T,root,lamps.map(({bulb,m})=>({mesh:bulb,material:m}))):null;
 claimedRoots.add(root);
 function reset() {
  last = lampTime = 0;
  bloom?.setVisible(false);
  for (const {p} of steam) p.points.visible = false;
  for (const l of lamps) {
   if (l.local) {
    if (l.bulb.material === l.local) l.bulb.material = l.m;
    l.local.dispose();
    l.local = null;
   }
   l.gain = 1;
  }
 }
 function tick(t,active=true){
  if(dead)return;
  if(!active||!Number.isFinite(t)||t<last){reset();return;}
  const dt=Math.min(.1,Math.max(0,t-last));last=t;lampTime+=dt;
  for(const {p,shift} of steam)p.updateGarageSteam(t+shift);
  if(dt)bloom?.setVisible(true);
  if(dt)lamps.forEach((l,i)=>{
   if(!l.local){l.local=l.m.clone();l.local.onBeforeCompile=l.m.onBeforeCompile;l.local.customProgramCacheKey=l.m.customProgramCacheKey;l.bulb.material=l.local;}
   l.gain=flickers?flickers[i](lampTime):stockLampStep(l.gain,lampTime,i,dt);
   l.local.emissiveIntensity=12*l.gain;bloom?.setGain(i,l.gain);
  });
 }
 function dispose() {
  if (dead) return;
  reset();
  dead = true;
  bloom?.dispose();
  claimedRoots.delete(root);
  for (const {p} of steam) {
   p.points.removeFromParent();
   p.points.geometry.dispose();
   p.points.material.dispose();
  }
 }
 function report() {
  return {
   steam: steam.map(({p}) => ({
    name: p.points.name,
    visible: p.points.visible,
    wallPosition: p.points.position.toArray()
   })),
   lampGains: lamps.map(l => l.gain),
   bloom:!!bloom,
  };
 }
 return Object.freeze({tick, reset, report, dispose});
}

export function mountR10TrackedHouseDrivewayFX(options) {
 const fx = mountR10HistoricalHouseDrivewayFX({...options, registeredXR: true});
 if (!fx) return null;
 let elapsed = 0, closed = false, inactive = false;
 function reset() {
  elapsed = 0;
  fx.reset();
 }
 return Object.freeze({
  tick({dt = 0, tracked = false, visible = false, reducedMotion = false} = {}) {
   if (closed) return;
   if (!tracked || !visible || reducedMotion) {
    if (!inactive) reset();
    inactive = true;
    return;
   }
   if (!Number.isFinite(dt) || dt < 0) return;
   inactive = false;
   elapsed += Math.min(dt, .1);
   fx.tick(elapsed);
  },
  reset,
  report: fx.report,
  dispose() {
   if (closed) return;
   closed = true;
   fx.dispose();
  }
 });
}
