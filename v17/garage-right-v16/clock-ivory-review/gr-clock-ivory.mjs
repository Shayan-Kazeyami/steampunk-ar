/** Private opt-in: signed V16 Garage Right n333 ivory only. */
const MASK_SHA = '4ab3bc4f8fed74e86b21ddf14157880969c262e0115b29c685e1e3343537e9b1';
const SHA = Object.freeze({
  index: 'ee15c1a710912ba0254e9164607d1bdd17dd83fbf695501733a382e1053ab10b',
  position: '56572b91afe731daeef1348e8bf25e29114e0cf6aaeca1dbc63bede1e1668838',
  normal: '908b96e5007e4c6ce77ba7619f06868bb491223772040c0e1d4b55ac4de0c3d0',
  uv: 'a4b041e1e88ccd3261cb79c7e0c6adbafc35e70fe3a9c0bc0ab3d870d817f9d2',
  uv1: 'd89f1fda7f57ecd5c3d6cf3b07d51972abfec722275ca0a2beffd60c9cde7f91',
});
function invariant(condition, message) {
  if (!condition) throw new Error(`Garage Right ivory: ${message}`);
}

function bytes(input) {
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  invariant(ArrayBuffer.isView(input), 'expected raw bytes');
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

async function sha(input) {
  const digest = await crypto.subtle.digest('SHA-256', bytes(input));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
}

function replaceOnce(text, anchor, replacement) {
  const start = text.indexOf(anchor);
  invariant(start !== -1 && text.indexOf(anchor, start + anchor.length) === -1, `r158 shader anchor changed (${anchor})`);
  return text.slice(0, start) + replacement + text.slice(start + anchor.length);
}

function shaderProfile(shader, mask) {
  shader.uniforms.grIvoryMask = {value: mask};
  shader.vertexShader = replaceOnce(shader.vertexShader, '#include <uv_pars_vertex>', `
#include <uv_pars_vertex>
varying vec2 vGrIvoryUv;`);
  shader.vertexShader = replaceOnce(shader.vertexShader, '#include <uv_vertex>', `
#include <uv_vertex>
vGrIvoryUv = uv1;`);
  shader.fragmentShader = replaceOnce(shader.fragmentShader, '#include <uv_pars_fragment>', `
#include <uv_pars_fragment>
varying vec2 vGrIvoryUv;
uniform sampler2D grIvoryMask;`);
  shader.fragmentShader = replaceOnce(shader.fragmentShader, '#include <opaque_fragment>', `
// Both BRDFs are evaluated with the viewer lights, then mixed before tone mapping.
float grIvoryCoverage = texture2D( grIvoryMask, vGrIvoryUv ).r;
if ( grIvoryCoverage > 0.0 ) {
  vec3 normal = nonPerturbedNormal;
  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
  PhysicalMaterial material;
  material.diffuseColor = vec3( 0.5600000023841858, 0.5080000162124634, 0.42100000381469727 );
  material.roughness = min( 0.4699999988079071 + geometryRoughness, 1.0 );
  // Blender dielectric specular level 0.5 is neutral. Use the signed 0.35 at IOR 1.5.
  float grIvorySpecularIntensity = 2.0 * 0.3499999940395355;
  float grIvoryIOR = 1.5;
  material.specularColor = vec3( pow2( ( grIvoryIOR - 1.0 ) / ( grIvoryIOR + 1.0 ) ) * grIvorySpecularIntensity );
  material.specularF90 = grIvorySpecularIntensity;
  #include <lights_fragment_begin>
  #include <lights_fragment_maps>
  #include <lights_fragment_end>
  vec3 grIvoryOutgoing = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
                       + reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  outgoingLight = mix( outgoingLight, grIvoryOutgoing, grIvoryCoverage );
}
#include <opaque_fragment>`);
}


export async function prepareV16GarageRightIvory({T, assembly, manifest, signal, maskBytes}) {
  const activeLoad=()=>invariant(!signal?.aborted,'load cancelled');
  activeLoad();
  invariant(T?.REVISION==='158'&&assembly?.stats?.wallId==='garage-right','exact Garage Right Three r158 assembly required');
  const rows=manifest?.walls?.['garage-right']?.objects;
  const dial=rows?.find(r=>r.id==='n333'), numeral=rows?.find(r=>r.id==='n334');
  const a=manifest?.assets?.m72, n=manifest?.assets?.m73;
  invariant(dial?.name==='GEAR WALL CLOCK.067' && dial.mesh==='m72' && dial.parent==='n335'
    && numeral?.name==='GR | Original 73T watch numbering' && numeral.mesh==='m73' && numeral.parent==='n335'
    && a?.bank==='fallback' && a.sourceMeshIndex===72 && a.primitives?.length===1 && a.primitives[0].material===18
    && n?.bank==='fallback' && n.sourceMeshIndex===73 && n.primitives?.length===1 && n.primitives[0].material===19,
    'guarded exact V16 dial/numeral routing changed');
  const host=assembly.nodes.get('n333'), numHost=assembly.nodes.get('n334');
  const owner=host?.children[0], numbers=numHost?.children[0];
  const slot=assembly.resolvePrimitive('m72',0,18), numSlot=assembly.resolvePrimitive('m73',0,19);
  invariant(host?.children.length===1 && numHost?.children.length===1 && owner?.isMesh && !owner.isInstancedMesh
    && numbers?.isMesh && !numbers.isInstancedMesh && numbers!==owner && owner.geometry===slot.geometry
    && numbers.geometry===numSlot.geometry && numbers.material===numSlot.material && numbers.geometry.index.count===219
    && numbers.material?.name==='Copper numerals - supplied UVs' && numbers.material.transparent,
    'expected independently rendered dial and protected numerals');
  const geometry=owner.geometry, original=owner.material, numMat=numbers.material;
  invariant(geometry.index?.count===4794 && geometry.attributes.position?.count===1192
    && geometry.attributes.uv1?.count===1192,'decoded dial or signed UV chart size changed');
  invariant(original===slot.material && original.isMeshStandardMaterial && !original.isMeshPhysicalMaterial
    && original.name==='CLOCK FACE MATERIAL' && original.side===T.DoubleSide && original.depthWrite && original.depthTest
    && !original.transparent && original.onBeforeCompile===T.Material.prototype.onBeforeCompile
    && original.customProgramCacheKey===T.Material.prototype.customProgramCacheKey,'original copper BRDF contract changed');
  for (const key of ['map','aoMap','lightMap','emissiveMap','alphaMap','displacementMap','bumpMap'])
    invariant(!original[key],'unsupported stock copper route ('+key+')');
  invariant([original.normalMap,original.roughnessMap,original.metalnessMap].every(t=>t?.channel===0),'stock map channel changed');
  await Promise.all(Object.entries(SHA).map(async ([key, hash])=>{
    const array=key==='index'?Uint32Array.from(geometry.index.array):geometry.getAttribute(key)?.array;
    invariant(array&&await sha(array)===hash,'decoded dial '+key+' changed');
  }));
  activeLoad();
  if(!maskBytes){
    const r=await fetch(new URL('./GWC_Dial_04_Opacity.source.jpg',import.meta.url),{signal,cache:'no-store'});
    invariant(r.ok,'cannot load exact signed opacity mask');
    maskBytes=await r.arrayBuffer();
  }
  invariant(bytes(maskBytes).byteLength===83358 && await sha(maskBytes)===MASK_SHA,'signed opacity mask hash changed');
  activeLoad();
  const image=await createImageBitmap(new Blob([bytes(maskBytes)],{type:'image/jpeg'}),{
    imageOrientation:'from-image', premultiplyAlpha:'none',colorSpaceConversion:'none'
  });
  let mask,layered;
  try{
    activeLoad();
    invariant(image.width===2048 && image.height===2048 && owner.parent===host && owner.material===original
      && numbers.material===numMat,'signed dimensions or receiver lease changed');
    mask=new T.Texture(image);
    mask.name='Garage Right | Signed gWC Dial 04 mask';
    mask.colorSpace=T.NoColorSpace;
    mask.flipY=false; mask.generateMipmaps=false;
    mask.wrapS=mask.wrapT=T.RepeatWrapping;
    mask.minFilter=mask.magFilter=T.LinearFilter;
    mask.needsUpdate=true;
    layered=original.clone();
    layered.name='Garage Right | Signed number-free ivory over stock copper';
    layered.defines={...layered.defines,USE_UV1:''};
    layered.onBeforeCompile=shader=>shaderProfile(shader,mask);
    layered.customProgramCacheKey=()=>'V16 | Garage Right n333 signed V15R2 exact ivory / r158 / 1';
  }catch(error){layered?.dispose();mask?.dispose();image.close();throw error;}
  let active=false, disposed=false;
  const intact=()=>owner.material===(active?layered:original) && owner.geometry===geometry && owner.parent===host
    && numbers.material===numMat && numbers.geometry===numSlot.geometry && numbers.parent===numHost;
  function set(next){
    invariant(!disposed&&intact(),'receiver lease drift');
    owner.material=next?layered:original; active=next;
  }
  return {
    proof:Object.freeze({wall:'garage-right',ownerNode:'n333',asset:'m72',primitive:0,triangles:1598,vertexCount:1192,
      signedMask:MASK_SHA,decodedSHA256:SHA,protectedNumerals:'n334',newDraws:0}),
    apply(){activeLoad();set(true);},
    rollback(){set(false);},
    enabled(){return !disposed && active && intact();},
    dispose(){if(disposed)return; if(owner.material===layered)owner.material=original;
      active=false;disposed=true;layered.dispose();mask.dispose();image.close();},
  };
}

