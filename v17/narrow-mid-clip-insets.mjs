/** Restore only the authored inset-floor slot on the two original Narrow mid-height clips. */
const PIN={"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","banks":{"keeper":"8c4b992356deed12490b4f3277ef37bbbc058b33b26d7d14d1d258c725e7c260","v07_sources":"71e3218567633cdb0686847a7bc6b381aaf87417b2f4fbb773cdea379639871f","fallback":"0a82e64159de77b227a02c836de0f053367ee05e8a1c6a385574676c35fa1530"},"arrays":{"position":"79339e392bc737ffd8732eecd842decd7c59fb38f58c4bc35de7b52e52dd8b2f","normal":"243cd383783051a49dd2d42bbdfffffdc35f168282633f8de41f4aaf7aeb981c","uv":"dc27f8e3529fe33f8844cf5f147a65cf96ac375fb082ab339b685aea926caccb","index":"f4cf773ad2741fb8d30fb95154558a7fc91d79728bdcc27aa1a81ec771d0bfeb"},"actors":{"n4170":[-1.3274591148394979e-06,2.6246707439418144,-7.613555508635142e-07,0,2.573368787765065,1.3015127443888601e-06,7.464736765906741e-07,0,7.613555508635142e-07,-7.613551657987601e-07,-2.624670743942039,0,-0.3051576614379883,0.015298294834792614,0.44441986083984375,1],"n4171":[8.849729510895175e-07,-2.6246707439419774,8.395770081657645e-07,0,-2.624671697616294,-8.849730045591798e-07,8.395775963104901e-07,0,-8.395770081657645e-07,-8.395772912500169e-07,-2.6246707439419925,0,0.3019218444824219,0.015298294834792614,0.44441986083984375,1]},"insets":[524,525,526,527],"sourceV80":"95cd97a1c53143c7d1141931e5dbb65e6a9fc6057ab61e80769810cf13577a0d","scale":3.3999998569488525};
const need=(ok,m)=>{if(!ok)throw Error('Narrow clip insets: '+m);};
const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=1e-9);
const sha=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))].map(n=>n.toString(16).padStart(2,'0')).join('');
const live=new WeakSet();
export async function prepareNarrowClipInsets({T,assembly,manifest,sceneSHA,bankPins,cameraOff,darkController,liner}){
 need(T?.REVISION==='158'&&assembly?.stats?.wallId==='narrow'&&cameraOff===true&&sceneSHA===PIN.scene&&
   Object.keys(PIN.banks).every(k=>bankPins?.[k]?.sha256===PIN.banks[k]),'expected exact portable Narrow banks and camera-free mode');
 const root=assembly.nodes.get('n4190'), rail=assembly.nodes.get('n4163');
 const front=rail?.children.filter(x=>x.isMesh)[1], roof=liner?.object, dark=front?.material;
 const darkOK=()=>darkController?.report()?.on===true&&roof?.parent===root&&roof.userData.redInnerLiner===true&&
  front?.parent===rail&&front.material===dark&&roof.material===dark&&dark?.name==='V80 Narrow | sourced Dark Metal Marked'&&dark.isMeshPhysicalMaterial===true&&
  front.geometry?.getAttribute('uv3')&&roof.geometry?.getAttribute('uv3')&&[dark.map,dark.normalMap,dark.roughnessMap].every(t=>t?.channel===3)&&
  new Set([dark.map,dark.normalMap,dark.roughnessMap]).size===3;
 need(root?.userData.sceneId==='n4190'&&darkOK()&&!live.has(root),'verified original shared dark-middle lease is not active');
 const stock=assembly.resolvePrimitive('kg31',0,23), g=stock?.geometry, bronze=stock?.material;
 need(g?.index?.array instanceof Uint16Array&&g.index.count===2328&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
   Object.keys(g.attributes).sort().join(',')==='normal,position,uv'&&bronze?.name==='Baked_Bronze procedural.004','original pad/bronze source changed');
 need(g.attributes.position.count===778&&g.attributes.normal.count===778&&g.attributes.uv.count===778,'original attribute length changed');
 const actors=Object.entries(PIN.actors).map(([id,pose])=>{
  const row=manifest?.walls?.narrow?.objects?.find(x=>x.id===id), holder=assembly.nodes.get(id),draw=holder?.children[0];
  need(row?.mesh==='kg31'&&row.parent==='n4190'&&!row.wantedTextureOverride&&holder?.parent===root&&holder.children.length===1&&
   draw.isMesh&&!draw.isInstancedMesh&&draw.geometry===g&&draw.material===bronze&&exact(holder.matrix.elements,pose),'marked seat changed: '+id);
  return {holder,draw,pose};
 });
 need(Object.keys(g.attributes).every(k=>g.attributes[k].array instanceof Float32Array),'stock attributes changed type');
 const h=await Promise.all(Object.entries({...g.attributes,index:g.index}).map(async ([k,a])=>[k,await sha(a.array)]));
 need(h.every(([k,v])=>v===PIN.arrays[k])&&darkOK()&&actors.every(s=>s.draw.geometry===g&&s.draw.material===bronze&&exact(s.holder.matrix.elements,s.pose)),'stock mesh bytes or dark lease changed during validation');
 const clone=new T.BufferGeometry();
 for(const [k,a] of Object.entries(g.attributes))clone.setAttribute(k,a);
 const src=g.index.array, ix=new Uint16Array(src.length), darkFace=new Set(PIN.insets), kept=[],routed=[];
 for(let t=0;t<src.length/3;t++)(darkFace.has(t)?routed:kept).push(src[3*t],src[3*t+1],src[3*t+2]);
 need(kept.length===2316&&routed.length===12,'unexpected face split');
 ix.set(kept);ix.set(routed,kept.length);
 const pos=g.attributes.position,chart=new Float32Array(pos.count*2),used=new Set(routed);
 for(const i of used){
  need(Math.abs(pos.getZ(i)+.012361)<1e-7,'selected face moved beyond inset plane');
  // Native object-space box projection from the authored -Y plane. Use the
  // already mirrored signed Y coordinate (source native Z) for continuous tile phase.
  chart[i*2]=PIN.scale*pos.getX(i);chart[i*2+1]=1-PIN.scale*pos.getY(i);
 }
 for(let i=0;i<routed.length;i+=3){
  const [a,b,c]=routed.slice(i,i+3).map(j=>j*2);
  need(Math.abs((chart[b]-chart[a])*(chart[c+1]-chart[a+1])-(chart[b+1]-chart[a+1])*(chart[c]-chart[a]))>.02,'degenerate authored inset projection');
 }
 clone.setAttribute('uv3',new T.BufferAttribute(chart,2));clone.setIndex(new T.BufferAttribute(ix,1));
 clone.addGroup(0,kept.length,0);clone.addGroup(kept.length,routed.length,1);
 if(g.boundingBox)clone.boundingBox=g.boundingBox.clone();
 if(g.boundingSphere)clone.boundingSphere=g.boundingSphere.clone();
 let on=false,closed=false;const matPair=Object.freeze([bronze,dark]);live.add(root);
 function set(next){
  need(!closed&&typeof next==='boolean','controller cleared');
  if(next===on)return;
  if(next)need(darkOK()&&actors.every(x=>x.draw.geometry===g&&x.draw.material===bronze)&&
   actors.every(x=>x.holder.parent===root&&exact(x.holder.matrix.elements,x.pose)),'exact original clip or shared dark owner changed');
  else need(actors.every(x=>x.draw.geometry===clone&&x.draw.material===matPair),'cannot restore an unknown clip state');
  for(const {draw} of actors){draw.geometry=next?clone:g;draw.material=next?matPair:bronze;}
  on=next;
 }
 return {
  set,
  report(){return {on,clips:Object.keys(PIN.actors),source:'V80 authored Plane.058/Plane.059 polygon 153',insetTrianglesPerClip:4,originalBronzeTrianglesPerClip:772,sharedDarkMaterial:dark.name,
   vertexNormalAndOriginalUVPointersUnchanged:true,additionalMaterialCount:0,additionalTextureCount:0,geometryTriangleDelta:0,visibleDrawDelta:on?2:0,newBufferBytes:on?ix.byteLength+chart.byteLength:0};},
  dispose(){if(closed)return;set(false);closed=true;live.delete(root);
    // Remove references to stock buffers before disposing the two owned buffers.
    for(const k of Object.keys(g.attributes))clone.deleteAttribute(k);clone.dispose();
  }
 };
}

