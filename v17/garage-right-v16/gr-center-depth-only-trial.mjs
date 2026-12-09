
/** Optional tested depth-only clearance trial: exact center spoked gear, authored relief unchanged. */
const P={"scene":"0c52112d16cee56e50e499d2bd65fa1ca12b19eb3e3c90ea51b9f0ef332ecaf1","baseMap":{"keeper":"c8d2c3061c54077d3814a0c9322fcc4a298144fe390c191c7658cd0254efc3c5","fallback":"81e32cbcb31831befe26d8b0546f2e806ab79d5b2fb2e73fd57f493a1d8d7e3a"},"root":[1,0,0,0,0,1,0,0,0,0,1,0,-1.4,1.15,0,1],"border":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,0,-2.4950647912191926e-06,0.16164521872997284,1],"supportZ":0.13415075838565826,"bodyZ":[0.152975012572824,0.18427255478850257],"delta":-0.018799254187165743,"floorTol":2.5e-05,"r":0.07405748095376687,"signatures":{"mover":{"index":"588ab86fe6785dea9d293a1c6c5843d47e1a7ef593a8cde2689f6cb1c3db3352","position":"70138b0f7f742cec0f8ae879833f8b1fccf626ad29b14667fd30dd297b43bdd2","normal":"110e0d51dbb5d4c6a96bc8cbe576d0c052cf80a011c7db94aceee8901af8ff1e","uv":"d5ad9d4678c6f35cbfc3e8efe4b254ccc27d768e5be60487722a6eb67adc1749","uv1":"e2fa01037af343e38340baaed0f685ad1512672247239ee5fe87ef295344928c"},"panel":{"index":"a55571c9db30026e44ac0bdd7674d9c597d8254732feb18418f3aaf8a5b4f418","position":"cf4fa987bfce25ebcf5f0d479a77f0ca80350536815026ab7fd05162f68a906f","normal":"796f0b940d4268e7d9ccbd67f52dca773c768e372dae64d3c1b1caf59e6c8247","uv":"a7d14d7ff9ad0f06d9fb65fc9215ad4072e609e8d276617753e69792ebc45402"}},"moverMatrix":[0.4853792190551758,0,0,0,0,2.512587703860675e-07,0.496792316436704,0,0,-0.48537909984582417,2.454863969577846e-07,0,0,0.3361274302005768,0.17889641225337982,1],"childMatrix":[1,0,0,0,0,7.549790126404332e-08,-1,0,0,1,7.549790126404332e-08,0,0,0,0,1],"panelMatrix":[0.4144219160079956,0,0,0,0,0.41442182660102844,0,0,0,0,0.41442182660102844,0,0,0.33404552936553955,0.13415075838565826,1],"moverMat":"G7 Spoked | stock occurrence .001","wholeMotionMinAxisClearance":0.0013344683014673148,"otherActiveMechanismGap":0.26486403701895955,"srcProof":"561621e1b5aa5331a73654515746894ae7e0dc1a8ba957c855cc6114203ecc13"},key=Symbol.for('steampunk.v16.n4DepthTrial');
const need=(c,m)=>{if(!c)throw Error('Garage Right n4 depth trial: '+m);};
const eq=(x,y,e=1e-9)=>x.length===y.length&&x.every((v,i)=>Math.abs(v-y[i])<=e);
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength))),x=>x.toString(16).padStart(2,'0')).join('');
async function audit(g,s){
 need(Object.keys(g.attributes).length+1===Object.keys(s).length,'geometry attributes changed');
 need(await digest(Uint32Array.from(g.index.array))===s.index,'triangle stream changed');
 for(const [k,a] of Object.entries(g.attributes))need(await digest(a.array)===s[k],'attribute '+k+' changed');
}
export async function prepareDepthOnlyN4({T,pair,manifest,sceneSHA,bankPins,cameraOff,still}){
 need(T.REVISION==='158'&&cameraOff&&pair?.stats?.wallId==='garage-right'&&sceneSHA===P.scene&&bankPins.keeper.sha256===P.baseMap.keeper&&bankPins.fallback.sha256===P.baseMap.fallback,'unexpected exact signed scene or banks');
 const root=pair.nodes.get('n470'),border=pair.nodes.get('n30'),o=pair.nodes.get('n4'),seat=pair.nodes.get('n4/keeper-mesh'),panel=pair.nodes.get('n246');
 const m=seat?.children.filter(a=>a.isMesh)[0],p=panel?.children.filter(a=>a.isMesh)[0];
 const ready=()=>root&&!root[key]&&still()&&o?.parent===root&&o.matrixAutoUpdate&&seat?.parent===o&&panel?.parent===root&&
  m?.visible&&p?.visible&&!m.isInstancedMesh&&!p.isInstancedMesh&&eq(root.matrix.elements,P.root)&&eq(border.matrix.elements,P.border)&&
  eq(seat.matrix.elements,P.childMatrix)&&eq(panel.matrix.elements,P.panelMatrix)&&eq(o.position.toArray(),P.moverMatrix.slice(12,15));
 need(ready(),'root, border, n4 origin or n246 support changed');
 need(m.material.name===P.moverMat&&p.material.name==='Metal plates old'&&P.delta<0&&P.wholeMotionMinAxisClearance>.001,'no exact radial clearance receipt or source material');
 need(!manifest.clips.some(c=>c.channels.some(x=>x.target==='n4'&&x.path==='translation')),'moving pivot translation owned by another clip');
 await Promise.all([audit(m.geometry,P.signatures.mover),audit(p.geometry,P.signatures.panel)]);
 need(ready(),'wall/owner changed during geometry checks');
 const z=o.position.z,stockM=m.geometry,stockP=p.geometry,xy=[o.position.x,o.position.y];
 const lease={
  start(){
   need(root[key]===lease&&still()&&!lease.active&&eq(o.position.toArray(),[...xy,z])&&m.geometry===stockM&&p.geometry===stockP,'stock mount changed');
   o.position.z=z+P.delta;o.updateMatrix();lease.active=true;
  },
  dispose(){
   if(root[key]!==lease)return;
   if(lease.active&&o.position.z===z+P.delta){o.position.z=z;o.updateMatrix();}
   lease.active=false;delete root[key];
  },
  active:false,proof:Object.freeze({owner:'n4',support:'n246/p0',shiftZ:P.delta,clearanceFloor:P.floorTol,fullSweepRemainder:P.wholeMotionMinAxisClearance,
   sourceFootSurfaceUnverified:true,cameraOff:true})
 };
 root[key]=lease;return lease;
}
