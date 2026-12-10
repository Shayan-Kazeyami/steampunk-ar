import {applySignedWindowBloom} from './r10-lamp-flicker-bloom.mjs';
import {GR_GLARE_SOURCE,deriveGarageRightPaneBalanceFragment} from './garage-right-glare-ab.mjs';
import {deriveGarageRightGrazingV2Fragment} from './garage-right-grazing-v2-ab.mjs';
import {R10_PIN} from '../r10-asset-pin.mjs?v=r12-assets';

export const registeredLampBloom = true;

export function configureSignedPaneTrials(T,geometry,material,wall,verifiedModelSHA,{cameraOff=false}={}) {
 if (verifiedModelSHA !== R10_PIN.sha256) {
  return {bloom:null,report:()=>({bloom:false,gains:null,glare:false,grazing:false,ownerWitness:false})};
 }
 const bloom = (cameraOff||registeredLampBloom) ? applySignedWindowBloom(T,geometry,material,wall) : null;
 const grazing = wall === 'garage-right';
 const glare = grazing;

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
 return {bloom,report:() => ({bloom:!!bloom,gains:bloom?.report()??null,glare,grazing,ownerWitness:false})};
}
