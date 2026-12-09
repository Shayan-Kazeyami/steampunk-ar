/* Camera-off LS031 exact-source topology review; no transform or material operations. */
const require=(x,m)=>{if(!x)throw Error('LS031 parts: '+m);};
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');
const spec={"pins":{"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","authority":"3d56a3b07a8448814b34c6fa54939099cb07b06ade584cabd910878fd81eea06","bank":"a010df6596a27952030593476c4e74960ab6854e7e5a695a2e021fb9836c8bb5","animation":"4c79782c3b0c5437d06d28cac6e59c95b499d1905c65f04c648195c9357a0165"},"parent":{"id":"n5181","name":"LS n6018 | Steam Pressure Gauge.031","parent":"n11194","pose":{"translation":[0.434856653213501,-0.12821073830127716,0.03091675415635109],"rotation":[0,0,0,1],"scale":[0.05918926000595093,0.05918923765420914,0.05918923765420914]}},"protected":["n5177","n5179","n5123","n5124","n5125","n5126"],"parts":[{"row":{"id":"n5178","name":"LS031 | authored Right .017 needle relay | stock and render seat","parent":"n5181","pose":{"translation":[0,0,0],"rotation":[0,0,0,1],"scale":[1,1,1]},"mesh":"m1530"},"stock":{"asset":"m1530","sourceIndex":1530,"parent":"n5181","pose":{"translation":[0,0,0],"rotation":[0,0,0,1],"scale":[1,1,1]},"triangles":28480,"vertices":18598,"dracoBytes":90532,"hashes":{"index":"398c77ac8dd81273054b14ca39407fb52b0a506f8cae8efb7bcc8cf50144b7c2","position":"45e343ee6cdf1e84f8f13afd5f322ad6585aad5e359135bb441c8385fa7e9c31","normal":"1fbc2b10c9b9762322d4f3b4fd3ad11cceb96d3fd150b5439fadd36bf61f4859","uv":"e226da0aaff0db2e384b9f03df3e7fc4228eba2f3ad9960634f813be6c933aa2"},"lockSummary":{"positionWelds":14230,"seamVerts":6738,"creaseOrBoundaryVerts":14043,"allLocked":14919,"degenerate":0}},"candidate":{"triangles":28048,"saved":432,"planarFans":216,"bytes":168288,"file":"ls031-native-needle-strict-plus.u16le","sha16":"2756f790af889a83e778f0d27f2f5b7897fdaa38b4ab414cf7a1a9fb1db7b9d3","sha32":"4fc8489792e0bde3c1b709141114717d808d1433c154daa8b90d09beade3f717","sameIndexedBoundaries":true,"maxPortableUV":1.4854598695736911e-05,"maxNativeUV":1.4839613908889614e-05,"maximumNativeCornerNormalComponentError":4.950691358979383e-05,"maxRelativeUVDerivative":0.1498330644226403,"proof":"No vertex moved; only exactly coplanar oriented disk patches with native exact position crosswalk."},"offset":0,"deltaBytes":8210,"deltaSHA":"bb06def9ad643b84634297fb5fc9f3f112d16209f730b6d77fd820c241129f62"},{"row":{"id":"n5180","name":"LS031 | Catalog-linked archival .001 hub","parent":"n5181","pose":{"translation":[0.004693509079515934,0.006568838842213154,0],"rotation":[0,0,-0.9490459561347961,0.3151378631591797],"scale":[1,1,1]},"mesh":"m1532"},"stock":{"asset":"m1532","sourceIndex":1532,"parent":"n5181","pose":{"translation":[0.004693509079515934,0.006568838842213154,0],"rotation":[0,0,-0.9490459561347961,0.3151378631591797],"scale":[1,1,1]},"triangles":7440,"vertices":5078,"dracoBytes":35498,"hashes":{"index":"bacc11e40a8ecd4c62baf674c2336b4672615f562ca6bd112c31c9bdd0fd99e4","position":"dd253b6bd85b0628c5bd0d836f47a6f6628443d965b4d9b4ff61a6016d3afc21","normal":"9950003993d8376f703b8662b5d91589c4c518a0941db56b3b096d2cc3f29c0a","uv":"1ae609495130d241a19720d68f064bace3fb314dfadd61e3e994e07b24bc477e"},"lockSummary":{"positionWelds":3722,"seamVerts":1455,"creaseOrBoundaryVerts":645,"allLocked":1769,"degenerate":0}},"candidate":{"triangles":7260,"saved":180,"planarFans":90,"bytes":43560,"file":"ls031-native-hub-strict-plus.u16le","sha16":"95d75ac3424252b4194bc40b4a869d563bc8583fe6630626fc2ca22f7864f8ab","sha32":"8effad90f286ca78c126395c6072693640d8eb1e0bc369291998f024e6bcc19a","sameIndexedBoundaries":true,"maxPortableUV":1.4447219260471655e-05,"maxNativeUV":1.4447219260471655e-05,"maximumNativeCornerNormalComponentError":1.9546620942188278e-05,"maxRelativeUVDerivative":0.09983649419892655,"proof":"No vertex moved; only exactly coplanar oriented disk patches with native exact position crosswalk."},"offset":8210,"deltaBytes":3422,"deltaSHA":"e1a256c9d36ee70ba9e8f633aeb1986f77ec7e368c7f08b71efb5565e3820fc8"}],"bytes":11632,"sha":"92515686c4ded3ee0ada6a27e9f4efbd204ff85c3b8a7359658f58bde376bc84"};
const proto=spec.pins;
const equalPose=(T,node,p)=>
 node.matrix.equals(new T.Matrix4().compose(new T.Vector3(...p.translation),new T.Quaternion().fromArray(p.rotation).normalize(),new T.Vector3(...p.scale)));
// Reconstruct both proven arrays from exact accepted stock face rows. Never sort the triangle stream.
function expandFans(T, body, d, stockIndex){
 const patch=new Uint16Array(body,d.offset,d.deltaBytes/2);
 const end=patch.length, total=patch[0], maxFace=stockIndex.count/3;
 require(total===d.candidate.planarFans,'wrong fan roster '+d.row.id);
 const dropped=new Uint8Array(maxFace), replacement=new Map();
 let p=1;
 for(let j=0;j<total;j++){
  require(p<end,'short fan roster');
  const n=patch[p++],k=(n-2)*3;
  require(n>=3&&n<=64&&p+n+k<=end,'malformed fan');
  const first=patch[p];
  let previous=-1;
  for(let i=0;i<n;i++){
   const face=patch[p++];
   require(face<maxFace&&!dropped[face]&&face>previous,'ambiguous or invalid fan removal');
   dropped[face]=1;previous=face;
  }
  replacement.set(first,patch.subarray(p,p+k));p+=k;
 }
 require(p===end,'trailing fan data');
 const out=new Uint16Array(d.candidate.triangles*3), before=stockIndex.array;
 let write=0;
 for(let r=0;r<maxFace;r++){
  if(dropped[r]){
   const x=replacement.get(r);
   if(x){out.set(x,write);write+=x.length;}
  }else{
   const q=r*3;
   require(before[q]<=65535&&before[q+1]<=65535&&before[q+2]<=65535&&write+3<=out.length,'invalid original row');
   out[write++]=before[q];out[write++]=before[q+1];out[write++]=before[q+2];
  }
 }
 require(write===out.length,'rebuilt face count changed');
 return out;
}
export async function prepareExactLS031({T,pair,manifest,map,receipt,cameraOff,body,current}){
 const id='left-side';
 require(cameraOff&&current()&&T.REVISION==='158'&&pair.stats.wallId===id&&map.variant==='compact','wrong revision/receiver');
 require(receipt.sceneSHA256===proto.scene&&map.sceneSHA256===proto.scene&&receipt.authoritySHA256===proto.authority
   &&map.ownerAuthoritySHA256===proto.authority&&map.byWall[id].fallback.sha256===proto.bank,'scene, owner, or fallback bank changed');
 require(new Uint8Array(new Uint16Array([1]).buffer)[0]===1&&body.byteLength===spec.bytes&&await digest(body)===spec.sha,'paired index bytes changed');
 const wall=manifest.walls[id];
 const parent=pair.nodes.get('n5181'),joint=wall.objects.find(x=>x.id==='n5181');
 require(same(joint,spec.parent)&&parent.parent===pair.nodes.get(joint.parent)&&equalPose(T,parent,joint.pose),'wrong gauge pivot');
 const anchors=spec.protected.map(n=>{
   const node=pair.nodes.get(n);
   require(node?.matrix,'missing paired gauge/lamp owner '+n);
   return {node,parent:node.parent,pose:node.matrix.clone(),parts:node.children.filter(x=>x.isMesh).map(x=>({x,g:x.geometry}))};
 });
 const seats=[];
 let active=false,dead=false;
 const ensureOriginal=(s)=>{
   require(s.node.parent===parent&&equalPose(T,s.node,s.row.pose)&&s.m.parent===s.node&&s.m.material===s.mat&&
      s.m.geometry===s.orig&&pair.resolvePrimitive(s.row.mesh,0).geometry===s.orig,'stock owner or assigned slot changed for '+s.row.id);
 };
 try{
   for(const d of spec.parts){
     const node=pair.nodes.get(d.row.id),row=wall.objects.find(x=>x.id===d.row.id),parts=node?.children.filter(x=>x.isMesh);
     require(same(row,d.row)&&parts?.length===1&&wall.objects.filter(x=>x.mesh===row.mesh).length===1,'different or shared owner '+d.row.id);
     const m=parts[0],orig=m.geometry,mat=m.material,a=orig.attributes,st=d.stock;
     const s={node,row,m,orig,mat,candidate:null};
     ensureOriginal(s);
     require(mat?.name==='GWC_Dial_04.001'&&mat.transparent&&mat.side===T.DoubleSide&&!mat.forceSinglePass,'stock shading changed for '+row.id);
     require(orig.index?.count===st.triangles*3&&a.position?.count===st.vertices&&a.normal?.count===st.vertices&&a.uv?.count===st.vertices&&
        orig.groups.length===0&&orig.drawRange.start===0&&orig.drawRange.count===Infinity&&Object.keys(orig.morphAttributes).length===0&&
        Object.values(a).every(x=>x.isBufferAttribute&&!x.isInterleavedBufferAttribute),'unexpected stock primitive layout');
     const hashes=await Promise.all([new Uint32Array(orig.index.array),a.position.array,a.normal.array,a.uv.array].map(digest));
     require(hashes.every((v,i)=>v===st.hashes[['index','position','normal','uv'][i]]),'stock index/P/N/UV changed for '+row.id);
     require(await digest(new Uint8Array(body,d.offset,d.deltaBytes))===d.deltaSHA,'certified fan packet changed for '+row.id);
     const idx=expandFans(T,body,d,orig.index);
     require(idx.length<orig.index.count&&idx.every(x=>x<a.position.count)&&await digest(idx)===d.candidate.sha16,'candidate slot changed for '+row.id);
     const g=new T.BufferGeometry();
     s.candidate=g;seats.push(s);
     g.name='Exact LS031 '+row.id+' camera-off index review';
     for(const [key,x] of Object.entries(a))g.setAttribute(key,new T.BufferAttribute(x.array,x.itemSize,x.normalized));
     g.setIndex(new T.BufferAttribute(idx,1));
     g.boundingBox=orig.boundingBox?.clone()??null;
     g.boundingSphere=orig.boundingSphere?.clone()??null;
   }
   const signedAnchorContract=()=>anchors.every(q=>q.node.parent===q.parent&&q.node.matrix.equals(q.pose)&&q.parts.every(({x,g})=>x.geometry===g));
   require(current()&&signedAnchorContract(),'Left Side left or a protected part changed');
   seats.forEach(ensureOriginal);
   return {
     stats:Object.freeze({owners:seats.map(s=>s.row.id),storedTrianglesBefore:35920,storedTrianglesAfter:35308,placedTrianglesSaved:612,
      submittedTrianglesSavedWhenBothDrawn:1224}),
     start(){
      require(!dead&&!active&&current()&&signedAnchorContract(),'not the original current assembly');
      seats.forEach(ensureOriginal);
      active=true;
      for(const s of seats)s.m.geometry=s.candidate;
     },
     dispose(){
      if(dead)return;
      dead=true;
      for(const s of seats){
       if(active&&s.m.geometry===s.candidate)s.m.geometry=s.orig;
       s.candidate.dispose();
      }
      active=false;
     }
   };
 }catch(e){for(const s of seats)s.candidate.dispose();throw e;}
}
