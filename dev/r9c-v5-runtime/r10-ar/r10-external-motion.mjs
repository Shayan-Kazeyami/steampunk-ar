const TYPES = {SCALAR: 1, VEC3: 3, VEC4: 4};
const PATH_TYPE = {translation: 'VEC3', rotation: 'VEC4', scale: 'VEC3'};
const INTERPOLATION = new Set(['LINEAR', 'STEP', 'CUBICSPLINE']);
const fail = (condition, detail) => {
  if (!condition) throw new Error('External V5 motion: ' + detail);
};
const integer = Number.isSafeInteger;
const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
  byte => byte.toString(16).padStart(2, '0')).join('');

async function fetchPinned(url, pin, signal) {
  fail(url.origin === location.origin && !url.username && !url.password, 'unexpected origin');
  const response = await fetch(url, {signal, credentials: 'same-origin', redirect: 'error'});
  fail(response.ok && response.body, 'missing ' + url.pathname);
  let bytes = 0;
  const bounded = response.body.pipeThrough(new TransformStream({
    transform(chunk, output) {
      bytes += chunk.byteLength;
      fail(bytes <= pin.bytes, 'file exceeds declared size');
      output.enqueue(chunk);
    }
  }));
  const raw = await new Response(bounded).arrayBuffer();
  signal.throwIfAborted();
  fail(raw.byteLength === pin.bytes && await digest(raw) === pin.sha256, 'unverified ' + url.pathname);
  return raw;
}

export async function readExternalMotion(base, pin, signal) {
  const directory = new URL(pin.motionDirectory, base);
  const [manifestBytes, binary] = await Promise.all([
    fetchPinned(new URL(pin.motionManifest.name, directory), pin.motionManifest, signal),
    fetchPinned(new URL(pin.motionBinary.name, directory), pin.motionBinary, signal),
  ]);
  signal.throwIfAborted();
  const manifest = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(manifestBytes));
  fail(manifest.version === 1 && manifest.geometrySHA256 === pin.sha256 &&
    manifest.sourceSHA256 === pin.motionSourceSHA256 && manifest.binary?.uri === pin.motionBinary.name &&
    manifest.binary.bytes === binary.byteLength && manifest.binary.sha256 === pin.motionBinary.sha256,
  'manifest disagrees with the pinned model and tracks');
  return {manifest, binary};
}

export function attachExternalMotion(model, payload, ownership, clipCount) {
  const {manifest, binary} = payload;
  fail(!Object.hasOwn(model, 'animations') && model.buffers.length === 1, 'model must contain geometry only');
  const {clips, tracks, targets} = manifest;
  fail(Array.isArray(clips) && clips.length === clipCount && Array.isArray(tracks) && tracks.length > 0 &&
    Array.isArray(targets), 'unexpected animation inventory');
  const parentByNode = new Map();
  model.nodes.forEach(({children = []}, parent) => children.forEach(child => parentByNode.set(child, parent)));
  const targetByNode = new Map();
  for (const target of targets) {
    const {node, sourceId, name, parent, wall} = target;
    fail(integer(node) && !targetByNode.has(node) && ownership.get(node) === wall &&
      model.nodes[node]?.extras?.sourceId === sourceId && model.nodes[node].name === name &&
      (parentByNode.get(node) ?? null) === parent, 'target does not own its pinned node');
    targetByNode.set(node, target);
  }
  const data = new DataView(binary);
  let offset = 0;
  const accessorBase = model.accessors.length, viewBase = model.bufferViews.length;
  const views = [], accessors = [], bounds = [];
  for (const [i, track] of tracks.entries()) {
    const {byteOffset, byteLength, count, componentType, type, min, max} = track;
    const width = TYPES[type];
    fail(width && componentType === 5126 && integer(count) && count > 0 && integer(byteLength) &&
      byteOffset === offset && byteLength === count * width * 4 && offset + byteLength <= binary.byteLength,
    'invalid layout for track ' + i);
    const lower = Array(width).fill(Infinity), upper = Array(width).fill(-Infinity);
    for (let k = 0; k < count; ++k) for (let d = 0; d < width; ++d) {
      const value = data.getFloat32(offset + (k * width + d) * 4, true);
      fail(Number.isFinite(value), 'non-finite track key');
      lower[d] = Math.min(lower[d], value);
      upper[d] = Math.max(upper[d], value);
    }
    if (min) fail(min.length === width && min.every((v, d) => Math.abs(v - lower[d]) < 1e-5), 'bad track minimum');
    if (max) fail(max.length === width && max.every((v, d) => Math.abs(v - upper[d]) < 1e-5), 'bad track maximum');
    bounds.push({lower});
    views.push({buffer: 1, byteOffset, byteLength});
    accessors.push({bufferView: viewBase + i, componentType, count, type,
      ...(min ? {min} : {}), ...(max ? {max} : {})});
    offset += byteLength;
  }
  fail(offset === binary.byteLength, 'unmapped trailing motion bytes');
  const names = new Set(), usedTracks = new Set(), usedNodes = new Set(), inputTracks = new Set();
  const animations = clips.map(clip => {
    fail(typeof clip.name === 'string' && clip.name && !names.has(clip.name) &&
      Array.isArray(clip.channels) && clip.channels.length > 0 &&
      Array.isArray(clip.samplers) && clip.samplers.length > 0, 'invalid clip');
    names.add(clip.name);
    const channels = new Set(), usedSamplers = new Set();
    for (const channel of clip.channels) {
      const {node, path} = channel.target ?? {};
      const {sampler} = channel;
      fail(targetByNode.has(node) && PATH_TYPE[path] && integer(sampler) &&
        clip.samplers[sampler] && !channels.has(node + ':' + path), 'invalid channel ownership');
      channels.add(node + ':' + path);
      usedNodes.add(node);
      usedSamplers.add(sampler);
      const {input, output, interpolation = 'LINEAR'} = clip.samplers[sampler];
      const a = tracks[input], b = tracks[output];
      fail(a?.type === 'SCALAR' && b?.type === PATH_TYPE[path] &&
        INTERPOLATION.has(interpolation) && b.count === a.count * (interpolation === 'CUBICSPLINE' ? 3 : 1),
      'invalid channel sampler');
      if (!inputTracks.has(input)) {
        fail(bounds[input].lower[0] >= 0, 'negative key time');
        for (let k = 1; k < a.count; ++k) {
          fail(data.getFloat32(a.byteOffset + k * 4, true) > data.getFloat32(a.byteOffset + (k - 1) * 4, true),
            'unordered key times');
        }
        inputTracks.add(input);
      }
      usedTracks.add(input);
      usedTracks.add(output);
    }
    fail(usedSamplers.size === clip.samplers.length, 'unused clip sampler');
    return {...clip, samplers: clip.samplers.map(sampler => ({...sampler,
      input: accessorBase + sampler.input, output: accessorBase + sampler.output}))};
  });
  fail(usedTracks.size === tracks.length && usedNodes.size === targets.length, 'unbound motion data');
  return {
    json: {...model, buffers: [...model.buffers, {byteLength: binary.byteLength}],
      bufferViews: [...model.bufferViews, ...views], accessors: [...model.accessors, ...accessors], animations},
    binary,
  };
}
