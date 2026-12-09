/** Right Side G38 detached, owner-review-only diagnostic. Add 8.5 mm depth to
 * the exact existing keeper, retain archived rotation and restore on lease dispose.
 * No geometry clone, changes to scene JSON, material/effect/solver ownership.
 */
const S='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const K='9771c648a84c1e127ab79c315641e9cdd525a6622c42c4d4d4472166d8bc59ea';
const MID='n11268', P='n16905', ASSET='kg04', OFFSET=.0085, RATE=-.324;
const POS=[-.3900693655014038,-.1352064311504364,.02481345646083355];
const Q=[0,0,0,1], SCALE=[.2547106444835663,.25471052527427673,.25471052527427673];
const need=(a,b)=>{if(!a)throw Error('G38 isolated seat prototype: '+b);};
const E=(a,b)=>a?.length===b.length&&a.every((v,j)=>Number.isFinite(v)&&Math.abs(v-b[j])<1e-9);
const owners=new WeakSet();
export function mountRightG38DepthMotion({T,assembly,manifest,sceneSHA,keeperSHA,wallId,acknowledgeNewSeat,cameraOff}){
 need(T?.REVISION==='158'&&cameraOff===true&&acknowledgeNewSeat===true&&wallId==='right-side','exclusive detached camera-off opt in');
 need(sceneSHA===S&&keeperSHA===K&&!owners.has(assembly),'scene, exact stock keeper or duplicate lease');
 const wall=manifest.walls[wallId],n=wall.objects.find(r=>r.id===MID),art=manifest.assets[ASSET];
 need(wall.root===P&&n?.parent===P&&n?.mesh===ASSET&&art?.bank==='keeper'&&art?.sourceMeshIndex===3,'Incorrect identity');
 need(E(n.pose.translation,POS)&&E(n.pose.rotation,Q)&&E(n.pose.scale,SCALE),'manifest rest changed');
 const host=assembly.nodes.get(MID),root=assembly.nodes.get(P);
 need(host?.parent===root&&host.matrixAutoUpdate&&host.visible&&host.children.length===1,'exact pivot ownership');
 const draw=host.children[0],g=draw?.geometry;
 need(draw?.isMesh&&!draw.isInstancedMesh&&g?.index?.count===18159&&g.attributes.position.count===5887,'exact decoded keeper required');
 need(E(host.position.toArray(),POS)&&E(host.quaternion.toArray(),Q)&&E(host.scale.toArray(),SCALE),'stock neutral receiver required');
 host.updateMatrix();
 const original=host.matrix.clone(),move=original.clone();
 move.elements[14]+=OFFSET;
 const rot=new T.Matrix4();let disposed=false;
 owners.add(assembly);
 function restore(){
  host.matrix.copy(original);host.matrixAutoUpdate=true;
  host.matrixWorldNeedsUpdate=true;assembly.anchor.updateMatrixWorld(true);
 }
 return Object.freeze({
  sample(elapsed){
   need(!disposed&&Number.isFinite(elapsed)&&elapsed>=0,'invalid sample');
   host.matrixAutoUpdate=false;host.matrix.copy(move).multiply(rot.makeRotationZ(RATE*elapsed));
   host.matrixWorldNeedsUpdate=true;assembly.anchor.updateMatrixWorld(true);
  },
  reset(){if(!disposed)restore();},
  dispose(){if(disposed)return;restore();disposed=true;owners.delete(assembly);},
  proof:{wallId,owner:MID,rate:RATE,shiftWallLocal:[0,0,OFFSET],cameraOff:true,detached:true}
 });
}
