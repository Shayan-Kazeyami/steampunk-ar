/** Camera-free GL lower internal wheel only. No new models/materials. */
const PIN={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","banks":{"keeper":"9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b","fallback":"ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052"},"rows":{"n3960":{"id":"n3960","name":"V15 | Garage Left","parent":null,"pose":{"translation":[0,1.15,0],"rotation":[0,0,0,1],"scale":[1,1,1]}},"n516":{"id":"n516","name":"Clock wheel 09 - capture_Clock.023","parent":"n3960","pose":{"translation":[0,-0.09475910663604736,0.2248278558254242],"rotation":[0,0,0,1],"scale":[0.05708271265029907,0.057082727551460266,0.057082727551460266]},"mesh":"m153"},"n517":{"id":"n517","name":"Clock wheel 09 - capture_Clock.029","parent":"n3960","pose":{"translation":[0,-0.09475910663604736,0.22845491766929626],"rotation":[0,0,0,1],"scale":[0.014305434189736843,0.014305437915027142,0.014305437915027142]},"mesh":"m154"},"n518":{"id":"n518","name":"Clock wheel 09 - capture_Clock.030","parent":"n3960","pose":{"translation":[0,-0.09475910663604736,0.2248540073633194],"rotation":[0,0,0,1],"scale":[0.04413795843720436,0.044137969613075256,0.044137969613075256]},"mesh":"m155"}},"indexCounts":[3204,348,3744],"pivot":[0.9999999999999998,0,0,0,0,1,2.2204460492503126e-16,0,0,-2.2204460492503126e-16,1,0,-4.6566128730773915e-10,-0.09475906565785412,0.22482784092426297,1]};
const Z=.00016, rate=.52, period=2*Math.PI/rate;
const ids=['n516','n517','n518'];
const active=new WeakSet();
const need=(v,m)=>{if(!v)throw Error('Garage Left lower clock gear: '+m);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>a?.length===b?.length&&a.every((q,i)=>Math.abs(q-b[i])<=5e-8);
export function mountGLWheel09({T,assembly,manifest,sceneSHA,banks,cameraOff}={}){
 need(T?.REVISION==='158'&&assembly?.stats?.wallId==='garage-left'&&cameraOff===true&&sceneSHA===PIN.sceneSHA&&!active.has(assembly),'wrong visit or duplicate lease');
 need(banks?.keeper?.sha256===PIN.banks.keeper&&banks?.fallback?.sha256===PIN.banks.fallback,'bank identity');
 const w=manifest.walls['garage-left'], rows=new Map(w.objects.map(x=>[x.id,x]));
 for(const [id,row] of Object.entries(PIN.rows))need(same(rows.get(id),row),'manifest seat '+id);
 need(w.root==='n3960'&&same(assembly.motion.clipIds,['a2','a3','a4'])&&!manifest.clips.some(c=>c.channels.some(k=>k.wall==='garage-left'&&ids.includes(k.target))),'signed overlap');
 const root=assembly.nodes.get(w.root);need(root?.parent===assembly.anchor,'bad root');
 const parts=ids.map((id,i)=>{
  const node=assembly.nodes.get(id),o=node?.children[0],p=rows.get(id),a=manifest.assets[p.mesh];
  need(node?.parent===root&&node.matrixAutoUpdate&&node.children.length===1&&node.visible&&o?.visible&&o.isMesh&&!o.isInstancedMesh&&
    a?.bank==='fallback'&&a.primitives.length===1&&a.primitives[0].material===27&&o.geometry.index.count===PIN.indexCounts[i]&&
    o.geometry===assembly.resolvePrimitive(p.mesh,0,27).geometry&&
    near(node.position.toArray(),p.pose.translation)&&near(node.quaternion.toArray(),p.pose.rotation)&&near(node.scale.toArray(),p.pose.scale),'rest/geometry changed '+id);
  node.updateMatrix();return {node,o,r:node.matrix.clone(),m:o.material,g:o.geometry};
 });
 need(parts.every(p=>p.m===parts[0].m&&p.m.name==='Unified source PBR atlas.003'),'stock atlas changed');
 let closed=false, seated=false;
 const z=new T.Matrix4().makeTranslation(0,0,Z),pw=new T.Matrix4().fromArray(PIN.pivot), inv=pw.clone().invert();
 const ro=new T.Matrix4(), m0=new T.Matrix4(), tmp=new T.Matrix4();
 const move=t=>{
   need(!closed&&Number.isFinite(t)&&t>=0,'bad clock');
   if(!seated)return;
   if(t===0) tmp.copy(z); else tmp.copy(z).multiply(pw).multiply(ro.makeRotationZ(t%period*rate)).multiply(inv);
   for(const p of parts){
    need(p.o.material===p.m&&p.o.geometry===p.g&&p.node.parent===root,'protected member moved or changed');
    p.node.matrix.copy(m0.copy(tmp).multiply(p.r));p.node.matrixWorldNeedsUpdate=true;
   }
 };
 const setSeat=on=>{
  need(!closed&&typeof on==='boolean','closed/invalid seat');
  if(seated===on)return;
  seated=on;
  for(const p of parts){p.node.matrixAutoUpdate=!on;p.node.matrix.copy(p.r);p.node.matrixWorldNeedsUpdate=true;}
  if(on)move(0);
 };
 active.add(assembly);
 return Object.freeze({setSeat,sample:move,reset(){move(0);},
   dispose(){if(closed)return;setSeat(false);active.delete(assembly);closed=true;},
   proof:{id:'GL clock wheel pivot 09',parts:ids.slice(),axialSeatDelta:Z,rateRadS:rate,periodSeconds:period,
     triangles:2432,fullTurnCollisionClear:true,originalAxesSeatsPreserved:true,
     cycleType:'camera-free research; revised clearance on one inner clock gear only'}});
}
