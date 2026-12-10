import {R10_PIN} from './r10-asset-pin.mjs?v=r12-assets';
import {createR38SteamDraw} from './garage-right-projected-steam.mjs?v=r12-assets';

const BARE_SHA = 'e008ff30c7e81ecb0948d2bdef673899c550c25c95031b37fb361caa0d42c389';
const SOURCE_SHA = '16438d9f71aec483fedb90bf8401c3fe36443117b61b075b268969d6e9549101';
const WALL_NODE = 4108;
const GEAR = {
  node: 875, keeper: 874, id: 'n3947', mesh: 33, view: 75, positions: 5887, indices: 18159,
  sha: '45e1fdc06211b85a4432c5652da62a5396af8c89cedd4d0e9d429d95c4eade12',
  at: [.25232720375061035,-.2820419669151306,.1390260010957718],
  scale: [.3957909941673279,.39579087495803833,.39579087495803833],
  offset: .00310, rate: -.622,
};
const COLLAR = {
  node: 3987, id: 'n3813', mesh: 37, view: 88, positions: 720, indices: 1440,
  sha: 'e0502fd0c10ae3f2d7015ba4c3b426ea80772798d61b8d41b4f5ca4f8b9ee7c9',
  at: [.3079076409339905,-.0396726131439209,.15310847759246826],
  rotation: [.5081136226654053,.5081140398979187,-.4917520582675934,.49175262451171875],
  scale: [.03852255269885063,.03852255642414093,.03852255642414093],
  material: 'Driveway | V80 Dark Metal Marked center',
  face: 320,
  corners: [498,499,500],
  vertices: [
    [-.4670226275920868,-.000008404254913330078,.1600894033908844],
    [-.45305511355400085,.03369888663291931,.1600894033908844],
    [-.4670226275920868,-.000008404254913330078,.10212427377700806],
  ],
  origin: [.31033788525,-.045307716,.17533178085],
  direction: [.20327307399,.77921345031,.59287979915],
};
const NAME = 'Garage Left | Projected C44 collar steam';
const leased = new WeakSet();
const expect = (ok,reason) => {
  if (!ok) throw Error('Garage Left restoration: '+reason);
};
const near = (given,pinned) => given?.length===pinned.length &&
  given.every((value,i)=>Math.abs(value-pinned[i])<=2e-7);
const sha256 = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  byte=>byte.toString(16).padStart(2,'0')).join('');

const meshShape = (object,receiver) => object?.isMesh && !object.isInstancedMesh &&
  object.geometry.attributes.position?.count===receiver.positions && object.geometry.index?.count===receiver.indices;
async function verifyPacked(parser,pin,readBufferView) {
  const prim=parser.json.meshes[pin.mesh]?.primitives?.[0];
  expect(prim?.extensions?.KHR_draco_mesh_compression?.bufferView===pin.view,'receiver view changed '+pin.id);
  expect(await sha256(await readBufferView(pin.view))===pin.sha,'receiver bytes changed '+pin.id);
}

async function bindGear(parser,root,protectedIDs,readBufferView) {
  const nativeIDs = new Set(protectedIDs);
  for (const clip of parser.json.animations??[]) for (const channel of clip.channels??[]) {
    nativeIDs.add(parser.json.nodes[channel.target?.node]?.extras?.sourceId);
  }
  expect(![GEAR.id,GEAR.id+'/keeper-mesh'].some(id=>nativeIDs.has(id)),'duplicate E14 pose owner');
  const [gear,keeper] = await Promise.all(
    [GEAR.node,GEAR.keeper].map(index=>parser.getDependency('node',index)));
  expect(gear.parent===root && gear.userData.sourceId===GEAR.id && gear.matrixAutoUpdate && gear.visible &&
    gear.children.length===1 && keeper.parent===gear && keeper.userData.sourceId===GEAR.id+'/keeper-mesh' &&
    keeper.visible && keeper.children.length===0 && keeper.material?.name==='Bronze' && meshShape(keeper,GEAR) &&
    parser.json.nodes[GEAR.keeper]?.mesh===GEAR.mesh &&
    near(gear.position.toArray(),GEAR.at) && near(gear.scale.toArray(),GEAR.scale) &&
    near(gear.quaternion.toArray(),[0,0,0,1]) && near(keeper.position.toArray(),[0,0,0]) &&
    near(keeper.quaternion.toArray(),[0,0,0,1]) && near(keeper.scale.toArray(),[1,1,1]), 'E14 receiver changed');
  await verifyPacked(parser,GEAR,readBufferView);
  return {gear,keeper};
}

async function bindCollar(T,parser,root,readBufferView) {
  const collar = await parser.getDependency('node',COLLAR.node);
  const face = collar.children.find(child=>parser.associations.get(child)?.primitives===0);
  expect(collar.parent===root && collar.userData.sourceId===COLLAR.id && collar.visible &&
    parser.json.nodes[COLLAR.node]?.mesh===COLLAR.mesh &&
    meshShape(face,COLLAR) && face.visible && face.material?.name===COLLAR.material &&
    near(collar.position.toArray(),COLLAR.at) && near(collar.scale.toArray(),COLLAR.scale) &&
    near(collar.quaternion.toArray(),COLLAR.rotation) && near(face.position.toArray(),[0,0,0]) &&
    near(face.quaternion.toArray(),[0,0,0,1]) && near(face.scale.toArray(),[1,1,1]), 'collar receiver changed');
  for (const [i,index] of COLLAR.corners.entries()) {
    const v = new T.Vector3().fromBufferAttribute(face.geometry.attributes.position,index);
    expect(face.geometry.index.getX(3*COLLAR.face+i)===index &&
      near(v.toArray(),COLLAR.vertices[i]), 'directed collar contact changed');
  }
  await verifyPacked(parser,COLLAR,readBufferView);
  return {collar,face};
}

export async function prepareGarageLeftRestoration({
  T,gltf,root,assetSHA256,verifiedSourceSHA256=R10_PIN.motionSourceSHA256,
  readBufferView,protectedIDs=[],allowSteam=false,signal,isCurrent=()=>true,
} = {}) {
  const current = () => !signal?.aborted && isCurrent();
  if (T?.REVISION!=='158' || R10_PIN.sha256!==BARE_SHA || assetSHA256!==BARE_SHA ||
      verifiedSourceSHA256!==SOURCE_SHA || !current() || root?.userData?.wall!=='garage-left' ||
      root.userData.sourceId!=='n3960' || gltf?.scene?.children[0]!==root || leased.has(root)) return null;
  const parser = gltf.parser;
  expect(parser?.json && typeof readBufferView==='function','missing pinned model reader');
  leased.add(root);
  let owned = false;
  try {
    expect(await parser.getDependency('node',WALL_NODE)===root &&
      near(root.position.toArray(),[0,1.149999976158142,0]),'wall owner or pose changed');
    const [gear,collar] = await Promise.allSettled([
      bindGear(parser,root,protectedIDs,readBufferView),
      allowSteam ? bindCollar(T,parser,root,readBufferView) : Promise.resolve(null),
    ]);
    if (!current()) return null;
    const motion = gear.status==='fulfilled' ? createGearMotion(T,root,gear.value) : null;
    const steamBinding = collar.status==='fulfilled' && collar.value && !root.children.some(c=>c.name===NAME);
    const steam = steamBinding ? createSteam(T,root,collar.value) : null;
    const gearHold = gear.status==='rejected' ? String(gear.reason?.message??gear.reason) : null;
    const steamHold = collar.status==='rejected' ? String(collar.reason?.message??collar.reason) :
      allowSteam && !steam ? 'duplicate steam draw' : null;
    let closed = false;
    function reset() { motion?.reset(); steam?.reset(); }
    owned = true;
    return Object.freeze({
      owners:Object.freeze(motion ? [GEAR.id] : []),
      apply(seconds) {
        if (closed) return;
        if (!current() || !Number.isFinite(seconds) || seconds<=0) { reset(); return; }
        motion?.apply(seconds);
        steam?.apply(seconds);
      },
      reset,
      resetSteam(){ if (!closed) steam?.reset(); },
      report:()=>({gear:motion?.report()??{id:GEAR.id,held:gearHold},
        steam:steam?.report()??{id:'gl-c44-right-collar-preview',allowed:allowSteam,held:steamHold}}),
      dispose() {
        if (closed) return;
        motion?.reset();
        steam?.dispose();
        closed=true;
        leased.delete(root);
      },
    });
  } finally {
    if (!owned) leased.delete(root);
  }
}

function createGearMotion(T,root,{gear,keeper}) {
  gear.updateMatrix();
  const rest = gear.matrix.clone();
  const seated = rest.clone();
  seated.elements[14]+=GEAR.offset;
  const rotation = new T.Matrix4();
  const period = 2*Math.PI/Math.abs(GEAR.rate);
  const geometry = keeper.geometry, material = keeper.material;
  let playing = false;
  function reset() {
    if (!playing) return;
    gear.matrix.copy(rest);
    gear.matrixAutoUpdate=true;
    gear.matrixWorldNeedsUpdate=true;
    playing=false;
  }
  return {
    reset,
    apply(seconds) {
      if (gear.parent!==root || keeper.parent!==gear || keeper.geometry!==geometry || keeper.material!==material ||
          !gear.visible || !keeper.visible) { reset(); return; }
      playing=true;
      gear.matrixAutoUpdate=false;
      gear.matrix.copy(seated).multiply(rotation.makeRotationZ((seconds%period)*GEAR.rate));
      gear.matrixWorldNeedsUpdate=true;
    },
    report:()=>({id:GEAR.id,rate:GEAR.rate,seat:GEAR.offset,period,playing}),
  };
}

function createSteam(T,root,{collar,face}) {
  const steam = createR38SteamDraw(T,root,NAME);
  const geometry = face.geometry, material = face.material, slots = 38;
  steam.geometry.setDrawRange(0,slots);
  steam.points.position.fromArray(COLLAR.origin);
  steam.points.quaternion.setFromUnitVectors(new T.Vector3(.069,.092,.037).normalize(),
    new T.Vector3(...COLLAR.direction).normalize());
  let puffs=0;
  function reset() { puffs=0; steam.points.visible=false; }
  return {
    reset,
    apply(seconds) {
      if (collar.parent!==root || face.parent!==collar || face.geometry!==geometry || face.material!==material ||
          !collar.visible || !face.visible) { reset(); return; }
      puffs=stepHistoricalPuffs(seconds,steam,slots);
      steam.points.visible=puffs>0;
      if (puffs) for (const attr of Object.values(steam.geometry.attributes)) attr.needsUpdate=true;
    },
    report:()=>({id:'gl-c44-right-collar-preview',receiver:COLLAR.id,puffs,slots,origin:[...COLLAR.origin]}),
    dispose() {
      reset();
      steam.points.removeFromParent();
      steam.geometry.dispose();
      steam.material.dispose();
    },
  };
}

// Original C44/V10 R38 continuity profile from r38-flow.mjs. Positions remain local to the draw.
function stepHistoricalPuffs(elapsed,{position,fade,size},slots) {
  const span=1.84;
  const ramp=Math.min(1,Math.max(0,(elapsed-.012)/.31));
  const startup=ramp*ramp*(3-2*ramp);
  const phase=elapsed%5.1;
  const pressure=.21+.78*(1-Math.exp(-8*phase))*Math.exp(-1.36*phase);
  let count=0;
  for (let i=0;i<slots;i++) {
    const time=elapsed-span*i/slots;
    if (time<=0) { fade[i]=0; continue; }
    const age=time%span,life=age/span;
    const angle=2.39996*i+Math.floor(time/span)*1.217;
    const reach=1-Math.exp(-3.7*age);
    const spread=.024*life,ease=life*life*(3-2*life);
    position[3*i]=.069*reach+Math.cos(angle)*spread+
      ease*(.014*Math.sin(6.2*age+angle)+.007*Math.sin(13.4*age-.75*angle));
    position[3*i+1]=.092*life*life+Math.sin(angle)*spread+
      ease*(.009*Math.sin(5.5*age-angle)+.004*Math.cos(11.1*age+.54*angle));
    position[3*i+2]=.037*reach+Math.sin(1.41*angle)*spread+
      ease*(.012*Math.cos(5.1*age+angle)+.005*Math.sin(14.2*age+angle));
    fade[i]=startup*pressure*(.82+.18*Math.sin(angle*1.21+1.2))*
      Math.min(1,14*life)*Math.pow(1-life,1.55);
    size[i]=.014+.108*life;
    if (fade[i]>0) count++;
  }
  return count;
}
