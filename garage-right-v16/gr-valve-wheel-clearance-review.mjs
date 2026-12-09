
/** Detached WIP wheel preview. Existing +0.8-unit seat clearance; zero pose or outlet edits outside the original red front rims. */
const proof={"pins":{"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","keeper":"c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5"},"rows":[{"id":"n456","draw":"","mat":"M04 Authored red | exact GR wheel paint","matrix":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,0.30932676792144775,-0.017052218317985535,0.17433620989322662,1],"seat":[0.9940838813781738,0,0,0,0,0.9947852492332458,0,0,0,0,1.0000065565109253,0,-3.3527612686157227e-07,-7.147167850929392e-05,4.3432930141307224e-08,1],"drawM":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],"relative":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,0.30932676792144775,-0.017052218317985535,0.17433620989322662,1],"scale":[0.4144219160079956,0.41442182660102844,0.41442182660102844],"indices":43656,"vertices":8669,"stamp":{"position":"0461bb0d76018a071779fda28b3a52658eb51b2d2d3407bd4cb34031e43c8861","normal":"c3f274a159d093c3cbfe7992be1f1df9e66d634c9db81db53bab278064f7cf9d","uv":"34671a0bd139e35fcf03636b59468e9f9b88676fb631c5788451cafc3a71475e","index":"6d8dffdd34850f5c8b47884a3215efe5903ba8ad079de020921bc98d38813496"}},{"id":"n457","draw":"","mat":"M04 Authored red | exact GR wheel paint","matrix":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,-0.3791047930717468,-0.2655700445175171,0.17914658784866333,1],"seat":[0.9940838813781738,0,0,0,0,0.9947852492332458,0,0,0,0,1.0000065565109253,0,-3.3527612686157227e-07,-7.147167850929392e-05,4.3432930141307224e-08,1],"drawM":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],"relative":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,-0.3791047930717468,-0.2655700445175171,0.17914658784866333,1],"scale":[0.4144219160079956,0.41442182660102844,0.41442182660102844],"indices":43656,"vertices":8669,"stamp":{"position":"0461bb0d76018a071779fda28b3a52658eb51b2d2d3407bd4cb34031e43c8861","normal":"c3f274a159d093c3cbfe7992be1f1df9e66d634c9db81db53bab278064f7cf9d","uv":"34671a0bd139e35fcf03636b59468e9f9b88676fb631c5788451cafc3a71475e","index":"6d8dffdd34850f5c8b47884a3215efe5903ba8ad079de020921bc98d38813496"}}],"rim":[[653,5794],[13511,4],[13517,300],[13909,64],[13976,576]],"fixed":[[0,653],[6447,7064],[13515,2],[13817,92],[13973,3]],"trial":{"shift":0.0008,"largestAngleDegrees":12,"axis":"+Z in Three wall frame"},"priorClearance":"2d00484a9eddf889ee60cb72ba18ce5224df40565c3a2b0d74eb924e70885771"};
const token=Symbol.for('steampunk.v16.detachedGarageRightWheelReview');
const need=(c,m)=>{if(!c)throw Error('Garage Right wheel trial: '+m);};
const same=(a,b,t=0)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=t);
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength))),x=>x.toString(16).padStart(2,'0')).join('');
const onlyMesh=o=>o?.children.filter(z=>z.isMesh);
const expand=r=>r.flatMap(([a,n])=>Array.from({length:n},(_,i)=>a+i));
export async function stageGarageRightWheelReview({T,pair,manifest,sceneSHA,bankSHA,cameraOff=false,projectedPreview=false,still=()=>false}){
 need(T.REVISION==='158'&&cameraOff&&pair?.stats?.wallId==='garage-right'&&sceneSHA===proof.pins.scene&&bankSHA===proof.pins.keeper,'wrong wall or signed bank');
 const root=pair.nodes.get('n470');
 need(root&&!root[token],'missing wall or duplicate owner');
 root.updateWorldMatrix(true,true);
 const M=root.matrixWorld.clone().invert(),m=new Map(manifest.walls['garage-right'].objects.map(o=>[o.id,o]));
 const rows=[];
 for(const s of proof.rows){
  const id=s.id,n=pair.nodes.get(id),seat=pair.nodes.get(id+'/keeper-mesh'),children=onlyMesh(seat);
  const draw=children?.[0],stock=draw?.geometry;
  need(m.get(id+'/keeper-mesh')?.mesh==='kg09'&&m.get(id+'/keeper-mesh')?.parent===id&&seat?.parent===n&&n?.parent===root&&
       children?.length===1&&draw.name===s.draw&&draw.material?.name===s.mat,'wrong signed wheel identity '+id);
  need(draw.visible&&!draw.isInstancedMesh&&stock.getIndex()?.count===s.indices&&Object.keys(stock.attributes).sort().join(',')==='normal,position,uv'&&stock.attributes.position.count===s.vertices,'wheel draw changed '+id);
  need(same(n.matrix.elements,s.matrix,1e-10)&&same(seat.matrix.elements,s.seat,1e-10)&&same(draw.matrix.elements,s.drawM,1e-10)&&
       same(M.clone().multiply(n.matrixWorld).elements,s.relative,1e-9)&&same(n.scale.toArray(),s.scale,1e-10),'wheel transform changed '+id);
  const keys=['position','normal','uv','index'];
  const sig=await Promise.all(keys.map(k=>hash(k==='index'?Uint32Array.from(stock.index.array):stock.getAttribute(k).array)));
  need(keys.every((k,i)=>s.stamp[k]===sig[i]),'ordered wheel buffers changed '+id);
  rows.push({n,seat,draw,s,stock,material:draw.material,rest:seat.matrix.clone().multiply(draw.matrix)});
 }
 need(rows[0].stock===rows[1].stock&&rows[0].material===rows[1].material&&still()&&!root[token],'stock shared geometry/red lease changed during checks');
 // In the signed projection n457 intersects its fixed shaft. Validate both stock seats, but never split or move n457 while steam is on.
 if(projectedPreview)rows.splice(1,1);
 const stock=rows[0].stock,old=stock.index.array,rimList=expand(proof.rim),fixedList=expand(proof.fixed);
 need(old.length===43656&&rimList.length===6738&&fixedList.length===7814&&new Set([...rimList,...fixedList]).size===14552,'invalid wheel partition');
 function derived(faces){
  const g=new T.BufferGeometry(),ix=new old.constructor(faces.length*3);
  for(let i=0;i<faces.length;i++)for(let c=0;c<3;c++)ix[3*i+c]=old[3*faces[i]+c];
  for(const [k,a] of Object.entries(stock.attributes))g.setAttribute(k,a);
  g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 const rim=derived(rimList),fixed=derived(fixedList);
 let active=false, disposed=false;
 function drop(){
  if(disposed)return;disposed=true;active=false;
  for(const h of rows){h.part?.removeFromParent();if(h.draw.geometry===fixed)h.draw.geometry=stock;}
  // Don't dispose the source's shared attribute objects from the two temporary index layouts.
  for(const g of [fixed,rim]){for(const k of Object.keys(stock.attributes))g.deleteAttribute(k);g.dispose();}
  if(root[token]===handle)delete root[token];
 }
 const rz=new T.Matrix4();
 function sample(t){
  need(active&&!disposed&&still()&&Number.isFinite(t)&&t>=0,'review ownership/clock');
  const e=t/.32,smooth=e>=1?1:e*e*(3-2*e),max=proof.trial.largestAngleDegrees;
  const degree=max*Math.sin(Math.PI*2*t/4.8)*smooth;
  for(let i=0;i<rows.length;i++){
   const h=rows[i],part=h.part;need(h.draw.geometry===fixed&&h.draw.material===h.material&&part?.material===h.material&&part.parent===h.n,'wheel material or geometry lease changed');
   part.matrix.copy(rz.makeRotationZ(degree*Math.PI/180*(i===0?1:-1))).multiply(h.rest);
   part.matrix.elements[14]+=proof.trial.shift/h.n.scale.z;
   part.matrixWorldNeedsUpdate=true;
  }
  return projectedPreview?[degree]:[degree,-degree];
 }
 const handle=Object.freeze({
  start(){
   need(!active&&!disposed&&still()&&root[token]===handle&&rows.every(h=>h.draw.geometry===stock&&h.draw.material===h.material),'stock lease changed before start');
   try{
    for(const h of rows){
     const part=new T.Mesh(rim,h.material);
     part.name='Detached WIP red wheel only | '+h.s.id;part.matrixAutoUpdate=false;
     part.layers.mask=h.draw.layers.mask;part.renderOrder=h.draw.renderOrder;
     part.castShadow=h.draw.castShadow;part.receiveShadow=h.draw.receiveShadow;
     h.part=part;h.draw.geometry=fixed;h.n.add(part);
    }
    active=true;sample(0);
   }catch(e){drop();throw e;}
  },
  sample,dispose:drop,
  acceptsStockSplit(draw,original){const h=rows[0];return Boolean(projectedPreview&&active&&!disposed&&h.s.id==="n456"&&h.draw===draw&&h.stock===original&&draw.geometry===fixed&&h.part?.geometry===rim&&h.part?.parent===h.n&&h.part.material===h.material&&draw.material===h.material);},
  proof:Object.freeze({nodes:rows.map(h=>h.s.id),sharedRetainedFaces:7814,sharedRimFaces:6738,
    shift:proof.trial.shift,axis:proof.trial.axis,maxDegrees:proof.trial.largestAngleDegrees,
    signedHistoricalValveMotion:false,requiresSteamOff:!projectedPreview,projectionOnly:projectedPreview,cameraOff:true})
 });
 root[token]=handle;return handle;
}
