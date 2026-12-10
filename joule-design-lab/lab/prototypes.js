// The list of prototypes the Lab knows about.
// To add one: create prototypes/<id>/index.html and add an entry here.
export const PROTOTYPES = [
  {
    id: '01-minimal', n: 1, gen: 1, name: 'Pure Minimalism', inspiration: 'Apple',
    summary: 'White space, large type, rounded containers and very little motion. Each section makes one point.',
    keywords: ['Quiet', 'White', 'Rounded', 'Restrained'],
    swatch: 'linear-gradient(160deg,#ffffff 0%,#f1f5f5 60%,#dfeced 100%)', ink: '#0D1315',
  },
  {
    id: '02-digital', n: 2, gen: 1, name: 'Digital Experience', inspiration: 'Lusion',
    summary: 'A live particle field that follows the cursor. Includes a custom cursor, a pinned chapter sequence, transitions between sections and optional sound.',
    keywords: ['Immersive', 'Fluid', 'Interactive', 'Sound'],
    swatch: 'radial-gradient(circle at 30% 30%,#62AEB3 0%,#123B48 45%,#0D1315 100%)', ink: '#EDF4F4',
  },
  {
    id: '03-ecosystem', n: 3, gen: 1, name: 'Energy Ecosystem', inspiration: 'SPAN · Base Power',
    summary: 'Built around a live energy map of a modelled home. Includes a 24-hour chart you can scrub, an outage switch, a backup estimator and a system explorer.',
    keywords: ['Data', 'Flows', 'Dimensional', 'Explainer'],
    swatch: 'linear-gradient(135deg,#EDF4F4 0%,#cfe5e6 50%,#307C82 100%)', ink: '#123B48',
  },
  {
    id: '04-luxury', n: 4, gen: 1, name: 'Luxury Technology', inspiration: 'Bang & Olufsen',
    summary: 'Energy shown as designed objects. Serif type, one-word sections and very little copy. You can turn a concept object and choose its finish.',
    keywords: ['Object', 'Serif', 'Material', 'Editorial'],
    swatch: 'linear-gradient(180deg,#F3F1EC 0%,#e6e1d8 55%,#1b2326 100%)', ink: '#1b2326',
  },
  {
    id: '05-scientific', n: 5, gen: 1, name: 'Scientific Precision', inspiration: 'Physics & engineering',
    summary: 'Working instruments: the sun’s position right now, a solar-cell curve, a panel tilt study and energy units, set on a technical grid.',
    keywords: ['Instruments', 'Mono', 'Grid', 'Credible'],
    swatch: 'repeating-linear-gradient(0deg,#f7fafa 0 23px,#dfe9ea 23px 24px),repeating-linear-gradient(90deg,#f7fafa 0 23px,#dfe9ea 23px 24px)', ink: '#123B48',
  },
  {
    id: '06-everyday', n: 6, gen: 1, name: 'Everyday Energy', inspiration: 'Human-centred',
    summary: 'Warm neutral colours and an illustrated house that changes through a day in the life of a home. Plain-language answers and a rough estimate tool.',
    keywords: ['Warm', 'Homes', 'Friendly', 'Practical'],
    swatch: 'linear-gradient(160deg,#F6F1EA 0%,#EADFD0 60%,#62AEB3 100%)', ink: '#3a2f26',
  },
  {
    id: '07-experimental', n: 7, gen: 1, name: 'Experimental', inspiration: 'Unconventional',
    summary: 'Scrolling moves you sideways through one day, from sunrise to midnight. You navigate by dragging the sun across a dial.',
    keywords: ['Horizontal', 'Sun dial', 'Time', 'Risky'],
    swatch: 'linear-gradient(90deg,#f6d9b8 0%,#bfe0e4 35%,#62AEB3 60%,#123B48 85%,#0D1315 100%)', ink: '#0D1315',
  },
  {
    id: '08-free', n: 8, gen: 1, name: 'One Joule', inspiration: 'Complete creative freedom',
    summary: 'The whole site is a single line that draws itself as you scroll. It follows one joule of energy from the sun to a lamp in someone’s home.',
    keywords: ['Line', 'Story', 'Journey', 'Physics'],
    swatch: 'linear-gradient(180deg,#ffffff 0%,#ffffff 48%,#307C82 49%,#307C82 51%,#ffffff 52%)', ink: '#0D1315',
  },

  // ---------- Generation 2 ----------
  {
    id: '09-pure', n: 9, gen: 2, name: 'Pure Joule', inspiration: 'The benchmark',
    summary: 'The jewel and wordmark fill the opening frame, then glide up into the navigation bar as you scroll. A single home image opens to full width.',
    keywords: ['Brand handoff', 'White', 'Calm', 'Benchmark'],
    swatch: 'radial-gradient(circle at 50% 42%,#ffffff 0%,#f3f7f7 45%,#dbeaeb 100%)', ink: '#0D1315',
  },
  {
    id: '10-solar', n: 10, gen: 2, name: 'Solar Journey', inspiration: 'Light through a day',
    summary: 'The sun rises from behind the lockup and crosses the empty side of the page toward sunset. The sky, text tone and every shadow follow it.',
    keywords: ['Sun path', 'Atmosphere', 'Shadows', 'Warm'],
    swatch: 'linear-gradient(180deg,#C4DEEC 0%,#F8EFE0 45%,#F2B58A 72%,#22304C 100%)', ink: '#0D1315',
  },
  {
    id: '11-motion', n: 11, gen: 2, name: 'Energy in Motion', inspiration: 'A flowing ribbon',
    summary: 'One translucent aqua ribbon leaves the jewel and flows through the gaps between sections, twisting and pulsing, never over text.',
    keywords: ['Ribbon', 'Flow', 'Aqua', 'Continuous'],
    swatch: 'linear-gradient(135deg,#F8FAFA 0%,#F8FAFA 40%,#62AEB3 52%,#307C82 58%,#F8FAFA 70%)', ink: '#0D1315',
  },
  {
    id: '12-one', n: 12, gen: 2, name: 'One Joule', inspiration: 'Prototype 8, compact',
    summary: 'A single glowing packet waits in the margin and leaves it to power each section’s object: the sun, the panel, the battery, a lamp. Links to the full story.',
    keywords: ['Packet', 'Story', 'Light up', 'Playful'],
    swatch: 'radial-gradient(circle at 78% 50%,#FFE7B8 0%,#FFD58A 6%,#FAF8F4 18%,#FAF8F4 100%)', ink: '#0D1315',
  },
  {
    id: '13-warm', n: 13, gen: 2, name: 'Warm Minimalism', inspiration: 'Residential, golden hour',
    summary: 'Linen tones, arched windows and a slow horizontal walk through the rooms of a concept home.',
    keywords: ['Arches', 'Linen', 'Rooms', 'Soft'],
    swatch: 'linear-gradient(160deg,#F6F1EA 0%,#EDE5DA 55%,#C98A5B 100%)', ink: '#1E1B18',
  },
  {
    id: '14-product', n: 14, gen: 2, name: 'Product First', inspiration: 'Studio product pages',
    summary: 'The concept kit fills the opening frame. A pinned anatomy view explains the design with callouts. Every product is labelled as a concept.',
    keywords: ['Studio', 'Object', 'Callouts', 'Concept'],
    swatch: 'radial-gradient(circle at 50% 60%,#ffffff 0%,#E9ECEC 60%,#CDD3D3 100%)', ink: '#0D1315',
  },
  {
    id: '15-canvas', n: 15, gen: 2, name: 'Living Canvas', inspiration: 'Windows into spaces',
    summary: 'Full-window scenes with depth that follows the cursor or phone tilt. Each next scene opens through a growing window.',
    keywords: ['Depth', 'Windows', 'Immersive', 'Scenes'],
    swatch: 'linear-gradient(180deg,#F2C892 0%,#D9A877 40%,#3B4A52 100%)', ink: '#ffffff',
  },
  {
    id: '16-free', n: 16, gen: 2, name: 'Be the Sun', inspiration: 'Creative freedom',
    summary: 'The opening frame is a live solar panel under glass. Your cursor is the sun: it glints on the glass and sends current down the cells it lights.',
    keywords: ['Shader', 'Play', 'Glass', 'Unexpected'],
    swatch: 'radial-gradient(circle at 65% 35%,#FFF4DC 0%,#E9B872 4%,#1A2630 16%,#060A0D 100%)', ink: '#F2F7F7',
  },
  {
    id: '17-flagship', n: 17, gen: 3, name: 'Flagship', inspiration: 'One hero product',
    summary: 'Apple-style: the Joule lockup glides into the nav, then Joule Panel owns the first screen. The lineup follows as large tiles, then the whole home and a one-button estimate.',
    keywords: ['Flagship', 'Handoff', 'Tiles', 'Clean'],
    swatch: 'linear-gradient(180deg,#F5F6F6 0%,#F5F6F6 58%,#1a1d20 58%,#2a2d31 100%)', ink: '#0D1315',
  },
  {
    id: '18-lineup', n: 18, gen: 3, name: 'Lineup', inspiration: 'The whole family at once',
    summary: 'All five products stand on one shelf in the first screen, each a link. Below, one row per product with three key facts, then three starting bundles.',
    keywords: ['Shelf', 'Family', 'Rows', 'Bundles'],
    swatch: 'linear-gradient(180deg,#F7F7F5 0%,#F7F7F5 70%,#d9d9d4 70%,#F7F7F5 72%)', ink: '#0D1315',
  },
  {
    id: '19-home', n: 19, gen: 3, name: 'Warm Home', inspiration: 'Products where they live',
    summary: 'The hero is a sunlit living room. Pulsing points name the battery, Hub and lamp in it. The lockup sits on its own porcelain card, so it never fights the image.',
    keywords: ['Warm', 'Room', 'Hotspots', 'Places'],
    swatch: 'linear-gradient(135deg,#d8c3a5 0%,#a98158 60%,#F6F2EC 60%)', ink: '#0D1315',
  },
  {
    id: '20-store', n: 20, gen: 3, name: 'Store', inspiration: 'Prototype 14, as a shop',
    summary: 'A shop-like homepage from the Product First direction: hero product with Order, family filters, product cards (the lamp card turns), and bundles.',
    keywords: ['Shop', 'Filters', 'Cards', 'Turntable'],
    swatch: 'radial-gradient(circle at 68% 45%,#cfe5e6 0 24%,#F3F4F4 25%)', ink: '#0D1315',
  },
  {
    id: '21-system', n: 21, gen: 3, name: 'System', inspiration: 'The ecosystem',
    summary: 'Starts with the kit, then one diagram: the Hub at the centre, energy flowing along the links to every product. Hover a product to trace its connection.',
    keywords: ['Ecosystem', 'Hub', 'Flow', 'Diagram'],
    swatch: 'radial-gradient(circle at 50% 50%,#ffffff 0 12%,#62AEB3 12.5% 13.5%,#F4F7F7 14%)', ink: '#0D1315',
  },
  {
    id: '22-night', n: 22, gen: 3, name: 'Night Studio', inspiration: 'Cinematic, dark',
    summary: 'Always dark. Joule Panel in a dark studio with a soft light that follows your cursor; products lit like jewellery on dark tiles that glow where you point.',
    keywords: ['Dark', 'Cinematic', 'Spotlight', 'Premium'],
    swatch: 'radial-gradient(circle at 70% 40%,#2a2f33 0%,#0A0C0D 60%)', ink: '#EDF4F4',
  },
  {
    id: '23-blocks', n: 23, gen: 3, name: 'Color Blocks', inspiration: 'Bold, modern bento',
    summary: 'A big lockup, then a bento of brand colours: every block is one product and a link. A band of three numbers, then the kit.',
    keywords: ['Bento', 'Colour', 'Bold', 'Modern'],
    swatch: 'linear-gradient(90deg,#123B48 0 50%,#307C82 50% 75%,#62AEB3 75%)', ink: '#EDF4F4',
  },
  {
    id: '24-day', n: 24, gen: 3, name: 'A Day', inspiration: 'Morning to night',
    summary: 'One day with Joule: the panel wakes, the battery fills, the lamp comes on, the Hub keeps watch. Normal scrolling; the page colour follows the hour.',
    keywords: ['Story', 'Day', 'Warm', 'Products'],
    swatch: 'linear-gradient(180deg,#F6EEDF 0%,#EEF4F4 40%,#F2E5D6 70%,#DCE3E6 100%)', ink: '#0D1315',
  },
];

export const GENERATIONS = [[1, 'Generation 1'], [2, 'Generation 2'], [3, 'Generation 3']];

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

// Generation 2 criteria. Keys are new so old exports stay valid ('glide' is the inertial-scroll
// rating; the original 'scroll' key is unchanged). Shown for every prototype so both
// generations can be compared on the same terms; all start blank.
export const ASPECTS_G2 = [
  ['brandProm', 'Brand prominence'],
  ['heroSimple', 'Hero simplicity'],
  ['artIdentity', 'Artistic identity'],
  ['artQuality', 'Artwork quality'],
  ['copy', 'Copywriting'],
  ['passive', 'Passive interactivity'],
  ['glide', 'Inertial scrolling'],
  ['coherence', 'Overall visual coherence'],
];
export const ALL_ASPECTS = [...ASPECTS, ...ASPECTS_G2];
