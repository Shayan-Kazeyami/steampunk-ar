/** Camera-free compact Garage Left: exact qualified n657/n658 static dial charts only. */
const EVIDENCE={"sceneSHA":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","fallback":"ea5f40dcec2811e6a8d085f262139158cc0aff4caaf76a11b5bee341537d0052","keeper":"9846fcdfce0026ce7e39e1241a713745b109a695c58127e5ff32c6cbde0ee13b","dials":[{"id":"n657","row":{"id":"n657","name":"GL | Packed pressure-gauge front disks | .004","parent":"n689","pose":{"translation":[0.6505244374275208,0.0003162668435834348,0.9571372866630554],"rotation":[0,0,0,1],"scale":[1,1,1]},"mesh":"m294"},"mesh":"m294","oldTriangles":499,"newTriangles":33,"nativeFaces":[62214,62226,62227,62228,62225,62224,62239,62213,62221,62222,62223,62220,62219,62218,62240,62241,62242,62217,62237,62238,62216,62234,62235,62236,62244,12449,62233,62232,62231,62243,62230,62229,62215],"newHashes":{"position":"1346910a2650aa7cf5ad29593bbb7c69f02842e86450a892ff70e2d62f7e4e88","normal":"818d5e9c1dcae205050ea0f40a979616f3048d5d9367223543d8d1071bced953","uv":"14d8657814cea5a75e3f3877a33e0105cf27b88cd1534340e1e82ece723bcf88","uv1":"52f033ec34066343ced3a1bed745100fe4efe6577154125a6d9483c6b482219a"}},{"id":"n658","row":{"id":"n658","name":"GL | Packed pressure-gauge front disks | .013","parent":"n689","pose":{"translation":[-0.7917068004608154,-0.0697607696056366,1.3553303480148315],"rotation":[0,0,0,1],"scale":[1,1,1]},"mesh":"m295"},"mesh":"m295","oldTriangles":472,"newTriangles":32,"nativeFaces":[61469,61470,61471,61457,61466,61467,61468,61465,61464,61463,61462,61461,61456,61460,61479,61480,61481,61484,61485,61486,61478,61477,61459,61476,61483,61475,61482,11706,61474,61458,61473,61472],"newHashes":{"position":"83036ed46a579ac4a317f31c60cd35bfabf402da69c79c0d03d7eea1cdb8889d","normal":"0748c1c7e701c91a65be56098b81e2303dee1c4a0bf1d9d68d3b410a96f82e8b","uv":"dbd481f62a2418edbe58ce1e51a0b210ca8f809943c24304ce65984f37490071","uv1":"ef115a0e0c15cdc41958ca46b5b14b456115f4baec5e3ca68599d2a8f435e3b8"}}],"excluded":{"n689":{"id":"n689","name":"Garage optimized atlas target.001","parent":"n3960","pose":{"translation":[-0.00071966607356444,0.3361273407936096,0.17889641225337982],"rotation":[0.7071053385734558,0.001442966633476317,0.0014429664006456733,0.707105278968811],"scale":[0.4853782653808594,0.49679404497146606,0.4853782057762146]},"mesh":"m326"},"n699":{"id":"n699","name":"GL native Gauge pointer capture_Steam Pressure Gauge.004","parent":"n3960","pose":{"translation":[0.31692421436309814,-0.1271536946296692,0.17905347049236298],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg13"},"n700":{"id":"n700","name":"GL native Gauge pointer capture_Steam Pressure Gauge.013","parent":"n3960","pose":{"translation":[-0.38230884075164795,-0.323283314704895,0.14423958957195282],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg13"},"n701":{"id":"n701","name":"GL native Gauge spindle capture_Steam Pressure Gauge.004","parent":"n3960","pose":{"translation":[0.31692421436309814,-0.1271536946296692,0.17905347049236298],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg14"},"n702":{"id":"n702","name":"GL native Gauge spindle capture_Steam Pressure Gauge.013","parent":"n3960","pose":{"translation":[-0.38230884075164795,-0.323283314704895,0.14423958957195282],"rotation":[0,0,0,1],"scale":[0.08485554903745651,0.0848555639386177,0.0848555639386177]},"mesh":"kg14"}}};
const ids=Object.freeze(['n657','n658']);
const attributes=Object.freeze(['position','normal','uv','uv1']);
const owners=new WeakSet();
const need=(o,m)=>{if(!o)throw Error('Garage Left dial pair: '+m);};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
export async function stageGarageLeftDialPair({T,assembly,manifest,sceneSHA,compactBanks,cameraOff,packet}){
 need(T?.REVISION==='158'&&assembly?.stats.wallId==='garage-left'&&cameraOff===true&&sceneSHA===EVIDENCE.sceneSHA,'wrong reviewed camera-free GL scene');
 need(compactBanks?.fallback?.sha256===EVIDENCE.fallback&&compactBanks?.keeper?.sha256===EVIDENCE.keeper&&
  packet?.pins?.scene===EVIDENCE.sceneSHA&&packet?.pins?.bank===EVIDENCE.fallback,'bank or source proof differs');
 need(eq(Object.keys(packet.rows),ids)&&!owners.has(assembly)&&eq(assembly.motion.clipIds,['a2','a3','a4']),'receiver set or signed motion changed');
 const nodes=assembly.nodes,wall=manifest.walls['garage-left'],rows=new Map(wall.objects.map(o=>[o.id,o]));
 const panel=nodes.get('n3960');
 need(wall.root==='n3960'&&panel?.parent===assembly.anchor,'source wall root changed');
 for(const id of ['n689','n699','n700','n701','n702']){
   const n=nodes.get(id);
   need(eq(rows.get(id),EVIDENCE.excluded[id])&&n?.parent===panel,'protected frame, pointer or spindle changed '+id);
 }
 const frame=nodes.get('n689');
 const checked=await Promise.all(ids.map(async(id,index)=>{
   const d=packet.rows[id], r=rows.get(id), owner=nodes.get(id), part=owner?.children?.[0], old=part?.geometry;
   const pin=EVIDENCE.dials[index], mesh=manifest.assets[pin.mesh], primitive=mesh?.primitives?.[0];
   need(d.id===id&&d.mesh===pin.mesh&&d.material===27&&eq(r,pin.row)&&r.parent==='n689'&&r.parent===d.parent&&eq(r.pose,d.pose)&&
     mesh?.bank==='fallback'&&mesh.primitives.length===1&&primitive.index===0&&primitive.material===27&&
     owner?.parent===frame&&owner.children.length===1&&part?.isMesh&&!part.isInstancedMesh&&!part.isSkinnedMesh&&part.visible&&owner.visible,
     'exact stationary receiver unavailable '+id);
   const canonical=assembly.resolvePrimitive(pin.mesh,0,27), material=part.material;
   need(canonical.geometry===old&&canonical.material===material&&Object.keys(old.attributes).sort().join(',')==='normal,position,uv,uv1'&&
     old.groups.length===0&&Object.keys(old.morphAttributes).length===0&&old.index.count===3*pin.oldTriangles,'old geometry or exact material lease differs '+id);
   const state=d.originalCurrent;
   need(state.triangles===pin.oldTriangles&&d.witness.nativeTriangles===pin.newTriangles&&
     eq(d.witness.nativeSourceOrdinalIds,pin.nativeFaces)&&d.witness.positionCornerWitnessMax<2.2e-6&&d.witness.uv0CornerWitnessMax<7e-7,
     'source face witness changed '+id);
   const signatures=await Promise.all([digest(Uint32Array.from(old.index.array)),...attributes.map(k=>digest(old.attributes[k].array))]);
   need(signatures[0]===state.hashes.index&&attributes.every((k,i)=>signatures[i+1]===state.hashes[k==='uv1'?'uv2':k]),'old triangle/normal/UV fingerprint differs '+id);
   const prepared={};
   for(const k of attributes){
     const n=k.startsWith('uv')?2:3,values=d.attributes[k==='uv1'?'uv2':k];
     need(Array.isArray(values)&&values.length===3*pin.newTriangles*n&&values.every(Number.isFinite),'native layout differs '+id+' '+k);
     const native=Float32Array.from(values);
     need(await digest(native)===pin.newHashes[k],'native face winding/data differs '+id+' '+k);
     if(k==='uv1')need(native.every(value=>value===0),'collapsed UV1 changed '+id);
     prepared[k]=[native,n];
   }
   return {id,owner,part,old,material,prepared};
 }));
 need(!owners.has(assembly)&&checked.every(r=>r.owner.parent===frame&&r.part.material===r.material&&r.part.geometry===r.old),'receiver changed during asynchronous guard');
 const made=[];
 try{
   for(const r of checked){
     const g=new T.BufferGeometry();made.push(g);
     g.name='Native static Dial p0 '+r.id;
     for(const [k,[n,size]] of Object.entries(r.prepared))g.setAttribute(k,new T.BufferAttribute(n,size));
     g.computeBoundingBox();g.computeBoundingSphere();r.g=g;
   }
 }catch(e){made.forEach(r=>r.dispose());throw e;}
 owners.add(assembly);
 let on=false,closed=false;
 function set(enabled){
  need(!closed&&typeof enabled==='boolean'&&owners.has(assembly)&&checked.every(r=>r.owner.parent===frame&&r.part.material===r.material&&r.part.geometry===(on?r.g:r.old)),
    'lease changed; no partial write');
  if(on===enabled)return;
  for(const r of checked)r.part.geometry=enabled?r.g:r.old;
  on=enabled;
 }
 return Object.freeze({set,proof:{targets:[...ids],placedBefore:971,placedAfter:65,removed:906,noDrawCallChange:true,stockMaterialPointers:true,
  activeUV0:'original map; native face lineage',uv1:'unchanged collapsed channel',originalClips:['a2','a3','a4']},
  dispose(){if(closed)return;set(false);closed=true;owners.delete(assembly);made.forEach(r=>r.dispose());}
 });
}
