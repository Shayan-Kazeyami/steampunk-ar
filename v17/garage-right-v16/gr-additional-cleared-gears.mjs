/** Validated, transform-only Garage Right gears n4 / n6 / n25. Camera-free V16 only. */
const EVIDENCE={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","pins":{"keeper":"c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5","v07_sources":"6d4f767bf6d64efb841c0608d0556a4d990b4917856a2832b58177f9eb423df6","fallback":"81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a","g016":"2a160a9751e1d249d9169a7d7401f05eb73a9e642beec6847215f6ebb3feacf8","v11_watch_g042":"aa894b719b9ca633252e2006b3fa425fb1391a1a5c5505037055f32fb638a1ae"},"targets":{"n4":{"row":{"id":"n4","name":"GR09 | Central spoked gear - G7 catalog mesh","parent":"n470","pose":{"translation":[0,0.3361274302005768,0.17889641225337982],"rotation":[0.7071065902709961,0,0,0.7071069478988647],"scale":[0.4853792190551758,0.4967923164367676,0.48537909984588623]}},"receiver":{"id":"n4/keeper-mesh","name":"GR09 | Central spoked gear - G7 catalog mesh | approved keeper","parent":"n4","mesh":"kg02","pose":{"matrix":[1.0,0.0,0.0,0.0,0.0,7.549790126404332e-08,-1.0,0.0,0.0,1.0,7.549790126404332e-08,0.0,0.0,0.0,0.0,1.0]}},"triangles":5501,"rate":22.5,"rateSource":"recovered V12 private authored cadence"},"n6":{"row":{"id":"n6","name":"10 INNER RING V2 - Optimized.035","parent":"n470","pose":{"translation":[-0.21168604493141174,-0.27306830883026123,0.1913706660270691],"rotation":[0.6199092268943787,-0.3401651382446289,-0.34016504883766174,0.6199097633361816],"scale":[0.11208751797676086,0.11208749562501907,0.11208752542734146]}},"receiver":{"id":"n6/keeper-mesh","name":"10 INNER RING V2 - Optimized.035 | shared V01 mesh","parent":"n6","mesh":"kg03","pose":{"matrix":[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]}},"triangles":4641,"rate":-42,"rateSource":"new full-sweep-cleared authored cadence"},"n25":{"row":{"id":"n25","name":"10 INNER RING V2.062","parent":"n470","pose":{"translation":[-0.21537822484970093,-0.2308780401945114,0.16416095197200775],"rotation":[0.6897152662277222,0.15586140751838684,0.15586136281490326,0.6897153854370117],"scale":[0.16228806972503662,0.44179144501686096,0.16228803992271423]}},"receiver":{"id":"n25/keeper-mesh","name":"10 INNER RING V2.062 | shared V01 mesh","parent":"n25","mesh":"kg03","pose":{"matrix":[1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]}},"triangles":4641,"rate":28,"rateSource":"new full-sweep-cleared authored cadence"}}};
const LIMIT=Object.freeze(['n4','n6','n25']);
const active=new WeakSet();
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b,t=1e-8)=>a?.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<=t);
const require=(ok,detail)=>{if(!ok)throw Error('Garage Right three cleared gears: '+detail);};
export function mountGarageRightExtraGears({T,assembly,manifest,signedSceneSHA,compactPins,cameraOff}){
 require(T?.REVISION==='158'&&cameraOff===true&&assembly?.stats?.wallId==='garage-right'&&signedSceneSHA===EVIDENCE.sceneSHA,'wrong scene, route or renderer');
 require(!active.has(assembly)&&assembly.nodes instanceof Map,'duplicate or invalid assembly');
 for(const [key,pin] of Object.entries(EVIDENCE.pins))require(compactPins?.[key]?.sha256===pin,'unexpected Garage Right bank '+key);
 require(eq(Object.keys(EVIDENCE.targets),LIMIT),'mover allowlist drift');
 const wall=manifest.walls['garage-right'], root=assembly.nodes.get('n470'), rows=new Map(wall.objects.map(o=>[o.id,o]));
 require(wall.root==='n470'&&root?.parent===assembly.anchor&&near(root.quaternion.toArray(),[0,0,0,1])&&near(root.scale.toArray(),[1,1,1]),'stable pivot frame changed');
 const movers=LIMIT.map(id=>{
  const e=EVIDENCE.targets[id],o=assembly.nodes.get(id),s=assembly.nodes.get(e.receiver.id);
  const m=s?.children[0],asset=manifest.assets[e.receiver.mesh],p=e.row.pose;
  require(e.row.parent==='n470'&&e.receiver.parent===id&&e.receiver.id===id+'/keeper-mesh'&&
   eq(rows.get(id),e.row)&&eq(rows.get(e.receiver.id),e.receiver),'saved seat changed '+id);
  require(o?.parent===root&&o.matrixAutoUpdate&&o.children.length===1&&o.children[0]===s&&o.visible&&s.visible&&!s.matrixAutoUpdate&&near(s.matrix.toArray(),e.receiver.pose.matrix),'loaded pivot changed '+id);
  require(s.children.length===1&&m?.isMesh&&!m.isInstancedMesh&&m.visible&&asset?.bank==='keeper'&&asset.primitives.length===1&&
   (m.geometry.index?.count??m.geometry.attributes.position.count)===e.triangles*3&&
   m.geometry===assembly.resolvePrimitive(e.receiver.mesh,0,asset.primitives[0].material).geometry,'decoded keeper changed '+id);
  require(!manifest.clips.some(c=>c.channels.some(track=>track.wall==='garage-right'&&track.target===id)),'timing ownership conflict '+id);
  const q=o.quaternion.toArray(),signed=p.rotation.map(v=>-v);
  require(near(o.position.toArray(),p.translation)&&near(o.scale.toArray(),p.scale)&&
   (near(q,p.rotation,9e-8)||near(q,signed,9e-8)),'mount must begin at signed rest '+id);
  return {o,rest:o.quaternion.clone(),deg:e.rate,period:360/Math.abs(e.rate)};
 });
 active.add(assembly);
 let disposed=false;
 const z=new T.Vector3(0,0,1),turn=new T.Quaternion();
 const reset=()=>{if(disposed)return;for(const x of movers){x.o.quaternion.copy(x.rest);x.o.updateMatrix();}};
 return Object.freeze({
   nodes:LIMIT,
   sample(t){
    require(!disposed&&Number.isFinite(t)&&t>=0,'invalid time or released owner');
    if(t===0){reset();return;}
    for(const {o,rest,deg,period} of movers){
     turn.setFromAxisAngle(z,(t%period)*deg*Math.PI/180);
     o.quaternion.copy(rest).premultiply(turn).normalize();o.updateMatrix();
    }
   },
   reset,
   dispose(){if(disposed)return;reset();disposed=true;active.delete(assembly);},
   report(){return LIMIT.map(id=>Object.freeze({id,rateDegreesPerSec:EVIDENCE.targets[id].rate,rateSource:EVIDENCE.targets[id].rateSource}));}
 });
}
