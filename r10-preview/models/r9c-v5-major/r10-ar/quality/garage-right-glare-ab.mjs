const V5 = '16438d9f71aec483fedb90bf8401c3fe36443117b61b075b268969d6e9549101';
const R3 = '0547e57951f6f8b0cc4f88b50133c28e32431ed336b6ac0034a5d3ea9f4a7b5d';
const PANE_NAME = 'R8 merged receiver | signed C16 optics, one opaque draw';
const PANE_MATERIAL = 'Optics study | C16 authored 16-pane glass';
const IBL_INCLUDE = '#include <envmap_physical_pars_fragment>';
const IBL_SAMPLE = 'vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );';
const PANE_MIX = 'vec3 rgb=mix(frost,incident,(1.-grazing)*clamp(grLightGain*cameraEdge*coverage*step(0.,eye.z),0.,1.));';
const FRAME_LEASES = new WeakSet();
const PANE_LEASES = new WeakSet();
export const GR_GLARE_SOURCE = Object.freeze({
  previousV5SHA256:V5,
  defaultSpread:Object.freeze({frame:.45, upper:.33, lower:.30}),
  defaultPane:Object.freeze({knee:.43, shoulder:1.7}),
  receivers:Object.freeze([
    {cohort:'frame', node:4131, source:'n30', mesh:240, primitive:1, mat:5, vertices:92, indices:144,
      bytes:'6ca5dc151d04affda3ae6a482fab3862b5c65b269b0efe82b532f86e617ceb65'},
    {cohort:'upper', node:4231, source:'n246', mesh:272, primitive:0, mat:32, vertices:4, indices:6,
      bytes:'832ad534460597e9e44a8439cf9dffb50cdd1bdce972901177d7ce4fd8c08664'},
    {cohort:'lower', node:4964, source:'n441', mesh:320, primitive:0, mat:32, vertices:4, indices:6,
      bytes:'8da5e6e2606282b42f1f2d10602357a395c4f28368e25eb7c24fa89f94dac57d'},
    {cohort:'lower', node:4965, source:'n442', mesh:321, primitive:0, mat:5, vertices:372, indices:480,
      bytes:'d3c87ea16e908cd36b400cfd8b418d2dae81a9ffcb194a6d3aa7ee1e0827633e'},
    {cohort:'lower', node:4968, source:'n445', mesh:324, primitive:0, mat:5, vertices:60, indices:90,
      bytes:'2f5ca826cd61dfd57f36529e335f8e802117bc6dab1d726a1fc10014b80a0c33'},
    {cohort:'lower', node:4968, source:'n445', mesh:324, primitive:2, mat:32, vertices:122, indices:192,
      bytes:'e0f4682df3cfcb8b10d7e4aea002960d3ac3138e87f8ee04d201c976226fc656'},
  ].map(Object.freeze)),
});
const names = Object.freeze({ 5:'Driveway | V80 Dark Metal Marked center', 32:'Metal plates old' });
const need = (ok, detail) => { if (!ok) throw Error('GR glare A/B held: ' + detail); };
const once = (s, find) => typeof s === 'string' && s.split(find).length === 2;
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  x => x.toString(16).padStart(2,'0')).join('');

function guard(T, root, signal, isCurrent) {
  need(T?.REVISION === '158' && root?.userData?.wall === 'garage-right' &&
    root.userData.sourceId === 'n470' && isCurrent?.(), 'invalid renderer or Garage Right root');
  signal?.throwIfAborted();
}

function spread(value) {
  need(Number.isFinite(value) && value >= 0 && value <= .65, 'spread outside [0, .65]');
}

function reflectionClone(T, stock, uniform) {
  const chunk = T.ShaderChunk.envmap_physical_pars_fragment;
  need(once(chunk, IBL_SAMPLE), 'r158 radiance source changed');
  const softened = chunk.replace(IBL_SAMPLE, [
    'float grSurfaceProbeRoughness = grSurfaceSpread > 0.0 ?',
    '  min(1.0, sqrt(roughness * roughness + grSurfaceSpread * grSurfaceSpread)) : roughness;',
    'vec4 envMapColor = textureCubeUV( envMap, reflectVec, grSurfaceProbeRoughness );',
  ].join('\n'));
  const treated = stock.clone();
  const stockKey = stock.customProgramCacheKey();
  treated.customProgramCacheKey = () => stockKey + '|GR-surface-probe-roughness-v1';
  treated.onBeforeCompile = function (shader, renderer) {
    stock.onBeforeCompile.call(this, shader, renderer);
    need(once(shader.fragmentShader, IBL_INCLUDE), 'PBR IBL include changed');
    shader.uniforms.grSurfaceSpread = uniform;
    shader.fragmentShader = shader.fragmentShader.replace(IBL_INCLUDE,
      'uniform float grSurfaceSpread;\n' + softened);
  };
  return treated;
}

export async function mountGarageRightSurfaceGlareAB({
  T, gltf, root, scene, assetSHA256, expectedAssetSHA256 = V5, readBufferView, signal, isCurrent,
  spreads = GR_GLARE_SOURCE.defaultSpread, enabled = false,
} = {}) {
  guard(T, root, signal, isCurrent);
  need(/^[a-f0-9]{64}$/.test(assetSHA256 ?? '') && assetSHA256 === expectedAssetSHA256 &&
    assetSHA256 !== R3 && gltf?.scene?.children?.length === 1 &&
    gltf.scene.children[0] === root && !FRAME_LEASES.has(root), 'model pin or duplicate lease');
  need(scene?.isScene && scene.environment?.mapping === T.CubeUVReflectionMapping,
    'stock room probe unavailable');
  const parser = gltf.parser;
  const j = parser?.json;
  const pmrem = scene.environment;
  const cohortUniforms = new Map();
  for (const cohort of ['frame','upper','lower']) {
    const value = spreads[cohort] ?? 0;
    spread(value);
    cohortUniforms.set(cohort, { value });
  }
  const rows = [];
  FRAME_LEASES.add(root);
  try {
    for (const p of GR_GLARE_SOURCE.receivers) {
      const node = j?.nodes?.[p.node];
      const primitive = j?.meshes?.[p.mesh]?.primitives?.[p.primitive];
      const bufferView = primitive?.extensions?.KHR_draco_mesh_compression?.bufferView;
      need(node?.extras?.sourceId === p.source && node.mesh === p.mesh &&
        primitive?.material === p.mat && j.materials?.[p.mat]?.name === names[p.mat] &&
        Number.isInteger(bufferView) && j.accessors[primitive.indices]?.count === p.indices &&
        j.accessors[primitive.attributes.POSITION]?.count === p.vertices,
        'source receiver changed n' + p.node + '/p' + p.primitive);
      const payload = readBufferView ? await readBufferView(bufferView) : await parser.getDependency('bufferView', bufferView);
      need(await digest(payload) === p.bytes, 'Draco payload changed n' + p.node + '/p' + p.primitive);
      const owner = await parser.getDependency('node',p.node);
      guard(T, root, signal, isCurrent);
      const slots = j.meshes[p.mesh].primitives.length;
      const draw = slots === 1 ? owner : owner?.children.find(child =>
        parser.associations.get(child)?.primitives === p.primitive);
      const stock = draw?.material;
      need(owner?.parent === root && owner.userData?.sourceId === p.source && draw?.isMesh &&
        draw.geometry?.index?.count === p.indices && draw.geometry.attributes.position?.count === p.vertices &&
        stock?.isMeshStandardMaterial && stock.name === names[p.mat] &&
        stock.transparent === false && stock.envMap == null &&
        stock.map?.colorSpace === T.SRGBColorSpace && stock.normalMap?.colorSpace === T.NoColorSpace &&
        stock.roughnessMap && stock.roughnessMap === stock.metalnessMap,
        'runtime receiver changed n' + p.node + '/p' + p.primitive);
      rows.push({ p, draw, stock, treated:reflectionClone(T, stock, cohortUniforms.get(p.cohort)) });
    }
    need(scene.environment === pmrem, 'room probe changed during mount');
    let disposed = false;
    function setEnabled(cohorts) {
      const selected = cohorts === true ? new Set(cohortUniforms.keys()) : new Set(cohorts || []);
      need(!disposed && isCurrent() && !signal?.aborted && scene.environment === pmrem &&
        [...selected].every(name => cohortUniforms.has(name)) &&
        rows.every(r => r.draw.material === r.stock || r.draw.material === r.treated), 'lost surface ownership');
      for (const row of rows) row.draw.material = selected.has(row.p.cohort) ? row.treated : row.stock;
    }
    function dispose() {
      if (disposed) return;
      disposed = true;
      signal?.removeEventListener('abort', dispose);
      for (const row of rows) {
        if (row.draw.material === row.treated) row.draw.material = row.stock;
        row.treated.dispose();
      }
      FRAME_LEASES.delete(root);
    }
    setEnabled(enabled);
    signal?.addEventListener('abort', dispose, {once:true});
    return Object.freeze({
      setEnabled,
      setSpread(cohort, value) {
        need(!disposed && cohortUniforms.has(cohort), 'unknown or disposed surface cohort');
        spread(value);
        cohortUniforms.get(cohort).value = value;
      },
      report: () => ({disposed, receivers:rows.map(({p,draw,treated}) => ({
        ...p, active:draw.material === treated, spread:cohortUniforms.get(p.cohort).value,
      }))}),
      dispose,
    });
  } catch (error) {
    for (const row of rows) row.treated.dispose();
    FRAME_LEASES.delete(root);
    throw error;
  }
}

export function deriveGarageRightPaneBalanceFragment(fragment) {
  need(once(fragment, PANE_MIX), 'signed pane mix source changed');
  return [
    'uniform float grPaneKnee;',
    'uniform float grPaneShoulder;',
    'uniform float grPaneGrazingWarmth;',
    fragment.replace(PANE_MIX, [
      'vec3 paneLitDelta=incident-frost;',
      'float panePeak=max(max(paneLitDelta.r,paneLitDelta.g),paneLitDelta.b);',
      'float paneExcess=max(0.,panePeak-grPaneKnee);',
      'float paneGain=paneExcess>0.?1.-(paneExcess/panePeak)*(1.-1./(1.+grPaneShoulder*paneExcess)):1.;',
      'vec3 paneIncident=frost+paneLitDelta*paneGain;',
      'float paneIncidence=acos(clamp(eye.z,0.,1.));',
      'float paneFront=step(0.0001,eye.z);',
      'float paneEdgeWeight=grPaneGrazingWarmth*paneFront*smoothstep(.995,1.395,paneIncidence);',
      'vec2 paneInner=smoothstep(vec2(.055),vec2(.27),vPane)*(1.-smoothstep(vec2(.73),vec2(.945),vPane));',
      'float paneRecess=paneInner.x*paneInner.y;',
      'float paneMicro=clamp(.68+.29*textureLobe,.65,1.18);',
      'float paneLive=clamp(grLightGain,0.,1.);',
      'vec3 paneEdgeFrost=frost*vec3(.76,.51,.275);',
      'paneEdgeFrost+=vec3(.018,.0065,.0018)*paneRecess*paneMicro*paneLive;',
      'vec3 paneFrost=mix(frost,paneEdgeFrost,paneEdgeWeight);',
      'float paneBaseWeight=(1.-grazing)*clamp(grLightGain*cameraEdge*coverage*step(0.,eye.z),0.,1.);',
      'float paneEdgeWindow=1.-smoothstep(1.45,1.553,paneIncidence);',
      'float paneResidual=.11*paneEdgeWeight*paneEdgeWindow*paneRecess*paneLive*coverage;',
      'vec3 rgb=mix(paneFrost,paneIncident,max(paneBaseWeight,paneResidual));',
    ].join('\n')),
  ].join('\n');
}


// Mount after the baseline signed optics. Dispose before the signed optics lease.
export function mountGarageRightPanePeakAB({
  T, root, signal, isCurrent, knee = GR_GLARE_SOURCE.defaultPane.knee,
  shoulder = GR_GLARE_SOURCE.defaultPane.shoulder, grazingWarmth = .75, enabled = false,
} = {}) {
  guard(T, root, signal, isCurrent);
  need(Number.isFinite(knee) && knee >= .25 && knee <= .8 &&
    Number.isFinite(shoulder) && shoulder >= 0 && shoulder <= 3 &&
    Number.isFinite(grazingWarmth) && grazingWarmth >= 0 && grazingWarmth <= 1, 'invalid pane shoulder');
  const found = root.children.filter(child => child.isMesh && child.name === PANE_NAME);
  const mesh = found[0];
  const stock = mesh?.material;
  const u = stock?.uniforms;
  need(found.length === 1 && !PANE_LEASES.has(mesh) && stock?.isShaderMaterial &&
    stock.name === PANE_MATERIAL && stock.toneMapped === false && stock.transparent === false &&
    mesh.geometry?.index?.count === 96 && mesh.geometry.attributes.paneUV?.count === 64 &&
    u?.grLamp?.value?.isTexture && u.grBase?.value?.isTexture && u.grMicro?.value?.isTexture &&
    Number.isFinite(u.grLightGain?.value) && once(stock.fragmentShader, PANE_MIX),
    'signed 16-pane receiver does not match');
  const treated = stock.clone();
  // Share the stock uniform objects so the signed lease still owns pulse and optical pose.
  treated.uniforms = {
    ...stock.uniforms, grPaneKnee:{value:knee}, grPaneShoulder:{value:shoulder},
    grPaneGrazingWarmth:{value:grazingWarmth},
  };
  treated.fragmentShader = deriveGarageRightPaneBalanceFragment(stock.fragmentShader);
  let disposed = false;
  function setEnabled(on) {
    need(!disposed && isCurrent() && !signal?.aborted &&
      (mesh.material === stock || mesh.material === treated), 'lost pane ownership');
    mesh.material = on ? treated : stock;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort',dispose);
    if (mesh.material === treated) mesh.material = stock;
    treated.dispose();
    PANE_LEASES.delete(mesh);
  }
  try {
    setEnabled(enabled);
    PANE_LEASES.add(mesh);
    signal?.addEventListener('abort', dispose, {once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    setEnabled,
    setTreatments({peak = true, grazing = true} = {}) {
      need(!disposed && typeof peak === 'boolean' && typeof grazing === 'boolean', 'invalid or disposed pane arm');
      treated.uniforms.grPaneShoulder.value = peak ? shoulder : 0;
      treated.uniforms.grPaneGrazingWarmth.value = grazing ? grazingWarmth : 0;
    },
    report: () => ({enabled:mesh.material === treated, disposed, knee,
      shoulder:treated.uniforms.grPaneShoulder.value, grazingWarmth:treated.uniforms.grPaneGrazingWarmth.value,
      signedGain:u.grLightGain.value}),
    dispose,
  });
}

