import { catalog } from './catalog';
import ohemaaDarkWash from '../assets/images/waitlist/2-Edit.webp';
import ohemaaStudio from '../assets/images/waitlist/IMG_4395-Edit.webp';
import ohemaaMovement from '../assets/images/waitlist/IMG_4448-Edit.webp';
import agyeiwaaStudio from '../assets/images/waitlist/IMG_4525-Edit.webp';
import agyeiwaaSidePanel from '../assets/images/waitlist/3-Edit.webp';
import sideInsertStudio from '../assets/images/waitlist/IMG_4562-Edit.webp';

const baseProducts = [
  // Prices and sizing are temporary placeholders pending client confirmation.
  // Photos: studio shoot. More angles will be added when products move to Sanity.
  {
    id: 'ohemaa',
    slug: 'ohemaa-wide-leg-jean',
    designName: 'Ohemaa',
    name: 'Ohemaa Wide Leg Jean',
    subtitle: 'Kente Hem',
    category: 'Jeans',
    collection: 'heritage-denim-edition',
    images: [ohemaaStudio, ohemaaMovement, ohemaaDarkWash],
    colors: ['Light Blue'],
    description:
      'Light-blue wide-leg denim finished with a vibrant Kente hem. A confident meeting of contemporary silhouette and Ghanaian heritage.',
    story:
      'A celebration of elegance, reimagined. Ohemaa brings together a structured wide-leg silhouette and a distinctive Kente finish at the hem, creating a statement that feels familiar, refined and unexpected.',
    featured: true,
    isNew: true,
  },

  {
    id: 'agyeiwaa',
    slug: 'agyeiwaa-wide-leg-jean',
    designName: 'Agyeiwaa',
    name: 'Agyeiwaa Wide Leg Jean',
    subtitle: 'Side & Pocket Accent',
    category: 'Jeans',
    collection: 'heritage-denim-edition',
    images: [agyeiwaaStudio, agyeiwaaSidePanel],
    colors: ['Black'],
    description:
      'A refined wide-leg jean with a distinctive African textile accent through the side and pocket. Minimal in mood, distinctive in detail.',
    story:
      'Where the detail makes the difference. Agyeiwaa uses African textile detailing through the side and pocket to create a refined visual rhythm without overwhelming the silhouette.',
    featured: true,
    isNew: true,
  },

  {
    id: 'ss26-design-3',
    slug: 'african-print-side-insert-wide-leg-jean',
    designName: null,
    name: 'African Print Side-Insert Wide Leg Jean',
    subtitle: 'SS26 Design',
    category: 'Jeans',
    collection: 'heritage-denim-edition',
    images: [sideInsertStudio],
    colors: ['Indigo'],
    description:
      'Wide-leg denim with an integrated African-print side insert.',
    story:
      'An additional SS26 design currently awaiting its final IRIS design name and product story.',
    featured: true,
    isNew: true,
  },
];

// Price, sizes and stock come from the shared catalog the payment server checks against.
export const products = baseProducts.map((product) => {
  const { price, sizes, inStock } = catalog[product.slug];
  return { ...product, price, sizes, inStock };
});
