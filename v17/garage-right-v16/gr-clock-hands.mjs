
/** Camera-free opt-in, newly authored ordinary clock sweep; not historic Pass 10. */
const SCENE='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
const BANK='81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a';
const TAU=2*Math.PI;
const pins={"n303":[{"primitive":0,"triangles":974,"verts":670,"positionSHA256":"a5088d76a4952731dcd2e5fbf3054cbbd505062c847705e438dbd8124e1d0e70","indexSHA256":"cba360da783f3ea5cd0bc49d582d535349e2540040bed4d419ef6e7c2e389523","stockMaterial":"Bronze procedural.018"},{"primitive":1,"triangles":306,"verts":293,"positionSHA256":"06aab0f60ae3e82a4d21f1fc8dad1fffe3ab2f83ea92cee1a72df5c275d7f24c","indexSHA256":"82fd5b070aad3d14a8067af42f7cecbb3fd7c48bb8ff113e0dd904f7c1ce5cb4","stockMaterial":""}],"n304":[{"primitive":0,"triangles":9044,"verts":8029,"positionSHA256":"5bfe9d32d2e5b97c323bb9bc19fb511044d14b1641bcbfd2556e527c010d04ff","indexSHA256":"84f95ec03e6f3a07e9a76d15adf1b61c3dc0d90fda95386b4ceb3a4274c9766f","stockMaterial":"Bronze procedural.018"}],"n305":[{"primitive":0,"triangles":10892,"verts":9630,"positionSHA256":"0784de65ec70665f85e6b1cde838a38bf0d3be166bd80256a631f40cd66668ee","indexSHA256":"6859d17a0e89e0032195733fabc17d586e861a754cedc42041ece0525090bf66","stockMaterial":"Bronze procedural.018"}],"n306":[{"primitive":0,"triangles":894,"verts":601,"positionSHA256":"e6055f638c353bfb2235f4873e7e450e632e9d94b4eb239e39f11681caa210fb","indexSHA256":"9214321184dbc88e544cff36d6442d3078c30ae0b8a5bfd67264ae9cc6e86fa5","stockMaterial":"METAL MATERIAL"}],"n333":[{"primitive":0,"triangles":1598,"verts":1192,"positionSHA256":"56572b91afe731daeef1348e8bf25e29114e0cf6aaeca1dbc63bede1e1668838","indexSHA256":"ee15c1a710912ba0254e9164607d1bdd17dd83fbf695501733a382e1053ab10b","stockMaterial":"CLOCK FACE MATERIAL"}]};
const names={n303:['GEAR WALL CLOCK.037','m42','seconds',60],n304:['GEAR WALL CLOCK.038','m43','minutes',3600],
    n305:['GEAR WALL CLOCK.039','m44','hours',43200],n306:['GEAR WALL CLOCK.040','m45','shaft',null],
    n333:['GEAR WALL CLOCK.067','m72','dial',null]};
const held=new WeakSet();
const demand=(v,why)=>{if(!v)throw Error('Garage Right clock hands: '+why);};
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),n=>n.toString(16).padStart(2,'0')).join('');
export async function prepareGarageRightNewClockHands({T,assembly,manifest,animation,sceneSha,fallbackSha,cameraOff,signal}){
  demand(cameraOff===true&&sceneSha===SCENE&&fallbackSha===BANK&&T?.REVISION==='158'
    &&assembly?.stats?.wallId==='garage-right','exact camera-free geometry, not a different scanner/build');
  const rows=new Map(manifest.walls['garage-right'].objects.map(r=>[r.id,r]));
  const pivot=assembly.nodes.get('n335'),wall=assembly.nodes.get('n470');
  const get=id=>assembly.nodes.get(id);
  demand(rows.get('n335')?.parent==='n470'&&rows.get('n335')?.name==='Clock.001'&&pivot.parent===wall&&!held.has(pivot),'original physical clock parent or lease changed');
  demand(Math.abs(pivot.scale.x-pivot.scale.z)<2e-7&&pivot.scale.y>1&&pivot.matrixAutoUpdate,
    'dial plane not isotropic in the sweep direction');
  const axis=new T.Vector3(0,1,0), viewerNormal=axis.clone().applyQuaternion(pivot.quaternion);
  demand(viewerNormal.distanceTo(new T.Vector3(0,0,1))<2.0e-6,'original outward axis changed');
  const staticFence=new Set(['n335','n470',...Object.keys(names)]);
  const channels=animation?.clips?.flatMap(clip=>clip.channels.filter(c=>c.wall==='garage-right'));
  demand(channels?.length&&!channels.some(c=>staticFence.has(c.target)),'an authored clock channel already owns a protected node');
  const selected=await Promise.all(Object.entries(names).map(async ([id,[name,asset,role,period]])=>{
    const spec=rows.get(id),node=get(id),a=manifest.assets[asset];
    demand(spec?.name===name&&spec?.mesh===asset&&spec?.parent==='n335'&&a?.bank==='fallback'&&node.parent===pivot
      &&a.primitives.length===pins[id].length&&node.children.length===pins[id].length&&node.matrixAutoUpdate
      &&Math.abs(node.position.x)<1e-8&&Math.abs(node.position.z)<1e-8,'role or coaxial pivot '+id);
    const materials=[];
    for(const guard of pins[id]){
      const o=node.children[guard.primitive];
      demand(o?.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position.count===guard.verts&&o.geometry.index.count===3*guard.triangles,
        'wrong rendered primitive '+id+'/'+guard.primitive);
      const [ph,ih]=await Promise.all([hash(o.geometry.attributes.position.array),hash(Uint32Array.from(o.geometry.index.array))]);
      demand(ph===guard.positionSHA256&&ih===guard.indexSHA256,'decoded pivot geometry changed '+id+'/'+guard.primitive);
      materials.push(o.material);
    }
    return {id,role,period,node,rest:node.quaternion.clone(),materials};
  }));
  demand(!signal?.aborted&&!held.has(pivot),'lease unavailable');
  held.add(pivot);
  const moving=selected.filter(x=>x.period!==null);
  const q=new T.Quaternion();
  let enabled=false,closed=false;
  function reset(){
    if(closed)return;
    for(const h of moving){h.node.quaternion.copy(h.rest);h.node.updateMatrix();}
    pivot.updateWorldMatrix(true,true);
  }
  function verify(){
    demand(!closed&&moving.every(h=>h.node.parent===pivot&&h.node.children.every((x,i)=>x.material===h.materials[i])),
     'hand render owner or leased materials changed');
  }
  return Object.freeze({
    proof:Object.freeze({style:'newly authored ordinary wall clock; no historic clock animation claimed',manualOnly:true,clockSpeed:'real time',
      viewerDirection:'clockwise',axis:[0,1,0],roles:moving.map(h=>({id:h.id,role:h.role,periodSeconds:h.period,activeMaterials:h.materials.map(m=>m.name)})),
      fixedShaft:'n306',fixedDial:'n333',sourcePins:{manifest:SCENE,vault:BANK}}),
    activate({reducedMotion=false,hidden=false}={}){
      if(signal?.aborted||reducedMotion||hidden||closed)return false;
      verify();reset();enabled=true;return true;
    },
    sample(elapsedSeconds,{reducedMotion=false,hidden=false}={}){
      if(reducedMotion||hidden||signal?.aborted){reset();enabled=false;return false;}
      if(!enabled||closed)return false;
      verify();
      demand(Number.isFinite(elapsedSeconds)&&elapsedSeconds>=0,'invalid elapsed seconds');
      for(const h of moving){
        const elapsed=elapsedSeconds%h.period;
        if(elapsed===0){h.node.quaternion.copy(h.rest);}
        else {q.setFromAxisAngle(axis,-TAU*elapsed/h.period);h.node.quaternion.copy(h.rest).multiply(q);}
        h.node.updateMatrix();
      }
      pivot.updateWorldMatrix(true,true);return true;
    },
    reset(){reset();enabled=false;},dispose(){if(closed)return;reset();enabled=false;closed=true;held.delete(pivot);},
  });
}

