import {R10_PIN} from './r10-asset-pin.mjs?v=r12-assets';

// R38 projection from exact-current-projected-steam.mjs, source c52ae38170f6.
const ROOT = 5004;
const VALVE_VIEW = 421;
const VALVE_SHA = 'e509e9af6189af7998b86ae3dd4dcf15d39ab5f4632b250a30767d753f54ec1e';
const VALVES = [
 {node:5001,id:'n456',position:[.30932676792144775,-.017052173614501953,.17069676518440247], keeper:[0,-.00007104873657226562,0]},
 {node:5003,id:'n457',position:[-.37910473346710205,-.2655700445175171,.17550714313983917], keeper:[0,-.00007128715515136719,0]},
];
const NAME = 'Valve 020 seam steam simulation';
const leased = new WeakSet();
const near = (values, exact) => values?.length === exact.length &&
 values.every((value, index) => Math.abs(value - exact[index]) < 2e-6);

export async function mountGarageRightProjectedSteam({T,gltf,root,assetSHA256,readBufferView,isCurrent,signal}) {
 const parser = gltf?.parser;
 const live = () => isCurrent?.() && !signal?.aborted;
 if (T?.REVISION !== '158' || assetSHA256 !== R10_PIN.sha256 || !live() ||
     root?.userData?.wall !== 'garage-right' || root.userData.sourceId !== 'n470' ||
     gltf.scene.children[0] !== root || leased.has(root)) return null;
 if (!parser || typeof readBufferView !== 'function') throw Error('Missing projected steam receiver data');
 leased.add(root);
 let mounted = false;
 try {
  const json = parser.json;
  if (await parser.getDependency('node', ROOT) !== root ||
      !near(root.position.toArray(),[-1.399999976158142,1.149999976158142,0]) ||
      root.children.some(child => child.name === NAME)) throw Error('Wrong Garage Right projected steam root');
  for (const valve of VALVES) {
   const ownerDef = json.nodes[valve.node];
   const keeperDef = json.nodes[valve.node - 1];
   const primitive = json.meshes[keeperDef?.mesh]?.primitives?.[0];
   const [owner,keeper] = await Promise.all([
    parser.getDependency('node',valve.node), parser.getDependency('node',valve.node - 1),
   ]);
   if (!json.nodes[ROOT]?.children?.includes(valve.node) ||
       ownerDef?.children?.length !== 1 || ownerDef.children[0] !== valve.node - 1 ||
       ownerDef.extras?.sourceId !== valve.id || keeperDef?.extras?.sourceId !== valve.id+'/keeper-mesh' ||
       owner.parent !== root || keeper.parent !== owner || !owner.visible || !keeper.visible ||
       !near(owner.position.toArray(),valve.position) || !near(keeper.position.toArray(),valve.keeper) ||
       !keeper.isMesh || keeper.isInstancedMesh || keeper.geometry.attributes.position?.count !== 9091 ||
       keeper.geometry.index?.count !== 43656 ||
       primitive?.extensions?.KHR_draco_mesh_compression?.bufferView !== VALVE_VIEW) {
    throw Error('Exact projected steam receiver mismatch '+valve.id);
   }
  }
  const bytes = await readBufferView(VALVE_VIEW);
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
   .map(byte => byte.toString(16).padStart(2,'0')).join('');
  if (digest !== VALVE_SHA) throw Error('Projected steam valve geometry changed');
  if (!live()) return null;
  const steam = createSteam(T,root,() => leased.delete(root));
  mounted = true;
  return steam;
 } finally {
  if (!mounted) leased.delete(root);
 }
}

const plumes = [
 {start:[.324,-.0168,.183],slots:38,life:1.84,drift:.069,cycle:5.1,phase:0,trigger:12.8,repeat:9.4},
 {start:[-.3654,-.2653,.185],slots:26,life:1.64,drift:-.048,cycle:7.3,phase:2.9,trigger:7.5,repeat:11.2},
];
export function createR38SteamDraw(T,root,name) {
 const geometry = new T.BufferGeometry();
 const position = new Float32Array(192);
 const fade = new Float32Array(64);
 const size = new Float32Array(64);
 geometry.setAttribute('position',new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('puffFade',new T.BufferAttribute(fade,1).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('puffSize',new T.BufferAttribute(size,1).setUsage(T.DynamicDrawUsage));
 const material = new T.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,uniforms:{viewportHeight:{value:720}},
  vertexShader:`attribute float puffFade; attribute float puffSize; uniform float viewportHeight; varying float a;
   void main(){a=puffFade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
   float modelScale=length(modelViewMatrix[0].xyz);
   gl_PointSize=clamp(puffSize*viewportHeight*projectionMatrix[1][1]*modelScale/max(.06,-2.0*mv.z),2.0,54.0);}`,
  fragmentShader:`varying float a;void main(){vec2 q=gl_PointCoord*2.0-1.0;
   float r=dot(q,q);float alpha=a*exp(-3.9*r)*(1.0-smoothstep(.5,1.0,r));if(alpha<.004)discard;
   gl_FragColor=vec4(.87,.88,.87,alpha);}`,
 });
 const points = new T.Points(geometry,material);
 points.name = name;
 points.frustumCulled = false;
 points.visible = false;
 points.renderOrder = 6;
 points.onBeforeRender = renderer => { material.uniforms.viewportHeight.value = renderer.domElement.height; };
 root.add(points);
 return {points,geometry,material,position,fade,size};
}

function createSteam(T,root,release) {
 const {points,geometry,material,position,fade,size} = createR38SteamDraw(T,root,NAME);
 let count = [0,0];
 let disposed = false;

 function reset() {
  if (disposed) return;
  count = [0,0];
  fade.fill(0);
  size.fill(0);
  position.fill(0);
  points.visible = false;
  for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
 }
 function step(seconds) {
  if (disposed) return;
  if (!(seconds > 0) || !Number.isFinite(seconds)) { reset(); return; }
  count = [0,0];
  let offset = 0;
  // The early 3.4 s refresh never fired a burst: it only scheduled the first right repeat at 12.8 s.
  for (const [index,plume] of plumes.entries()) {
   const lastTrigger = seconds < plume.trigger ? 0 :
    plume.trigger + Math.floor((seconds-plume.trigger)/plume.repeat)*plume.repeat;
   const sinceTrigger = seconds-lastTrigger;
   const phase = sinceTrigger < 2.95 ? sinceTrigger : (seconds+plume.phase)%plume.cycle;
   const [x,y,z] = plume.start;
   for (let i = 0; i < plume.slots; i++) {
    const particle = offset+i;
    const age = phase-.033*i;
    const life = age/plume.life;
    if (life <= 0 || life >= 1) {
     fade[particle] = 0;
     continue;
    }
    const seed = 2.39996*i;
    const travel = 1-Math.exp(-3.7*age);
    const spread = .024*life;
    const ease = life*life*(3-2*life);
    const dx = ease*(.014*Math.sin(6.2*age+seed)+.007*Math.sin(13.4*age-.75*seed));
    const dy = ease*(.009*Math.sin(5.5*age-seed)+.004*Math.cos(11.1*age+.54*seed));
    const dz = ease*(.012*Math.cos(5.1*age+seed)+.005*Math.sin(14.2*age+seed));
    position[particle*3] = x+plume.drift*travel+Math.cos(seed)*spread+dx;
    position[particle*3+1] = y+.092*life*life+Math.sin(seed)*spread+dy;
    position[particle*3+2] = z+.037*travel+Math.sin(1.41*seed)*spread+dz;
    fade[particle] = (sinceTrigger<2.65?.72:.29)*Math.min(1,14*life)*Math.pow(1-life,1.55);
    size[particle] = .014+.108*life;
    count[index]++;
   }
   offset += plume.slots;
  }
  points.visible = count[0]+count[1] > 0;
  for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
 }
 return Object.freeze({
  step,reset,
  report:() => ({perValve:[...count],slots:64}),
  dispose() {
   if (disposed) return;
   reset();
   disposed = true;
   points.removeFromParent();
   geometry.dispose();
   material.dispose();
   release();
  },
 });
}
