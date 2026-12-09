/** One camera-free Garage Left Open Frame gear, clearance pilot. No shared mesh edits. */
const PIN={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","target":"n3947","rows":{"n3947":{"id":"n3947","name":"GLeft gear 14 Open Frame","parent":"n3960","pose":{"translation":[0.25232720375061035,-0.2820419669151306,0.1390260010957718],"rotation":[0,0,0,1],"scale":[0.3957909941673279,0.39579087495803833,0.39579087495803833]}},"n3947/keeper-mesh":{"id":"n3947/keeper-mesh","name":"GLeft gear 14 Open Frame | shared V01 mesh","parent":"n3947","mesh":"kg04","pose":{"matrix":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}},"n3960":{"id":"n3960","name":"V15 | Garage Left","parent":null,"pose":{"translation":[0,1.15,0],"rotation":[0,0,0,1],"scale":[1,1,1]}},"n689":{"id":"n689","name":"Garage optimized atlas target.001","parent":"n3960","pose":{"translation":[-0.00071966607356444,0.3361273407936096,0.17889641225337982],"rotation":[0.7071053385734558,0.001442966633476317,0.0014429664006456733,0.707105278968811],"scale":[0.4853782653808594,0.49679404497146606,0.4853782057762146]},"mesh":"m326"}},"banks":{"keeper":"9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b","fallback":"ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052"}};
const movedBy=.00310, rate=-.622, period=2*Math.PI/Math.abs(rate);
const owners=new WeakSet();
const need=(x,m)=>{if(!x)throw Error('Garage Left open frame: '+m);};
const near=(a,b,e=5e-8)=>a?.length===b.length&&a.every((n,i)=>Number.isFinite(n)&&Math.abs(n-b[i])<=e);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mountGarageLeftOpenFrame({T,assembly,manifest,sceneSHA,banks,cameraOff}){
 need(T?.REVISION==='158'&&cameraOff===true&&assembly?.stats?.wallId==='garage-left'&&sceneSHA===PIN.sceneSHA,'wrong camera-free model');
 for(const [k,v] of Object.entries(PIN.banks))need(banks?.[k]?.sha256===v,'wrong bank '+k);
 need(PIN.target==='n3947'&&!owners.has(assembly),'duplicate owner');
 const wall=manifest.walls['garage-left'], rows=new Map(wall.objects.map(o=>[o.id,o]));
 for(const [k,r] of Object.entries(PIN.rows))need(same(rows.get(k),r),'changed layout '+k);
 const h=assembly.nodes.get('n3947'),c=assembly.nodes.get('n3947/keeper-mesh'),p=assembly.nodes.get('n3960');
 const g=c?.children[0], original=PIN.rows.n3947.pose, asset=manifest.assets.kg04;
 need(wall.root==='n3960'&&p.parent===assembly.anchor&&h.parent===p&&h.children.length===1&&h.children[0]===c&&
  h.matrixAutoUpdate&&!c.matrixAutoUpdate&&near(c.matrix.toArray(),PIN.rows['n3947/keeper-mesh'].pose.matrix)&&
  c.children.length===1&&g?.isMesh&&!g.isInstancedMesh&&g.visible&&h.visible&&c.visible,'render owner changed');
 need(asset?.bank==='keeper'&&asset.primitives.length===1&&g.geometry.index.count===6053*3&&
  g.geometry===assembly.resolvePrimitive('kg04',0,asset.primitives[0].material).geometry,'decoded Open Frame keeper changed');
 need(near(h.position.toArray(),original.translation)&&near(h.quaternion.toArray(),original.rotation)&&near(h.scale.toArray(),original.scale)&&
   !manifest.clips.some(x=>x.channels.some(k=>k.wall==='garage-left'&&k.target==='n3947')),'rest pivot or clip changed');
 h.updateMatrix();
 const before=h.matrix.clone(), corrected=before.clone();
 corrected.elements[14]+=movedBy;
 const rt=new T.Matrix4(), t=new T.Matrix4();
 let seated=false,closed=false;
 const setSeat=on=>{
  need(!closed&&typeof on==='boolean','released owner');
  if(seated===on)return;
  if(on){h.matrixAutoUpdate=false;h.matrix.copy(corrected);}
  else{h.matrix.copy(before);h.matrixAutoUpdate=true;}
  h.matrixWorldNeedsUpdate=true;seated=on;
 };
 const sample=(s)=>{
  need(!closed&&Number.isFinite(s)&&s>=0,'bad clock');
  if(!seated)return;
  t.copy(corrected).multiply(rt.makeRotationZ((s%period)*rate));
  h.matrix.copy(t);h.matrixWorldNeedsUpdate=true;
 };
 owners.add(assembly);
 return Object.freeze({setSeat,sample,reset(){sample(0);},dispose(){if(closed)return;setSeat(false);owners.delete(assembly);closed=true;},
  proof:{id:'n3947',seatedDelta:[0,0,movedBy],projectedCenterXYUnchanged:true,axisUnchanged:true,browserMeshTriangles:6053,
   rateRadS:rate,periodSeconds:period,scope:'one Open Frame gear only; stock pipes, neighbor gears and clock hands unchanged'}});
}
