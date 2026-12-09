/** Garage Left .004 pressure gauge: four part Z-only mount experiment. */
const PIN={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","keeper":"9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b","fallback":"ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052","receivePNHash":"cf3b0746766a4736d91830b32da583dd2aeb58c6633b27490d0d8311135ce9ec","receiveIndexHash":"b358563c947f577ead66fdd6e4624da1b864704bebdffe9b9a4b66c52945a386","rows":{"n3960":{"id":"n3960","name":"V15 | Garage Left","parent":null,"pose":{"translation":[0,1.15,0],"rotation":[0,0,0,1],"scale":[1,1,1]}},"n689":{"id":"n689","name":"Garage optimized atlas target.001","parent":"n3960","pose":{"translation":[-0.00071966607356444,0.3361273407936096,0.17889641225337982],"rotation":[0.7071053385734558,0.001442966633476317,0.0014429664006456733,0.707105278968811],"scale":[0.4853782653808594,0.49679404497146606,0.4853782057762146]},"mesh":"m326"},"n536":{"id":"n536","name":"GL | Complete pressure gauge bodies linked | gauge .004","parent":"n689","pose":{"translation":[0.6505244374275208,0.0003162668435834348,0.9571372866630554],"rotation":[0,0.9807853102684021,0,0.19509035348892212],"scale":[1,1,1]},"mesh":"m173"},"n657":{"id":"n657","name":"GL | Packed pressure-gauge front disks | .004","parent":"n689","pose":{"translation":[0.6505244374275208,0.0003162668435834348,0.9571372866630554],"rotation":[0,0,0,1],"scale":[1,1,1]},"mesh":"m294"},"n699":{"id":"n699","name":"GL native Gauge pointer capture_Steam Pressure Gauge.004","parent":"n3960","pose":{"translation":[0.31692421436309814,-0.1271536946296692,0.17905347049236298],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg13"},"n701":{"id":"n701","name":"GL native Gauge spindle capture_Steam Pressure Gauge.004","parent":"n3960","pose":{"translation":[0.31692421436309814,-0.1271536946296692,0.17905347049236298],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg14"}},"indexCounts":[4419,99,1680,168]};
const wall=.039924, ids=['n536','n657','n699','n701'];const held=new WeakSet();
const need=(ok,msg)=>{if(!ok)throw Error('Garage Left .004 gauge seat: '+msg)};
function near(a,b,t=5e-8){return a?.length===b.length&&a.every((p,i)=>Math.abs(p-b[i])<=t);}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
export async function prepareGLRightGaugeSeat({T,assembly,manifest,banks,sceneSHA,cameraOff,dialProof,rivetProof}={}){
 need(T?.REVISION==='158'&&assembly?.stats?.wallId==='garage-left'&&cameraOff===true&&sceneSHA===PIN.sceneSHA&&!held.has(assembly),'scope');
 need(banks?.keeper?.sha256===PIN.keeper&&banks?.fallback?.sha256===PIN.fallback,'source banks changed');
 need(dialProof?.phase==='on'&&same(dialProof.targets,['n657','n658'])&&rivetProof?.phase==='on','capture requires exact existing gauge + rivet controls');

 const d=assembly.nodes; const tri=d.get('n689')?.children.find(x=>x.isMesh&&x.geometry.index.count===96063); need(tri,'structural primitive'); const g=tri.geometry,a=g.attributes.position; const p=new Float32Array(a.count*3); for(let j=0;j<a.count;j++)p.set([a.getX(j),a.getY(j),a.getZ(j)],3*j); const dig=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(x=>x.toString(16).padStart(2,'0')).join(''); need(await dig(p)===PIN.receivePNHash&&await dig(Uint32Array.from(g.index.array))===PIN.receiveIndexHash,'unverified receiver bytes'); const w=manifest.walls['garage-left'];let rows=new Map(w.objects.map(o=>[o.id,o]));
 const root=d.get(w.root),panel=d.get('n689');need(root?.parent===assembly.anchor&&panel?.parent===root,'structure changed');
 for(const [i,e] of Object.entries(PIN.rows))need(same(e,rows.get(i)),'owner manifest drift '+i);
 need(w.root==='n3960'&&!manifest.clips.some(x=>x.channels.some(k=>ids.includes(k.target))),'unexpected gauge animation');
 root.updateWorldMatrix(true,true);
 const seat=ids.map((id,j)=>{
  const h=d.get(id), parent=j<2?panel:root,g=h?.children[0];
  need(h?.matrixAutoUpdate===true&&h.parent===parent&&h.children.length===1&&g?.isMesh&&g.visible&&
    (g.geometry.index?.count??g.geometry.attributes.position.count)===PIN.indexCounts[j]&&near(h.position.toArray(),PIN.rows[id].pose.translation)&&
    near(h.quaternion.toArray(),PIN.rows[id].pose.rotation)&&near(h.scale.toArray(),PIN.rows[id].pose.scale),'gauge authored component '+id);
  const inParent=parent.matrixWorld.clone().invert().multiply(root.matrixWorld);
  const rootLocalDelta0=new T.Vector3(0,0,0).applyMatrix4(inParent);
  const rootLocalDelta1=new T.Vector3(0,0,-wall).applyMatrix4(inParent);
  return {h,g,parent,p:h.position.clone(),q:h.quaternion.clone(),s:h.scale.clone(),m:g.material,geo:g.geometry,local:rootLocalDelta1.sub(rootLocalDelta0)};
 });
 let on=false,closed=false;
 function set(enabled){
  need(!closed&&typeof enabled==='boolean','invalid lease state');if(enabled===on)return;
  need(seat.every(t=>t.h.parent===t.parent&&t.h.quaternion.equals(t.q)&&t.h.scale.equals(t.s)&&t.g.material===t.m&&t.g.geometry===t.geo&&
    t.h.position.equals(on?t.p.clone().add(t.local):t.p)),'seat pose/appearance drift');
  for(const t of seat){t.h.position.copy(t.p);if(enabled)t.h.position.add(t.local);t.h.updateMatrix();t.h.matrixWorldNeedsUpdate=true;}on=enabled;
 }
 held.add(assembly);
 return {set,dispose(){if(closed)return;try{set(false);}finally{closed=true;held.delete(assembly);}},
   read(){return {active:on,owners:[...ids],supportedReceiver:'n689 face 8648/8647',seatDelta:[0,0,-wall],unchangedFrontCoordinates:true,
                  modeledClearanceMM:.015032231569,source:'static .004 pressure gauge unchanged optics and spindle',drawDelta:0,triangleDelta:0};}};
}


