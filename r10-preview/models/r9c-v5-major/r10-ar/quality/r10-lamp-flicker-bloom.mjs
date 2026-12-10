const CELL_SECONDS = 5.3;
const PROFILES = Object.freeze({
  'garage-left': [0.43, 0.56, 1],
  'garage-right': [0.43, 0.56, 1],
  driveway: [0.34, 0.53, 1.18],
  'left-side': [0.54, 0.66, 0.88],
  'right-side': [0.37, 0.52, 1],
});

function seedOf(id) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash;
}

function random(seed, cell, channel) {
  let n = seed ^ Math.imul(cell + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca77);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smooth(x) {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
}

function pulse(elapsed, down, hold, up) {
  return smooth(elapsed / down) * (1 - smooth((elapsed - down - hold) / up));
}

// Sample the owner's active playback clock. It can seek backward without replaying or
// accumulating elapsed time here. Time zero and reduced-motion both use stock gain.
export function makeLampFlicker(wall, fixtureId) {
  const profile = PROFILES[wall];
  if (!profile || typeof fixtureId !== 'string' || !fixtureId) throw new Error('Unknown lamp identity');
  const [minDepth, maxDepth, duration] = profile;
  const seed = seedOf(wall + '/' + fixtureId);
  return function gain(seconds, reducedMotion = false) {
    if (reducedMotion || !(seconds > 0) || !Number.isFinite(seconds)) return 1;
    const cell = Math.floor(seconds / CELL_SECONDS);
    const within = seconds - cell * CELL_SECONDS;
    if (cell > 0 && random(seed, cell, 0) < 0.23) return 1;
    const onset = 0.28 + 3.16 * random(seed, cell, 1);
    const t = (within - onset) / duration;
    if (t <= 0 || t >= 1.24) return 1;
    const depth = minDepth + (maxDepth - minDepth) * random(seed, cell, 2);
    const down = 0.105 + 0.095 * random(seed, cell, 3);
    const hold = 0.055 + 0.083 * random(seed, cell, 4);
    const up = 0.22 + 0.17 * random(seed, cell, 5);
    const first = depth * pulse(t, down, hold, up);
    if (random(seed, cell, 6) < 0.24) return 1 - first;
    const delay = down + hold + 0.14 + 0.11 * random(seed, cell, 7);
    const second = depth * (0.48 + 0.31 * random(seed, cell, 8)) *
      pulse(t - delay, 0.105 + 0.04 * random(seed, cell, 9), 0.057, 0.21 + 0.18 * random(seed, cell, 10));
    return (1 - first) * (1 - second);
  };
}

function replaceOne(source, from, to) {
  if (source.split(from).length !== 2) throw new Error('Signed window bloom hook changed: ' + from);
  return source.replace(from, to);
}

const PANE_SAMPLE = [
  'vec4 sampleEmitter(vec2 p, float row) {',
  '  vec2 aperture=smoothstep(vec2(-.03),vec2(.024),p)*(1.-smoothstep(vec2(.976),vec2(1.03),p));',
  '  vec2 uv=vLampRect.xy+clamp(p,vec2(.006),vec2(.994))*vLampRect.zw+vec2(0.,row);',
  '  vec4 s=texture2D(grLamp,uv);',
  '  s.a*=aperture.x*aperture.y;',
  '  return s;',
  '}',
  'vec3 emitterEnergy(vec4 sampleColor, vec3 frost) {',
  '  float luminance=dot(sampleColor.rgb,vec3(.2126,.7152,.0722));',
  '  return max(vec3(0.),sampleColor.rgb-frost)*smoothstep(.075,.22,luminance)*smoothstep(.04,.40,sampleColor.a);',
  '}',
  'vec3 emitterBlur(vec2 p, float row, vec3 frost) {',
  '  vec2 x=vec2(.060,0.),y=vec2(0.,.097);',
  '  return .25*(emitterEnergy(sampleEmitter(p+x,row),frost)+emitterEnergy(sampleEmitter(p-x,row),frost)',
  '    +emitterEnergy(sampleEmitter(p+y,row),frost)+emitterEnergy(sampleEmitter(p-y,row),frost));',
  '}',
].join('\n');

const PANE_BLOOM = [
  '  float bloomReach=(1.-grazing)*cameraEdge*(1.-smoothstep(.76,1.12,angle))*step(0.,eye.z);',
  '  if(bloomReach>.001){',
  '    vec3 spread=mix(emitterBlur(ua,grAngularOffsets[a],frost),emitterBlur(ub,grAngularOffsets[b],frost),f);',
  '    vec3 center=emitterEnergy(vec4(incident,sum),frost);',
  '    float shoulder=1.-smoothstep(.25,.62,max(max(rgb.r,rgb.g),rgb.b));',
  '    vec3 delta=spread-center;',
  '    rgb=max(vec3(0.),rgb+(.20*bloomReach*grLightGain)*(min(vec3(0.),delta)+shoulder*max(vec3(0.),delta)));',
  '  }',
].join('\n');

// Call after the host has verified the archived signed vertex and fragment bytes and
// finished any tracked-coordinate derivation. Works with the existing one-draw panes.
export function applySignedWindowBloom(T, geometry, material, wall) {
  const position = geometry.getAttribute('position');
  const pan = geometry.getAttribute('paneUV');
  const lampRect = geometry.getAttribute('lampRect');
  if (!['garage-left', 'garage-right'].includes(wall) ||
      position?.count !== 64 || pan?.count !== 64 || lampRect?.count !== 64 ||
      geometry.index?.count !== 96 || !material.uniforms?.grLightGain) {
    throw new Error('Signed window lamp layout changed');
  }
  const index = geometry.index;
  const group = [0, 1, 2, 1, 3, 2];
  const paneKeys = new Set();
  const samplers = Array.from({length: 16}, (_, pane) => {
    const offset = 4 * pane;
    if (group.some((n, i) => index.getX(6 * pane + i) !== offset + n) ||
        group.slice(0, 3).some((n, i) =>
          pan.getX(offset + n) !== i % 2 || pan.getY(offset + n) !== Number(i < 2)) ||
        pan.getX(offset + 3) !== 1 || pan.getY(offset + 3) !== 0) {
      throw new Error('Signed window pane order changed');
    }
    const key = lampRect.getX(offset) + '/' + lampRect.getY(offset);
    if (paneKeys.has(key)) throw new Error('Signed window lamp atlas slot reused');
    paneKeys.add(key);
    return makeLampFlicker(wall, 'pane/' + key);
  });

  let vertex = replaceOne(material.vertexShader, ' void main(){',
    ' attribute float paneLampGain;\n varying float grLightGain;\n void main(){\n  grLightGain=paneLampGain;');
  let fragment = replaceOne(material.fragmentShader, 'uniform float grLightGain;',
    'varying float grLightGain;');
  fragment = replaceOne(fragment, ' void main(){', PANE_SAMPLE + '\n void main(){');
  fragment = replaceOne(fragment, '   // Debug mask only', PANE_BLOOM + '\n   // Debug mask only');
  const gains = new Float32Array(64).fill(1);
  const attribute = new T.BufferAttribute(gains, 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('paneLampGain', attribute);
  material.vertexShader = vertex;
  material.fragmentShader = fragment;
  material.needsUpdate = true;

  let previous;
  function step(seconds, reducedMotion = false) {
    const time = reducedMotion || !Number.isFinite(seconds) || seconds < 0 ? 0 : seconds;
    if (time === previous) return;
    previous = time;
    let changed = false;
    for (let pane = 0; pane < samplers.length; pane++) {
      const gain = Math.fround(samplers[pane](time));
      const begin = pane * 4;
      if (gains[begin] === gain) continue;
      gains.fill(gain, begin, begin + 4);
      changed = true;
    }
    if (changed) attribute.needsUpdate = true;
  }
  return Object.freeze({step, reset: () => step(0), report: () => samplers.map((_, i) => gains[4 * i])});
}

const FIXTURE_VERTEX = [
  'attribute vec2 corner; attribute float radius; attribute vec3 emitterColor; attribute float emission;',
  'varying vec2 vCorner; varying vec3 vColor; varying float vGain;',
  'void main(){',
  '  vec4 center=modelViewMatrix*vec4(position,1.);',
  '  vec3 wallFront=normalize(modelViewMatrix[2].xyz);',
  '  float facing=dot(wallFront,normalize(-center.xyz));',
  '  vCorner=corner; vColor=emitterColor; vGain=emission*smoothstep(.20,.70,facing);',
  '  center.xy+=corner*radius*length(modelViewMatrix[0].xyz);',
  '  gl_Position=projectionMatrix*center;',
  '}',
].join('\n');

const FIXTURE_FRAGMENT = [
  'varying vec2 vCorner; varying vec3 vColor; varying float vGain;',
  'void main(){',
  '  float r2=dot(vCorner,vCorner);',
  '  if(r2>=1.||vGain<.001)discard;',
  '  float edge=1.-smoothstep(.36,1.,r2);',
  '  gl_FragColor=vec4(vColor, vGain*exp(-3.5*r2)*edge);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// Each item comes from the host's validated bulb primitive, with its stock material and
// the same source ID passed to makeLampFlicker. Meshes share one wall-local halo draw.
export function mountFixtureBloom(T, root, fixtures) {
  if (!fixtures.length) return null;
  const quad = [-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];
  const count = fixtures.length * 6;
  const centers = new Float32Array(count * 3);
  const corners = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const radii = new Float32Array(count);
  const emission = new Float32Array(count);
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const inRoot = new T.Matrix4();
  const bounds = new T.Box3();
  const center = new T.Vector3();
  const size = new T.Vector3();
  fixtures.forEach(({mesh, material}, i) => {
    if (!mesh?.isMesh || !material?.emissive?.isColor || !(material.emissiveIntensity > 0)) {
      throw new Error('Fixture bloom requires validated bulb geometry and emission');
    }
    mesh.geometry.computeBoundingBox();
    inRoot.multiplyMatrices(inverse, mesh.matrixWorld);
    bounds.copy(mesh.geometry.boundingBox).applyMatrix4(inRoot);
    bounds.getCenter(center);
    bounds.getSize(size);
    const radius = 0.92 * Math.max(size.x, size.y);
    if (!(radius > 0) || !Number.isFinite(radius)) throw new Error('Fixture bloom bulb bounds changed');
    for (let v = i * 6; v < i * 6 + 6; v++) {
      center.toArray(centers, 3 * v);
      material.emissive.toArray(colors, 3 * v);
      radii[v] = radius;
    }
    corners.set(quad, 12 * i);
  });
  const geometry = new T.BufferGeometry();
  const strength = new T.BufferAttribute(emission, 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', new T.BufferAttribute(centers, 3));
  geometry.setAttribute('corner', new T.BufferAttribute(corners, 2));
  geometry.setAttribute('emitterColor', new T.BufferAttribute(colors, 3));
  geometry.setAttribute('radius', new T.BufferAttribute(radii, 1));
  geometry.setAttribute('emission', strength);
  const material = new T.ShaderMaterial({
    vertexShader: FIXTURE_VERTEX, fragmentShader: FIXTURE_FRAGMENT,
    transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation,
    blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
  });
  const draw = new T.Mesh(geometry, material);
  draw.name = 'Warm fixture bloom';
  draw.frustumCulled = false;
  draw.visible = false;
  root.add(draw);

  let disposed = false;
  return Object.freeze({
    setGain(index, gain) {
      if (disposed || !Number.isInteger(index) || index < 0 || index >= fixtures.length) return;
      const normalized = Number.isFinite(gain) ? Math.max(0, Math.min(1, gain)) : 0;
      const alpha = Math.fround(0.15 * normalized * normalized);
      const start = index * 6;
      if (emission[start] === alpha) return;
      emission.fill(alpha, start, start + 6);
      strength.needsUpdate = true;
    },
    setVisible(visible) {
      if (!disposed) draw.visible = Boolean(visible);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      draw.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  });
}
