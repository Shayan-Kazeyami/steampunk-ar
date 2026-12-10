const MESH = 'R8 merged receiver | signed C16 optics, one opaque draw';
const MAT = 'Optics study | C16 authored 16-pane glass';
const V1 = 'paneEdgeFrost+=vec3(.018,.0065,.0018)*paneRecess*paneMicro*paneLive;';
const owners = new WeakSet();
const need = (ok, why) => { if (!ok) throw Error('GR grazing v2 held: ' + why); };

function signedReceiver(T, root, signal, isCurrent) {
  need(T?.REVISION === '158' && root?.userData?.wall === 'garage-right' &&
    root.userData.sourceId === 'n470' && isCurrent?.(), 'unexpected renderer or wall');
  signal?.throwIfAborted();
  const meshes = root.children.filter(o => o.isMesh && o.name === MESH);
  const mesh = meshes[0];
  need(meshes.length === 1 && mesh.material?.isShaderMaterial && mesh.material.name === MAT &&
    !mesh.material.transparent && mesh.material.toneMapped === false &&
    mesh.geometry?.index?.count === 96 &&
    mesh.geometry.attributes.paneUV?.count === 64 && mesh.material.uniforms?.grMask,
    'signed pane owner was not found');
  return mesh;
}

// True flat magenta through the existing signed shader. Uses the existing optical mask uniform.
export function mountGarageRightPaneOwnerWitness({
  T, root, signal, isCurrent, enabled = false,
} = {}) {
  const mesh = signedReceiver(T, root, signal, isCurrent);
  const mask = mesh.material.uniforms.grMask;
  const original = mask.value;
  let disposed = false;
  function setEnabled(value) {
    need(!disposed && isCurrent() && !signal?.aborted, 'stale owner witness');
    mask.value = value ? 1 : original;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    mask.value = original;
    signal?.removeEventListener('abort', dispose);
  }
  setEnabled(enabled);
  signal?.addEventListener('abort', dispose, {once:true});
  return Object.freeze({
    setEnabled, dispose,
    report: () => ({signedPaneVisible:mesh.visible, enabled:mask.value === 1, disposed}),
  });
}

export function deriveGarageRightGrazingV2Fragment(fragment) {
  need(typeof fragment === 'string' && fragment.split(V1).length === 2 &&
    fragment.includes('vec3 rgb=mix(paneFrost,paneIncident,max(paneBaseWeight,paneResidual));'),
    'expected v1 peak and grazing fragment is absent');
  return 'uniform float grPaneRecessStrength;\n' + fragment.replace(V1, [
    V1,
    'if (paneEdgeWeight > 0.0 && paneRecess > 0.0 && grPaneRecessStrength > 0.0) {',
    '  vec2 recessUv = clamp(vPane - vec2(.067*eye.x,-.032*eye.y), vec2(.035),vec2(.965));',
    '  vec2 frontalUv = vLampRect.xy+recessUv*vLampRect.zw+vec2(0.,grAngularOffsets[5]);',
    '  vec4 frontEmitter = texture2D(grLamp, frontalUv);',
    '  float emitterLuma = dot(max(frontEmitter.rgb,vec3(0.)),vec3(.2126,.7152,.0722));',
    '  float emitterShape = smoothstep(.028,.54,emitterLuma)*smoothstep(.12,.77,frontEmitter.a);',
    '  float apertureShape = pow(paneRecess,1.45)*(1.-smoothstep(1.45,1.553,paneIncidence));',
    '  vec3 recessGlow = vec3(.27,.093,.018)*emitterShape*apertureShape*paneLive*grPaneRecessStrength;',
    '  float recessHeadroom = max(0.,.52 - paneEdgeFrost.r);',
    '  paneEdgeFrost += recessGlow*min(1.,recessHeadroom/max(.00001,recessGlow.r));',
    '}',
  ].join('\n'));
}

export function mountGarageRightGrazingV2AB({
  T, root, signal, isCurrent, strength = .90, enabled = false,
} = {}) {
  const mesh = signedReceiver(T, root, signal, isCurrent);
  need(!owners.has(mesh) && Number.isFinite(strength) && strength >= 0 && strength <= 1,
    'invalid v2 strength or duplicate lease');
  const original = mesh.material;
  const shader = deriveGarageRightGrazingV2Fragment(original.fragmentShader);
  const treated = original.clone();
  treated.fragmentShader = shader;
  const live = {value:strength};
  treated.uniforms = {...original.uniforms, grPaneRecessStrength:live};
  let disposed = false;
  function setEnabled(on) {
    need(!disposed && isCurrent() && !signal?.aborted &&
      (mesh.material === treated || mesh.material === original), 'lost signed pane ownership');
    mesh.material = on ? treated : original;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort', dispose);
    if (mesh.material === treated) mesh.material = original;
    treated.dispose();
    owners.delete(mesh);
  }
  try {
    setEnabled(enabled);
    owners.add(mesh);
    signal?.addEventListener('abort',dispose,{once:true});
  } catch (error) {
    dispose();
    throw error;
  }
  return Object.freeze({
    setEnabled, dispose,
    setStrength(value) {
      need(!disposed && Number.isFinite(value) && value >= 0 && value <= 1, 'invalid v2 strength');
      live.value = value;
    },
    report: () => ({enabled:mesh.material === treated, disposed, strength:live.value}),
  });
}

