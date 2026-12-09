
const expectedScene='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const expectedBanks=Object.freeze({keeper:'9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b',fallback:'ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052'});
const receipt=Object.freeze([{"id":"n554","support":"n659","asset":"m191","rest":[-0.34713923931121826,-0.07207739353179932,1.3730413913726807],"triangles":60,"wallDz":-0.004532011592035354},{"id":"n555","support":"n659","asset":"m192","rest":[-0.3437674939632416,-0.07207738608121872,0.541410505771637],"triangles":66,"wallDz":-0.0045320152933581576},{"id":"n556","support":"n659","asset":"m193","rest":[-0.3445484936237335,-0.07207738608121872,0.7333536744117737],"triangles":62,"wallDz":-0.004532015294647904},{"id":"n557","support":"n659","asset":"m194","rest":[-0.3474074602127075,-0.07207738608121872,1.4370079040527344],"triangles":64,"wallDz":-0.004532015292972826},{"id":"n558","support":"n659","asset":"m195","rest":[-0.3440282642841339,-0.07207740843296051,0.6054151654243469],"triangles":68,"wallDz":-0.004532004190827789},{"id":"n559","support":"n659","asset":"m196","rest":[-0.3476451337337494,-0.0720774382352829,1.5009965896606445],"triangles":62,"wallDz":-0.0045319893831439325},{"id":"n560","support":"n659","asset":"m197","rest":[-0.34427738189697266,-0.07207739353179932,0.6693738102912903],"triangles":66,"wallDz":-0.004532011591564702},{"id":"n561","support":"n659","asset":"m198","rest":[-0.3468746244907379,-0.07207740098237991,1.3090887069702148],"triangles":64,"wallDz":-0.004532007891841952},{"id":"n562","support":"n659","asset":"m199","rest":[-0.3458276391029358,-0.07207740843296051,1.0532081127166748],"triangles":64,"wallDz":-0.004532004190822239},{"id":"n597","support":"n660","asset":"m234","rest":[0.3382521867752075,-0.07207732647657394,1.1839442253112793],"triangles":64,"wallDz":-0.00453203056294553},{"id":"n598","support":"n660","asset":"m235","rest":[0.3377596437931061,-0.07207734137773514,1.311897873878479],"triangles":62,"wallDz":-0.0045320231681402895},{"id":"n599","support":"n660","asset":"m236","rest":[0.3374651074409485,-0.07207733392715454,1.3758231401443481],"triangles":64,"wallDz":-0.004532026860242358},{"id":"n600","support":"n660","asset":"m237","rest":[0.3393044173717499,-0.07207733392715454,0.9280300736427307],"triangles":62,"wallDz":-0.004532026861888264},{"id":"n601","support":"n660","asset":"m238","rest":[0.3406299650669098,-0.07207734882831573,0.6082080602645874],"triangles":68,"wallDz":-0.004532019457442567},{"id":"n602","support":"n660","asset":"m239","rest":[0.3398379683494568,-0.07207731902599335,0.8001327514648438],"triangles":64,"wallDz":-0.004532034264725551},{"id":"n573","support":"n538","asset":"m210","rest":[-0.017753321677446365,-0.032497454434633255,0.5460464358329773],"triangles":66,"wallDz":-0.024192348533726354},{"id":"n574","support":"n538","asset":"m211","rest":[-0.021386805921792984,-0.03249760717153549,1.4385656118392944],"triangles":66,"wallDz":-0.02419231004580828},{"id":"n575","support":"n538","asset":"m212","rest":[-0.01931121200323105,-0.032497525215148926,0.9285687208175659],"triangles":66,"wallDz":-0.02419232939313208},{"id":"n576","support":"n538","asset":"m213","rest":[-0.019572347402572632,-0.03249751403927803,0.9923151731491089],"triangles":68,"wallDz":-0.024192337615698514},{"id":"n577","support":"n538","asset":"m214","rest":[-0.021638743579387665,-0.03249765560030937,1.5023046731948853],"triangles":66,"wallDz":-0.02419228865130436},{"id":"n578","support":"n538","asset":"m215","rest":[-0.018032513558864594,-0.032497476786375046,0.6098357439041138],"triangles":66,"wallDz":-0.02419234011140735},{"id":"n579","support":"n538","asset":"m216","rest":[-0.018284233286976814,-0.03249749913811684,0.673591136932373],"triangles":66,"wallDz":-0.024192331674216676},{"id":"n580","support":"n538","asset":"m217","rest":[-0.021135635673999786,-0.03249761462211609,1.3748315572738647],"triangles":60,"wallDz":-0.024192303669786183},{"id":"n581","support":"n539","asset":"m218","rest":[0.014342030510306358,-0.032497525215148926,0.9287071824073792],"triangles":68,"wallDz":-0.024192329531107514},{"id":"n582","support":"n539","asset":"m219","rest":[0.012257802300155163,-0.03249760717153549,1.4387155771255493],"triangles":68,"wallDz":-0.02419231018378394},{"id":"n583","support":"n539","asset":"m220","rest":[0.014081393368542194,-0.03249751403927803,0.9924530982971191],"triangles":66,"wallDz":-0.024192337753682305},{"id":"n584","support":"n539","asset":"m221","rest":[0.011984921991825104,-0.03249765560030937,1.5024625062942505],"triangles":60,"wallDz":-0.02419228880209591},{"id":"n585","support":"n539","asset":"m222","rest":[0.015900403261184692,-0.032497454434633255,0.5462062954902649],"triangles":66,"wallDz":-0.02419234867170382},{"id":"n586","support":"n539","asset":"m223","rest":[0.013839039951562881,-0.03249756619334221,1.0561871528625488],"triangles":64,"wallDz":-0.024192314512930926},{"id":"n587","support":"n539","asset":"m224","rest":[0.015621938742697239,-0.032497476786375046,0.6099730730056763],"triangles":66,"wallDz":-0.02419234024938245},{"id":"n588","support":"n539","asset":"m225","rest":[0.013536542654037476,-0.03249755874276161,1.1199383735656738],"triangles":64,"wallDz":-0.02419232089590702},{"id":"n589","support":"n539","asset":"m226","rest":[0.012522281147539616,-0.0324975848197937,1.3749548196792603],"triangles":62,"wallDz":-0.024192318613377825}]);
const open=new WeakSet();
function need(test,msg){if(!test)throw Error('GL upright seating: '+msg);}
const eq=(a,b,e=0)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=e);
/** Optional Garage Left camera-off review: translate only 32 rivet owners against their exact receiving pads. */
export function prepareGarageLeftUprightSeating({T,assembly,manifest,sceneSHA,bankPins,cameraOff}){
 need(T?.REVISION==='158'&&cameraOff===true&&sceneSHA===expectedScene&&assembly.stats?.wallId==='garage-left','wrong scene or viewer');
 need(assembly.motion?.clipIds?.length===3&&assembly.motion.clipIds.every((x,i)=>x===['a2','a3','a4'][i]),'wrong signed clips');
 need(Object.entries(expectedBanks).every(([k,v])=>(bankPins[k]?.sha256??bankPins[k])===v),'different compact banks');
 const spec=manifest.walls['garage-left'], root=assembly.nodes.get(spec.root), parent=assembly.nodes.get('n689');
 need(root?.userData.sceneId==='n3960'&&root.parent===assembly.anchor&&parent?.parent===root&&!open.has(root),'wrong static mount hierarchy');
 const prototype=spec.objects.find(x=>x.id==='n689');
 need(prototype.mesh==='m326'&&parent.children.filter(x=>x.isMesh).length===2,'not the original backing owner');
 root.updateWorldMatrix(true,true);
 const localBasis=root.matrixWorld.clone().invert().multiply(parent.matrixWorld),inv=new T.Matrix3().setFromMatrix4(localBasis).invert();
 const byID=new Map(spec.objects.map(x=>[x.id,x]));
 const items=receipt.map(r=>{
  const row=byID.get(r.id), target=assembly.nodes.get(r.id), receiver=assembly.nodes.get(r.support);
  need(row?.mesh===r.asset&&row.parent==='n689'&&eq(row.pose.translation,r.rest)&&target?.parent===parent&&
       eq(target.position.toArray(),r.rest,1e-14)&&target.children.length===1&&target.children[0].isMesh&&!target.children[0].isInstancedMesh,'rivet changed: '+r.id);
  const support=byID.get(r.support);
  need(receiver?.userData.sceneId===r.support&&receiver.parent===parent&&support.parent==='n689'&&
   eq(receiver.position.toArray(),support.pose.translation,1e-12)&&eq(receiver.quaternion.toArray(),support.pose.rotation,1e-6)&&
   eq(receiver.scale.toArray(),support.pose.scale,1e-12),'physical support changed: '+r.support);
  const parts=receiver.children.filter(c=>c.isMesh),spec=manifest.assets[support.mesh]?.primitives??[];
  need(parts.length===spec.length&&parts.every((n,i)=>n.geometry===assembly.resolvePrimitive(support.mesh,i,spec[i].material).geometry),'receiving surface changed: '+r.support);
  need(!manifest.clips.some(c=>c.channels.some(k=>k.wall==='garage-left'&&k.target===r.id)),'moving target: '+r.id);
  const draw=target.children[0], prim=manifest.assets[r.asset].primitives[0];
  need(manifest.assets[r.asset].primitives.length===1&&assembly.resolvePrimitive(r.asset,0,prim.material).geometry===draw.geometry&&
       (draw.geometry.index?.count??draw.geometry.attributes.position.count)===r.triangles*3,'different rivet geometry: '+r.id);
  const pos=target.position.clone();
  const offset=new T.Vector3(0,0,r.wallDz).applyMatrix3(inv);
  return {r,target,pos,candidate:pos.clone().add(offset),q:target.quaternion.clone(),s:target.scale.clone()};
 });
 need(items.length===32,'truncated keeper list');open.add(root);
 let active=false,closed=false;
 const staticBasis=localBasis.toArray();
 function set(next){
  need(!closed&&typeof next==='boolean','invalid lease state');
  if(next===active)return;
  need(eq(root.matrixWorld.clone().invert().multiply(parent.matrixWorld).toArray(),staticBasis,1e-13),'mount parent transform changed');
  need(items.every(x=>eq(x.target.position.toArray(),(active?x.candidate:x.pos).toArray(),1e-14)&&
    eq(x.target.quaternion.toArray(),x.q.toArray(),1e-14)&&eq(x.target.scale.toArray(),x.s.toArray(),1e-14)),'rivet transform changed');
  const before=next?items.map(x=>new T.Vector3().setFromMatrixPosition(x.target.matrixWorld)):null;
  for(const x of items)x.target.position.copy(next?x.candidate:x.pos);
  root.updateWorldMatrix(true,true);
  if(next){
   const basis=root.matrixWorld.clone().invert();
   const passed=items.every((x,i)=>{
    const delta=new T.Vector3().setFromMatrixPosition(x.target.matrixWorld).applyMatrix4(basis).sub(before[i].applyMatrix4(basis));
    return Math.abs(delta.x)<1e-12&&Math.abs(delta.y)<1e-12&&Math.abs(delta.z-x.r.wallDz)<1e-12;
   });
   if(!passed){for(const x of items)x.target.position.copy(x.pos);root.updateWorldMatrix(true,true);}
   need(passed,'would change the front XY layout');
  }
  active=next;
 }
 return {set,dispose(){if(closed)return;set(false);open.delete(root);closed=true;},
  status(){return {active,changed:active?items.length:0,scope:'Garage Left upright seam rivets only',cameraOff:true,
     minModeledRemainingGapMm:.014,outerCount:15,innerCount:17,sourceGeometryChanges:0,
     addedDraws:0,pivotsOrClockChanges:0,placements:items.map(x=>({id:x.r.id,wallZ:x.r.wallDz,support:x.r.support}))};}};
}

