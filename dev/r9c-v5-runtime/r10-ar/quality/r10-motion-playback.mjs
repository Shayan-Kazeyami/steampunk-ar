import {continueClip} from '../../r5/continuity.mjs';

const signed = {"driveway":{"DW | Signed n14 stock idle sweep at 24 fps":{"owner":"n18820","track":"mobile_10_INNER_RING_V2_-_Optimized046.quaternion","seconds":10.399999618530273,"pingPong":true,"speed":1}},"garage-left":{"V15 signed motion | garage-left | GLeft gear 12 Inner Ring":{"owner":"n3945","track":"GLeft_gear_12_Inner_Ring.quaternion","seconds":13.199999809265137,"pingPong":false,"speed":0.8},"V15 signed motion | garage-left | GLeft gear 13 Inner Ring":{"owner":"n3946","track":"GLeft_gear_13_Inner_Ring.quaternion","seconds":11.466666221618652,"pingPong":false,"speed":0.8},"V15 signed motion | garage-left | GLeft gear 01 Spoked":{"owner":"n3934","track":"GLeft_gear_01_Spoked.quaternion","seconds":15.600000381469727,"pingPong":false,"speed":0.8}},"left-side":{"V15 restored bounded motion | left-side | LS n0003 | 05 STEAM P":{"owner":"n5130","track":"LS_n0003_|_05_STEAM_PARKS_02006.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 restored bounded motion | left-side | LS n0013 | 05 STEAM P":{"owner":"n5137","track":"LS_n0013_|_05_STEAM_PARKS_02016.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 restored bounded motion | left-side | LS n0023 | 10 INNER R":{"owner":"n5142","track":"LS_n0023_|_10_INNER_RING_V2_-_Optimized007.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 signed motion | left-side | LS n0025 | 10 INNER RING V2 - O":{"owner":"n5143","track":"LS_n0025_|_10_INNER_RING_V2_-_Optimized009.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 restored bounded motion | left-side | LS n0034 | 10 INNER R":{"owner":"n5149","track":"LS_n0034_|_10_INNER_RING_V2_-_Optimized018.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 signed motion | left-side | LS n6047 i0002 | 05 STEAM PARKS":{"owner":"n11129","track":"LS_n6047_i0002_|_05_STEAM_PARKS_02014.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1},"V15 signed motion | left-side | LS n0027 | 10 INNER RING V2 - O":{"owner":"n5145","track":"LS_n0027_|_10_INNER_RING_V2_-_Optimized011.quaternion","seconds":2.5333333015441895,"pingPong":true,"speed":1}}};

export function resolveMotionPlayback(T,gltf,wall,rawClip) {
  const rule = signed[wall]?.[rawClip.name];
  if (rule) {
    const matching = gltf.parser.json.animations.filter(row => row.name === rawClip.name);
    const definition = matching[0];
    const target = definition?.channels[0]?.target;
    const track = rawClip.tracks[0];
    const admitted = matching.length === 1 && definition.channels.length === 1 &&
      target?.path === 'rotation' && gltf.parser.json.nodes[target.node]?.extras?.sourceId === rule.owner &&
      rawClip.tracks.length === 1 && track instanceof T.QuaternionKeyframeTrack &&
      track.name === rule.track && Math.abs(rawClip.duration-rule.seconds) <= 1e-7;
    if (admitted && rule.pingPong) {
      return {clip:rawClip,repeat:true,loop:T.LoopPingPong,timeScale:1,method:'authored-ping-pong',tailSeconds:0};
    }
    const continued = continueClip(T,rawClip);
    return {...continued,loop:continued.repeat?T.LoopRepeat:T.LoopOnce,timeScale:admitted?rule.speed:1};
  }
  const continued = continueClip(T,rawClip);
  return {...continued,loop:continued.repeat?T.LoopRepeat:T.LoopOnce,timeScale:1};
}
