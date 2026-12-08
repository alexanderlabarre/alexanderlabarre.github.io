// The list of prototypes the Lab knows about.
// To add one: create prototypes/<id>/index.html and add an entry here.
export const PROTOTYPES = [
  {
    id: '01-minimal', n: 1, name: 'Pure Minimalism', inspiration: 'Apple',
    summary: 'White space, large type, rounded containers and very little motion. Each section makes one point.',
    keywords: ['Quiet', 'White', 'Rounded', 'Restrained'],
    swatch: 'linear-gradient(160deg,#ffffff 0%,#f1f5f5 60%,#dfeced 100%)', ink: '#0D1315',
  },
  {
    id: '02-digital', n: 2, name: 'Digital Experience', inspiration: 'Lusion',
    summary: 'A live particle field that follows the cursor. Includes a custom cursor, a pinned chapter sequence, transitions between sections and optional sound.',
    keywords: ['Immersive', 'Fluid', 'Interactive', 'Sound'],
    swatch: 'radial-gradient(circle at 30% 30%,#62AEB3 0%,#123B48 45%,#0D1315 100%)', ink: '#EDF4F4',
  },
  {
    id: '03-ecosystem', n: 3, name: 'Energy Ecosystem', inspiration: 'SPAN · Base Power',
    summary: 'Built around a live energy map of a modelled home. Includes a 24-hour chart you can scrub, an outage switch, a backup estimator and a system explorer.',
    keywords: ['Data', 'Flows', 'Dimensional', 'Explainer'],
    swatch: 'linear-gradient(135deg,#EDF4F4 0%,#cfe5e6 50%,#307C82 100%)', ink: '#123B48',
  },
  {
    id: '04-luxury', n: 4, name: 'Luxury Technology', inspiration: 'Bang & Olufsen',
    summary: 'Energy shown as designed objects. Serif type, one-word sections and very little copy. You can turn a concept object and choose its finish.',
    keywords: ['Object', 'Serif', 'Material', 'Editorial'],
    swatch: 'linear-gradient(180deg,#F3F1EC 0%,#e6e1d8 55%,#1b2326 100%)', ink: '#1b2326',
  },
  {
    id: '05-scientific', n: 5, name: 'Scientific Precision', inspiration: 'Physics & engineering',
    summary: 'Working instruments: the sun’s position right now, a solar-cell curve, a panel tilt study and energy units, set on a technical grid.',
    keywords: ['Instruments', 'Mono', 'Grid', 'Credible'],
    swatch: 'repeating-linear-gradient(0deg,#f7fafa 0 23px,#dfe9ea 23px 24px),repeating-linear-gradient(90deg,#f7fafa 0 23px,#dfe9ea 23px 24px)', ink: '#123B48',
  },
  {
    id: '06-everyday', n: 6, name: 'Everyday Energy', inspiration: 'Human-centred',
    summary: 'Warm neutral colours and an illustrated house that changes through a day in the life of a home. Plain-language answers and a rough estimate tool.',
    keywords: ['Warm', 'Homes', 'Friendly', 'Practical'],
    swatch: 'linear-gradient(160deg,#F6F1EA 0%,#EADFD0 60%,#62AEB3 100%)', ink: '#3a2f26',
  },
  {
    id: '07-experimental', n: 7, name: 'Experimental', inspiration: 'Unconventional',
    summary: 'Scrolling moves you sideways through one day, from sunrise to midnight. You navigate by dragging the sun across a dial.',
    keywords: ['Horizontal', 'Sun dial', 'Time', 'Risky'],
    swatch: 'linear-gradient(90deg,#f6d9b8 0%,#bfe0e4 35%,#62AEB3 60%,#123B48 85%,#0D1315 100%)', ink: '#0D1315',
  },
  {
    id: '08-free', n: 8, name: 'One Joule', inspiration: 'Complete creative freedom',
    summary: 'The whole site is a single line that draws itself as you scroll. It follows one joule of energy from the sun to a lamp in someone’s home.',
    keywords: ['Line', 'Story', 'Journey', 'Physics'],
    swatch: 'linear-gradient(180deg,#ffffff 0%,#ffffff 48%,#307C82 49%,#307C82 51%,#ffffff 52%)', ink: '#0D1315',
  },
];

// Aspects the user can rate (1–5) for each prototype.
export const ASPECTS = [
  ['first', 'First impression'],
  ['hero', 'Hero composition'],
  ['nav', 'Navigation'],
  ['type', 'Typography'],
  ['layout', 'Layout & spacing'],
  ['scroll', 'Scrolling'],
  ['reveals', 'Content reveals'],
  ['interact', 'Interactive elements'],
  ['brand', 'Brand presentation'],
  ['mobile', 'Mobile experience'],
];
