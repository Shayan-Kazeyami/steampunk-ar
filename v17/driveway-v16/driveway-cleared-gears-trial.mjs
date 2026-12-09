/** Detached Driveway independent gear demo. Physically clear exact unchanged
 * seats only. 1.14 rad/s (= 3 x archived .38 rad/s reference magnitude);
 * these two extra motions are new and not represented as archived animation.
 */
const D={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","banks":{"keeper":"e3a99e0c4964e41942e22e6a8d40b923560cb848077d9ad05bfc4efd525a25b8","v07_sources":"85210d1f1642d2d84c0893e392311102cdec08de9853b4ca43b7ee1f5867771b","fallback":"798fbba4afbdee43e54fecb4800521b744c5b402adfe9eaa62bc058a66408a89","v11-driveway-gauges":"0c995ca11ca7d12025e2c5be9bc3945488d46f5b20e6ef3d3e2b3e3a5ce4fbaf"},"entries":[{"id":"n18788","name":"mobile_05 STEAM PARKS 02.039","mesh":"n18787","sourceAsset":"kg01","rootMatrix":[1,0,0,0,0,1,0,0,0,0,1,0,0.20595766603946686,-0.13354481756687164,0.04177713394165039,1],"seatMatrix":[0.08096211539981596,-0.030637665343056,-0.0,0,0.030637665343056,0.08096211539981596,0,0,0,-0.0,0.08656524866819382,0,0,0,0,1],"triangleCount":4094,"vertexCount":3151,"rate":-1.14},{"id":"n18792","name":"mobile_05 STEAM PARKS 02.041","mesh":"n18791","sourceAsset":"kg01","rootMatrix":[1,0,0,0,0,1,0,0,0,0,1,0,-0.044671788811683655,0.09974917769432068,0.01962447166442871,1],"seatMatrix":[-0.0005200547849044429,0.08656358963802795,0,0,-0.08656358963802795,-0.0005200547849044429,0,0,0,0,0.0865667462348938,0,0,0,0,1],"triangleCount":4094,"vertexCount":3151,"rate":1.14}],"motionAuthority":"New reversible detached loops measured from existing archive .38 rad/s magnitude x3; not historical channels, match phase neither G007 nor default."};
const used=new WeakSet();
const requireTruth=(ok,msg)=>{if(!ok)throw Error('Driveway clearance trial: '+msg);};
const equal=(a,b)=>a?.length===b?.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<2e-8);
export function mountDrivewayClearedGearTrial({T,assembly,manifest,sceneSHA,bankPins,wallId,authorizedTrial,cameraOff}){
 requireTruth(T?.REVISION==='158'&&cameraOff===true&&authorizedTrial===true&&wallId==='driveway','explicit camera-off trial only');
 requireTruth(sceneSHA===D.sceneSHA&&!used.has(assembly)&&Object.keys(bankPins).length===Object.keys(D.banks).length&&
   Object.entries(D.banks).every(([k,v])=>bankPins[k]?.sha256===v),'stock manifest / banks or lease changed');
 const root=assembly.nodes.get('n18656'), rows=new Map(manifest.walls.driveway.objects.map(o=>[o.id,o]));
 requireTruth(manifest.walls.driveway.root==='n18656'&&root&&assembly.motion.clipIds.length===1&&assembly.motion.clipIds[0]==='a10','stock wall / signed clip identity');
 requireTruth(manifest.clips.find(c=>c.id==='a10')?.channels.every(c=>c.target==='n18820'),'existing signed gear must remain independent');
 const E=D.entries.map(e=>{
  const n=assembly.nodes.get(e.id), c=assembly.nodes.get(e.mesh), h=c?.children[0];
  const r=rows.get(e.id), rv=rows.get(e.mesh);
  requireTruth(n&&c&&n.parent===root&&c.parent===n&&n.children.length===1&&c.children.length===1&&h?.isMesh&&!h.isInstancedMesh&&h.visible&&c.visible&&n.visible&&n.matrixAutoUpdate,'pivot or rendered child drift '+e.id);
  requireTruth(r?.name===e.name&&r.parent==='n18656'&&rv?.mesh===e.sourceAsset&&rv.parent===e.id,'signed placement identity changed '+e.id);
  n.updateMatrix();if(c.matrixAutoUpdate)c.updateMatrix();
  requireTruth(equal(n.matrix.toArray(),e.rootMatrix)&&equal(c.matrix.toArray(),e.seatMatrix)&&h.geometry.index?.count===e.triangleCount*3&&h.geometry.attributes.position.count===e.vertexCount,'rest matrix or decoded geometry drift '+e.id);
  const rest=n.matrix.clone();
  return {e,n,rest,auto:n.matrixAutoUpdate};
 });
 const R=new T.Matrix4();let disposed=false,running=false;used.add(assembly);
 function reset(){
  if(!running)return;
  for(const {n,rest,auto} of E){n.matrix.copy(rest);n.matrixAutoUpdate=auto;n.matrixWorldNeedsUpdate=true;}
  assembly.anchor.updateMatrixWorld(true);running=false;
 }
 return Object.freeze({
  sample(t){
   requireTruth(!disposed&&Number.isFinite(t)&&t>=0,'invalid elapsed time');
   if(t===0){reset();return;}
   for(const {e,n,rest} of E){n.matrixAutoUpdate=false;n.matrix.copy(rest).multiply(R.makeRotationZ(t*e.rate));n.matrixWorldNeedsUpdate=true;}
   assembly.anchor.updateMatrixWorld(true);running=true;
  },
  reset,dispose(){if(disposed)return;reset();disposed=true;used.delete(assembly);},
  proof:{wallId,count:E.length,ids:E.map(x=>x.e.id),rates:E.map(x=>x.e.rate),seatShiftMM:0,stockSignedGear:'n18820',cameraOff:true,detached:true}
 });
}
