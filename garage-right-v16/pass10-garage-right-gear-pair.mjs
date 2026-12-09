/** Public Pass10 Garage Right stock rhythm on two exact V16 gear pivots.
 * Opt-in and exclusive: never play a0/a1 concurrently. No effects, gauges,
 * clocks, other gears, renderer ownership, or scene writes at mount.
 */
export const replaces = Object.freeze(['a0','a1']);
const v16Pin='0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1';
// User-directed 3x presentation tempo. Scene time, spark clocks, gauges and
// the signed 1x timing packet remain unchanged; only n5/n24 consume this rate.
const gearRate=3;
const mountKey=new WeakSet();
const close=(a,b,e=1e-8)=>a?.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<=e);
const require=(condition,what)=>{if(!condition)throw Error('Pass10 Gear Pair: '+what);};
export function mountPass10GarageRightCogs({T, assembly, manifest, verifiedManifestSHA256, packet, wallId, exclusiveClipIds}){
  require(T?.REVISION==='158'&&wallId==='garage-right'&&verifiedManifestSHA256===v16Pin&&packet?.v16ManifestSHA256===v16Pin,'wrong scene and renderer');
  require(Array.isArray(packet.targets)&&packet.targets.map(x=>x.id).join(';')==='n5;n24'&&packet.targets.map(x=>x.frequency_rad_s).join(';')==='0.6;0.79','incorrect historic pair');
  require(Array.isArray(exclusiveClipIds)&&replaces.every(id=>exclusiveClipIds.includes(id)),'a0/a1 must be excluded from host clip playback');
  require(assembly?.nodes instanceof Map&&!mountKey.has(assembly),'duplicate/missing assembly owner');
  const mw=manifest.walls[wallId], rows=new Map(mw.objects.map(x=>[x.id,x])), n=assembly.nodes;
  const root=n.get('n470');
  require(mw.root==='n470'&&root&&close(root.quaternion.toArray(),[0,0,0,1])&&close(root.scale.toArray(),[1,1,1]),'wrong root frame');
  const entries=packet.targets.map((s,i)=>{
    const cli=manifest.clips.find(x=>x.id===replaces[i]), row=rows.get(s.id), pose=row.pose, child=rows.get(s.childId), a=manifest.assets[s.mesh];
    const pivot=n.get(s.id), drawParent=n.get(s.childId);
    require(cli?.channels.length===3&&cli.channels.every(c=>c.wall===wallId&&c.target===s.id&&c.values.length===250),'finite fallback ownership drift');
    require(s.oldClip===replaces[i]&&row.parent==='n470'&&row.name===s.name&&!row.mesh&&s.childId===s.id+'/keeper-mesh'&&s.mesh==='kg03','wrong gear identity');
    require(close(pose.translation,s.restPose.translation)&&close(pose.rotation,s.restPose.rotation)&&close(pose.scale,s.restPose.scale)&&close(child?.pose?.matrix,s.childPose.matrix),'rest pivot or seat drift');
    require(a&&child.mesh==='kg03'&&a.bank===s.meshSource.bank&&a.sourceMeshIndex===s.meshSource.sourceMeshIndex&&JSON.stringify(a.primitives)===JSON.stringify(s.meshSource.primitives),'wrong geometry bank source');
    require(pivot?.parent===root&&drawParent?.parent===pivot&&pivot.matrixAutoUpdate&&!drawParent.matrixAutoUpdate&&pivot.visible&&drawParent.visible&&close(drawParent.matrix.toArray(),s.childPose.matrix),'unbound draw subtree');
    const draw=drawParent.children;
    require(draw.length===1&&draw[0].isMesh&&!draw[0].isInstancedMesh&&draw[0].visible&&((draw[0].geometry.index?.count??draw[0].geometry.attributes.position.count)/3===4641),'gear missing or wrong decoded geometry');
    const rest=new T.Quaternion().fromArray(pose.rotation).normalize();
    const r=pivot.quaternion;
    require(close(pivot.position.toArray(),pose.translation)&&close(pivot.scale.toArray(),pose.scale)&&Math.min(r.toArray().reduce((m,x,j)=>Math.max(m,Math.abs(x-rest.toArray()[j])),0),r.toArray().reduce((m,x,j)=>Math.max(m,Math.abs(x+rest.toArray()[j])),0))<=1e-8,'mount must start at actual rest');
    const axis=new T.Vector3().fromArray(s.axisInStableParent), amp=Math.PI/36;
    require(axis.distanceTo(new T.Vector3(0,0,1))<9e-7&&Math.abs(axis.length()-1)<1e-10&&Math.abs(s.amplitudeRadians-amp)<1e-15,'bad signed axis or amplitude');
    return {s,pivot,rest,axis,amp,draw:draw[0]};
  });
  let disposed=false;mountKey.add(assembly);
  const q=new T.Quaternion();
  const reset=()=>{if(disposed)return;for(const e of entries){e.pivot.quaternion.copy(e.rest);e.pivot.updateMatrix();}assembly.anchor.updateMatrixWorld(true);};
  return Object.freeze({
    sample(t){
      require(!disposed&&Number.isFinite(t)&&t>=0,'invalid time or released owner');
      const theta=entries.map(e=>e.amp*Math.sin(e.s.frequency_rad_s*(t*gearRate)));
      entries.forEach((e,i)=>{e.pivot.quaternion.copy(e.rest).premultiply(q.setFromAxisAngle(e.axis,theta[i]));e.pivot.updateMatrix();});
      assembly.anchor.updateMatrixWorld(true);return theta;
    },
    reset,dispose(){if(disposed)return;reset();disposed=true;mountKey.delete(assembly);},
    nodes:entries.map(e=>e.s.id)
  });
}
