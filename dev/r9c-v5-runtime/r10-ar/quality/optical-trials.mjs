import {applySignedWindowBloom} from './r10-lamp-flicker-bloom.mjs';
import {GR_GLARE_SOURCE,deriveGarageRightPaneBalanceFragment} from './garage-right-glare-ab.mjs';
import {deriveGarageRightGrazingV2Fragment} from './garage-right-grazing-v2-ab.mjs';
import {R10_PIN} from '../r10-asset-pin.mjs';

export function opticalTrialEnabled(name,defaultEnabled=false) {
 const value = new URLSearchParams(globalThis.location?.search).get(name);
 return value === null ? defaultEnabled : value === '1';
}

export function configureSignedPaneTrials(T,geometry,material,wall,verifiedModelSHA,{cameraOff=false}={}) {
 if (verifiedModelSHA !== R10_PIN.sha256) {
  return {bloom:null,report:()=>({bloom:false,gains:null,glare:false,grazing:false,ownerWitness:false})};
 }
 const bloom = opticalTrialEnabled('lampBloom',cameraOff) ? applySignedWindowBloom(T,geometry,material,wall) : null;
 const grazing = wall === 'garage-right' && opticalTrialEnabled('garageRightGrazingV2',true);
 const glare = wall === 'garage-right' && (grazing || opticalTrialEnabled('garageRightGlare'));
 const ownerWitness = false;
 if (glare) {
  material.fragmentShader = deriveGarageRightPaneBalanceFragment(material.fragmentShader);
  material.uniforms.grPaneKnee = {value:GR_GLARE_SOURCE.defaultPane.knee};
  material.uniforms.grPaneShoulder = {value:GR_GLARE_SOURCE.defaultPane.shoulder};
  material.uniforms.grPaneGrazingWarmth = {value:.75};
  material.needsUpdate = true;
 }
 if (grazing) {
  material.fragmentShader = deriveGarageRightGrazingV2Fragment(material.fragmentShader);
  material.uniforms.grPaneRecessStrength = {value:.90};
 }
 return {bloom,report:() => ({bloom:!!bloom,gains:bloom?.report()??null,glare,grazing,ownerWitness})};
}
