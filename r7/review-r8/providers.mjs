import {createExteriorReview} from './r7-exterior-draft-review.mjs';
import {createBorderReview} from './r7-border-review.mjs';
import {createDepthReview} from './depth/staged-depth-review.mjs';
import {createMaterialReview} from './r7-material-review.mjs';
import {createFXReview} from './create-fx-review.mjs';
export const reviewProviders=[
 {label:'Border and inner fill',create:createBorderReview},
 {label:'Exterior holdout draft',create:ctx=>createExteriorReview({...ctx,diagnostic:true})},
 {label:'Staged depth',create:createDepthReview},
 {label:'Material proposals',create:createMaterialReview},
 {label:'Effects',create:createFXReview}
];
