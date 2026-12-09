// Three.js namespace is passed in to keep the module version-independent.
export function buildWall(T, manifest, wallId, resolvePrimitive, adaptSpecial) {
  if (manifest.schemaVersion !== 1) throw Error('Unsupported scene schema');
  const wall = manifest.walls[wallId];
  if (!wall || wall.id !== wallId) throw Error('Unknown wall');
  const nodes = new Map(), seats = new Map(), rows = new Map(), bones = new Set();
  const pose = (row, object) => {
    const p=row.pose, finite=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
    if (!p) throw Error('Missing pose '+row.id);
    if (p.matrix) {
      if (!finite(p.matrix,16)||Object.keys(p).length!==1||p.matrix[3]!==0||p.matrix[7]!==0||p.matrix[11]!==0||p.matrix[15]!==1) throw Error('Invalid matrix '+row.id);
      object.matrix.fromArray(p.matrix);object.matrixAutoUpdate=false;
    } else {
      if (!finite(p.translation,3)||!finite(p.rotation,4)||!finite(p.scale,3)||Math.abs(Math.hypot(...p.rotation)-1)>0.001||p.scale.includes(0)) throw Error('Invalid TRS '+row.id);
      object.position.fromArray(p.translation);object.quaternion.fromArray(p.rotation).normalize();object.scale.fromArray(p.scale);object.updateMatrix();
    }
    return object;
  };
  for (const key of new Set(wall.objects.map(r=>r.skin).filter(Boolean))) {
    if (!manifest.skins[key]) throw Error('Missing skin '+key);
    manifest.skins[key].joints.forEach(j=>bones.add(j));
  }
  for(const row of wall.objects) {
    if(rows.has(row.id)) throw Error('Duplicate ID '+row.id);
    rows.set(row.id,row);nodes.set(row.id,pose(row,bones.has(row.id)?new T.Bone():new T.Group()));
    nodes.get(row.id).name=row.name;nodes.get(row.id).userData.sceneId=row.id;
  }
  const anchor=new T.Group();anchor.name=wallId+' | tracking anchor';
  for (const [id,row] of rows) {
    const seen=new Set([id]); let walk=row;
    while(walk.parent!==null) {
      if(seen.has(walk.parent)||!rows.has(walk.parent)) throw Error('Invalid parent chain '+id);
      seen.add(walk.parent);walk=rows.get(walk.parent);
    }
    if(walk.id!==wall.root) throw Error('Disconnected object '+id);
    (row.parent===null?anchor:nodes.get(row.parent)).add(nodes.get(id));
  }
  for (const [id,row] of rows) {
    const host=nodes.get(id);
    if(row.skin||row.camera!==undefined||row.light!==undefined||row.weights) {
      if(!adaptSpecial) throw Error('Special adapter required '+id);
      adaptSpecial({T,row,host,nodes,manifest,resolvePrimitive});
      continue;
    }
    if(!row.mesh) continue;
    const source=manifest.assets[row.mesh];
    if(!source) throw Error('Unknown mesh '+row.mesh);
    const batches=[];
    for(const p of source.primitives) {
      if(p.mode!==4) throw Error('Dedicated non-triangle adapter required '+row.mesh);
      const part=resolvePrimitive(row.mesh,p.index,p.material);
      if(!part?.geometry?.isBufferGeometry||!part?.material?.isMaterial) throw Error('Missing primitive '+row.mesh);
      if(!row.instances) {host.add(new T.Mesh(part.geometry,part.material));continue;}
      if(!batches.length) for(const r of row.instances) {
        if(seats.has(r.id)||rows.has(r.id)) throw Error('Duplicate seat '+r.id);
        if(r.attributes) throw Error('Dedicated per-instance attribute adapter required '+r.id);
        seats.set(r.id,{matrix:pose(r,new T.Object3D()).matrix.clone(),items:[]});
      }
      const positive=row.instances.filter(r=>seats.get(r.id).matrix.determinant()>0);
      const useBatch=positive.length>1&&!part.material.transparent&&!part.material.transmission;
      const batch=useBatch?new T.InstancedMesh(part.geometry,part.material,positive.length):null;
      const indexes=new Map(positive.map((r,i)=>[r.id,i]));
      for(const r of row.instances) {
        const seat=seats.get(r.id), index=indexes.get(r.id);
        if(batch&&index!==undefined) {batch.setMatrixAt(index,seat.matrix);seat.items.push({mesh:batch,index});}
        else {const mesh=new T.Mesh(part.geometry,part.material);mesh.matrixAutoUpdate=false;mesh.matrix.copy(seat.matrix);host.add(mesh);seat.items.push({mesh,index:null});}
      }
      if(batch){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();host.add(batch);}
      batches.push(batch);
    }
  }
  if(seats.size!==wall.gpuPlacementCount) throw Error('Placement count mismatch');
  anchor.updateMatrixWorld(true);
  return {anchor,nodes,seats};
}
export function clipForWall(T, manifest, wallId, assembly, clipId) {
  const clip=manifest.clips.find(x=>x.id===clipId);
  if(!clip) throw Error('Unknown clip '+clipId);
  const tracks=[];
  for(const c of clip.channels.filter(c=>c.wall===wallId)) {
    const ob=assembly.nodes.get(c.target);
    const prop={translation:'position',rotation:'quaternion',scale:'scale'}[c.path];
    if (!ob||!ob.matrixAutoUpdate||!prop||!['LINEAR','STEP'].includes(c.interpolation)) throw Error('Unsupported track '+c.target);
    const K=c.path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
    const interpolation=c.interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear;
    tracks.push(new K(ob.uuid+'.'+prop,c.seconds,c.values.flat(),interpolation));
  }
  return new T.AnimationClip(clip.name,-1,tracks);
}
