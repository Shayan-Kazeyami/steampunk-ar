// Detached Garage Right gear addition. Never mounts with the AR player.
const scenePin='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
export const GR_GEAR_PACKET_SHA='9bdf7d727d85f6ff3527b8fd193666f3185fc622ecf6b16c188a3dc1ebe4d6e3';
const keys=Object.freeze(["n18","n16","n17","n14","n15","n20","n21","n22","n23","n29"]);
const equal=(a,b,eps=0)=>a?.length===b?.length&&a?.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<=eps);
const positive=o=>o?.visible&&o.matrix.determinant()>0;
const ordinaryMirror=new Set(['n20/keeper-mesh','n21/keeper-mesh','n22/keeper-mesh','n23/keeper-mesh']);
const seatHandedness=(o,id)=>o?.visible&&(ordinaryMirror.has(id)?o.matrix.determinant()<0:o.matrix.determinant()>0);
const ok=(v,e)=>{if(!v)throw Error('GR all gears held: '+e);};
const JSONEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const owners=new WeakSet();
const tri=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
export function mountGRRemainingGears({T,assembly,manifest,verifiedManifestSHA,verifiedPacketSHA,packet,wallId,projection,variant,bankRows,signedGear,liveIds}={}){
 ok(T?.REVISION==='158'&&wallId==='garage-right'&&projection==='camera-off-preview'&&variant==='compact'&&
  verifiedManifestSHA===scenePin&&verifiedPacketSHA===GR_GEAR_PACKET_SHA&&packet?.wallId===wallId&&packet.scope==='camera-off-v16-garage-right-gear-positions'&&
  packet.sceneSHA256===scenePin&&packet.sceneRoot==='n470','wrong authorised exact asset/scope');
 ok(assembly?.nodes instanceof Map&&!owners.has(assembly)&&signedGear?.nodes?.join(';')==='n5;n24'&&liveIds?.join(';')==='n5;n24;n4;n6;n25'&&keys.every(k=>!liveIds.includes(k)),
  'existing exact two-gear owner is required and must not be replaced');
 ok(Object.keys(packet.banks).length===5&&Object.keys(bankRows??{}).length===5&&Object.entries(packet.banks).every(([id,sha])=>bankRows[id]?.sha256===sha),'wrong V16 bank roster');
 ok(packet.targets?.length===keys.length&&packet.targets.every((t,i)=>t.id===keys[i]),'unexpected target inventory');
 const m=manifest.walls[wallId],rows=new Map(m.objects.map(r=>[r.id,r])), nodes=assembly.nodes, root=nodes.get(m.root);
 ok(m.root==='n470'&&root?.parent===assembly.anchor&&positive(root),'wrong model root');
 root.updateWorldMatrix(true,true);
 const toWall=root.matrixWorld.clone().invert(),vec=new T.Vector3(),box=new T.Box3(),affine=new T.Matrix4();
 const seen=new Set(), anims=packet.targets.map(t=>{
  ok(equal(t.axisInWall,[0,0,1])&&t.centerInWall?.length===3&&t.centerInWall.every(Number.isFinite)&&
    t.amplitudeRadians>=Math.PI/720&&t.amplitudeRadians<=Math.PI/30&&Math.abs(t.signedRateRadiansPerSecond)>=.4&&Math.abs(t.signedRateRadiansPerSecond)<=.85&&
    t.draws.length===(t.kind==='clock-gear'?2:1),'invalid seat law '+t.id);
  const limits={n18:[-8,2],n16:[-3.5,0],n17:[0,5.5],n14:[-2, 0],n15:[0, 2],n20:[0, 2],n21:[-2, 0],n22:[-0.3, 0],n23:[0, 0.7],n29:[0, 0.6]};
  ok(JSONEqual(t.strokeDegrees,limits[t.id]),'unapproved stroke range '+t.id);
  return {id:t.id,kind:t.kind,center:new T.Vector3().fromArray(t.centerInWall),amp:t.amplitudeRadians,rate:t.signedRateRadiansPerSecond,objects:t.draws.flatMap(s=>{
   const r=rows.get(s.drawHost), n=nodes.get(s.drawHost);
   ok(!seen.has(s.drawHost)&&r?.mesh===s.mesh&&r.parent===s.drawParent&&r.name===s.drawLabel&&JSONEqual(r.pose,s.pose)&&
    JSONEqual(rows.get(s.drawParent)?.pose,s.hostParentPose)&&!r.instances&&seatHandedness(n,s.drawHost)&&n.parent===nodes.get(s.drawParent),
    'receiver ancestry or placement changed '+s.drawHost);
   seen.add(s.drawHost);
   const d=n.children;
   ok(d.length===s.draws.length,'receiver attachments changed '+s.drawHost);
   return d.map((o,i)=>{
     const g=s.draws[i];
     ok(o.isMesh&&!o.isInstancedMesh&&positive(o)&&o.children.length===0&&tri(o)===g.triangles&&
       o.geometry.attributes.position.count===g.positionCount,'wrong decoded draw '+s.drawHost);
     const p=o.geometry.attributes.position;
     affine.multiplyMatrices(toWall,o.matrixWorld);box.makeEmpty();
     for(let j=0;j<p.count;j++)box.expandByPoint(vec.fromBufferAttribute(p,j).applyMatrix4(affine));
     ok(equal(box.min.toArray(),g.bounds[0],1.5e-6)&&equal(box.max.toArray(),g.bounds[1],1.5e-6),
      'wrong exact geometry bounds '+s.drawHost);
     const base=o.matrix.clone();
     return {o,base,auto:o.matrixAutoUpdate,sourceGeometry:o.geometry,drawHost:s.drawHost,left:o.parent.matrixWorld.clone().invert().multiply(root.matrixWorld),
       right:toWall.clone().multiply(o.parent.matrixWorld).multiply(base),tmp:new T.Matrix4()};
   });
  })};
 });
 ok(seen.size===keys.length&&anims.flatMap(e=>e.objects).length===keys.length,'draw roster incomplete');
 const phase=packet.coupledPoseLaw,table=phase?.segments??[];
 ok(phase?.phase?.sourceBaseRate===.46&&phase?.phase?.tempo===3&&table.length===22&&
  table[0].y===0&&table.at(-1).next===5.5&&table.every((r,i)=>r.poly?.length===4&&r.poly.every(Number.isFinite)&&
  (i===0||r.y===table[i-1].next)&&r.next-r.y===.25),'smooth paired phase table changed');
 function pairedAngle(y){
  const seg=table[Math.min(table.length-1,Math.floor(y*4))],t=y-seg.y,[a,b,c,d]=seg.poly;
  return ((a*t+b)*t+c)*t+d;
 }
 owners.add(assembly);
 let retired=false,last=0;
 const R=new T.Matrix4(), rotationCenter=new T.Vector3();
 const reset=()=>{
  if(retired)return;
  last=0;
  for(const a of anims)for(const x of a.objects){x.o.matrix.copy(x.base);x.o.matrixAutoUpdate=x.auto;x.o.matrixWorldNeedsUpdate=true;}
 };
 return Object.freeze({
  nodes:Object.freeze(anims.map(a=>a.id)),
  sample(t){
   if(retired||!Number.isFinite(t)||t<0)return false;
   if(t===0){reset();return true;}
   last=t;
   const y=5.5*(1-Math.cos(.46*t))/2, x=pairedAngle(y);
   for(const a of anims){
     // Choreography only: monotone shaping on the same archived clock phase.
     // f(-1)=-8°, f(0)=0°, f(1)=2°, sign and endpoint derivative remain continuous.
     const s=Math.sin(a.rate*t);
     const degrees=a.id==='n16'?x:a.id==='n17'?y:a.id==='n18'?(3.2*s-3*s*s+1.8*s*s*s):packet.addedGroupedStrokes.signedMaxDegrees[a.id]*(y/5.5);
     R.makeRotationZ(degrees*Math.PI/180);
     R.setPosition(vec.copy(a.center).sub(rotationCenter.copy(a.center).applyMatrix4(R)));
     // R uses the draw's measured axle; matrix multiplication preserves the bind scale and
     // all authored node transforms. Never rotate the casting, dial, mounting cap or gauge.
     for(const x of a.objects){
       x.o.matrixAutoUpdate=false;x.o.matrix.copy(x.tmp.multiplyMatrices(x.left,R).multiply(x.right));x.o.matrixWorldNeedsUpdate=true;
     }
   }
   return true;
  },
  // Certify only two pinned cue receivers. No object pose or waveform is modified.
  signedSparkRestReference(candidate,id,face,draw){
   if(id!=='n15/keeper-mesh'&&id!=='n21/keeper-mesh')return null;
   ok(!retired&&candidate===assembly&&face===58,'foreign spark/rotor lease');
   const a=anims.find(x=>x.id+'/keeper-mesh'===id),x=a?.objects[0];
   ok(x&&a.objects.length===1&&x.o===draw&&x.drawHost===id&&x.o.visible&&x.o.parent===nodes.get(id)&&x.o.geometry===x.sourceGeometry&&
    x.o.matrixAutoUpdate===(last===0?x.auto:false)&&x.o.matrix.equals(last===0?x.base:x.tmp),
    'foreign live transform or draw at signed spark contact');
   return x.base.clone();
  },
  reset,dispose(){if(retired)return;reset();retired=true;owners.delete(assembly);},
  inspect(){return {coupledSeats:['n16','n17'],moving:anims.filter(a=>a.objects.every(x=>!x.o.matrix.equals(x.base))).map(a=>a.id),
    targets:anims.map(a=>({seat:a.id,kind:a.kind,parts:a.objects.length})),timeSeconds:last,reset:anims.every(a=>a.objects.every(x=>x.o.matrix.equals(x.base)&&x.o.matrixAutoUpdate===x.auto)),retired};}
 });
}
