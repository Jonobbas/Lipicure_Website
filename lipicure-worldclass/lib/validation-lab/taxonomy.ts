// LipiCure research taxonomy (handoff §8). Shown to respondents ONLY after their unaided answers are locked.
// The same list is the code frame for candidate evidence codes on unaided text. Candidate codes are
// suggestions for founder review — never final analysis.

export const TAXONOMY = [
  'Raw-material variability',
  'Species and source traceability',
  'Seasonal variability',
  'Cold-chain and storage conditions',
  'Oxidation during processing, packaging or distribution',
  'Peroxide value',
  'Anisidine value',
  'TOTOX',
  'EPA/DHA content and recovery',
  'Yield and process losses',
  'Contaminant testing',
  'Heavy metals and other impurities',
  'Odour and sensory quality',
  'Purification and concentration',
  'Batch consistency',
  'Analytical capability and turnaround',
  'Regulatory acceptance',
  'Supplier qualification',
  'Formulation compatibility',
  'Packaging and shelf stability',
  'Minimum-order quantities',
  'Price and supply continuity',
  'Scale-up constraints',
  'Current workaround burden',
  'Adoption and switching barriers',
  'Other',
] as const;
export type Category = (typeof TAXONOMY)[number];
export const isCategory = (v: unknown): v is Category => typeof v === 'string' && (TAXONOMY as readonly string[]).includes(v);

// Deterministic candidate-code rules over normalised (lower-case, punctuation-stripped) text.
export const CODE_RULES: [Category, RegExp][] = [
  ['Raw-material variability', /raw material|raw-material|fish quality|catch quality|freshness|incoming (fish|oil|material)|variable (raw|fish|catch)/],
  ['Species and source traceability', /species|traceab|origin|source (fish|documentation)|sardine|mackerel|anchov|tuna|chain of custody|authentic/],
  ['Seasonal variability', /season|monsoon|fishing ban|closed season|lean period|catch varies/],
  ['Cold-chain and storage conditions', /cold.?chain|refrigerat|freez|ice|temperature abuse|storage|warehouse|chilled/],
  ['Oxidation during processing, packaging or distribution', /oxidi[sz]|oxidation|rancid|rancidity|go(es|ing)? off/],
  ['Peroxide value', /peroxide|\bpv\b/],
  ['Anisidine value', /anisidine|\bav\b|\bp ?av\b/],
  ['TOTOX', /totox|total oxidation/],
  ['EPA/DHA content and recovery', /\bepa\b|\bdha\b|omega.?3 (content|level|concentration)|recovery/],
  ['Yield and process losses', /yield|loss(es)? (in|during) process|process loss|recovery rate|wastage/],
  ['Contaminant testing', /contamina|dioxin|\bpcbs?\b|pesticide|microb|histamine|residue/],
  ['Heavy metals and other impurities', /heavy metal|mercury|\blead\b(?! ?time)|cadmium|arsenic|impurit/],
  ['Odour and sensory quality', /odou?r|smell|fishy|taste|sensory|aftertaste|burp/],
  ['Purification and concentration', /purif|concentrat|distil|deodori[sz]|refin|winteri[sz]|ethyl ester|re.?esterif/],
  ['Batch consistency', /batch.to.batch|inconsisten|consisten|variab|repeatab|lot to lot|out of spec/],
  ['Analytical capability and turnaround', /lab(oratory)? (capacity|turnaround|access)|turnaround|testing (delay|time|capacity)|no (in.?house )?lab|analysis (time|delay)/],
  ['Regulatory acceptance', /fssai|regulat|approval|licen[cs]|compliance|export (rule|requirement)|label claim/],
  ['Supplier qualification', /supplier (qualif|audit|approval|onboard)|qualif(y|ication)|vendor approval|audit/],
  ['Formulation compatibility', /formulat|emulsi|encapsul|softgel|compatib|blend(ing)? issue|stability in (product|matrix)/],
  ['Packaging and shelf stability', /packag|shelf.?life|shelf stability|nitrogen flush|headspace|expiry/],
  ['Minimum-order quantities', /\bmoq\b|minimum order|small (quantity|volume|lot)s?|order size/],
  ['Price and supply continuity', /price|cost|expensive|supply (risk|shortage|continuity|disruption)|shortage|lead time|availability/],
  ['Scale-up constraints', /scale.?up|pilot (plant|scale)|commercial scale|capacity (limit|constraint)/],
  ['Current workaround burden', /workaround|work around|extra (test|step)|manual(ly)?|re.?test|rework/],
  ['Adoption and switching barriers', /switch(ing)? (cost|supplier)|reluctan|risk aversion|change supplier|adoption/],
];
