const pin='64b6cece0bf956eea9f3290a26896d4321872484781810476cb0b7a259a21f35';
const packetPin='ad15126fe182ed7def60a8e463b72da05a4ece323ed9f67efe1ae40b0e863422';
const id='gr-n431-upper-terminal-supports';
const items=Object.freeze([{id,label:'Upper-right large pipe supports',note:'Two sourced feet and sleeves for the large right pipe. Small and medium pipes are unchanged.'}]);
const need=(b,s)=>{if(!b)throw Error('Depth preview: '+s);};
const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function exact(file,sha,signal){
 const u=new URL(file,import.meta.url);need(u.origin===location.origin,'asset origin changed');
 const r=await fetch(u,{signal,redirect:'error'});need(r.ok,'support asset did not load');
 const b=await r.arrayBuffer();need(await digest(b)===sha,'support asset does not match its approved bytes');return b;
}
const empty=()=>({items:[],set(){return Promise.resolve(false);},dispose(){}});
export function createDepthReview({T,gltf,wall,sha,render}){
 if(wall!=='garage-right'||sha!==pin)return empty();
 const root=gltf?.scene?.children[0],j=gltf?.parser?.json;
 need(T.REVISION==='158'&&root?.userData?.wall===wall&&root.userData.sourceId==='n470'&&j?.nodes?.[0]?.extras?.sourceId==='n470','wrong model renderer or wall');
 let enabled=false,dead=false,job=null,group=null;
 const objects=new Map();
 root.traverse(o=>{if(['n431','n468','n246'].includes(o.userData?.sourceId)){need(!objects.has(o.userData.sourceId),'duplicate receiver');objects.set(o.userData.sourceId,o);}});
 const pipe=objects.get('n431'), collar=objects.get('n468')?.children.find(o=>o.isInstancedMesh), panel=objects.get('n246');
 need(pipe?.isMesh&&pipe.geometry.index?.count===7632&&collar?.count===20&&collar.geometry.index?.count===1704&&panel?.geometry.index?.count===6,'source wall, pipe or collar changed');
 const rootMaterials=[collar.material,pipe.material];
 function cleanup(g){
  g?.removeFromParent();g?.children.forEach(o=>o.geometry.dispose());
 }
 async function set(which,on){
  if(which!==id||dead)return false;
  enabled=!!on;
  if(!enabled){job?.abort();job=null;if(group){group.visible=false;render?.();}return false;}
  if(group){group.visible=true;render?.();return true;}
  if(job)return false;
  const abort=new AbortController();job=abort;let g=null;
  try{
   const p=JSON.parse(new TextDecoder().decode(await exact('upper-n431-receipt.json',packetPin,abort.signal)));
   need(p.assetSHA===pin,'support package base changed');
   for(const [i,n] of Object.entries(p.receivers))need(JSON.stringify(j.nodes[i])===JSON.stringify(n),'runtime source node changed');
   const b=await exact('upper-n431.bin',p.binarySha,abort.signal);
   need(b.byteLength===p.binaryBytes&& !dead&&enabled&&job===abort,'support package stale or empty');
   g=new T.Group();g.name='Review only | two large upper pipe mounting supports';
   let tris=0;
   for(const [mi,row]of p.meshes.entries()){
    const m=rootMaterials[mi];
    need(m?.isMaterial&&!m.transparent&&j.materials[row.material]?.name===m.name,'support material identity changed');
    const q=new T.BufferGeometry(), view={5126:Float32Array,5123:Uint16Array};
    try{
     for(const [key,a] of Object.entries(row.instructions)){
      need(view[a.ctype]&&a.count>0&&a.size>0,'bad support stream');
      const data=new view[a.ctype](b,a.at,a.count*a.size);
      const attr=new T.BufferAttribute(data,a.size);
      if(key==='index')q.setIndex(attr);else q.setAttribute(key,attr);
     }
     tris+=q.index.count/3;q.computeBoundingSphere();
     const o=new T.Mesh(q,m);o.name=row.name;g.add(o);
    }catch(e){q.dispose();throw e;}
   }
   need(tris===1320,'wrong support triangle count');
   group=g;g=null;root.add(group);render?.();return true;
  }catch(e){cleanup(g);if(e.name==='AbortError')return false;throw e;}
  finally{if(job===abort)job=null;}
 }
 return {items,set,dispose(){if(dead)return;dead=true;enabled=false;job?.abort();job=null;cleanup(group);group=null;}};
}
