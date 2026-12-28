// Built-in catalog, used when Sanity is not connected yet or cannot be reached.
// Once Sanity is live, products, prices, colours and prints are edited there instead.
// No image imports here: this file also runs on the payment server. Images are referred
// to by key and resolved to real files in src/data/products.js.
// Prices are temporary placeholders pending client confirmation.

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const LEAD_TIME = 'Ready in 1–2 weeks';
const ALL_DENIMS = ['light-wash', 'mid-blue', 'dark-indigo', 'black'];
const ALL_PRINTS = ['kente', 'zigzag-ankara'];

export const fallbackCatalog = {
  collections: [
    {
      slug: 'heritage-denim-edition',
      title: 'Heritage Denim Edition',
      season: 'SS26',
      description: 'The Heritage Denim Edition is where IRIS begins. Contemporary women’s denim meets the visual language of African textiles through thoughtful details, wide-leg silhouettes and considered craftsmanship.',
      image: 'ohemaaStudio',
      featured: true,
    },
  ],
  denimColours: [
    { id: 'light-wash', name: 'Light Wash', hex: '#b9cadc', available: true },
    { id: 'mid-blue', name: 'Mid Blue', hex: '#6f8db3', available: true },
    { id: 'dark-indigo', name: 'Dark Indigo', hex: '#2b3956', available: true },
    { id: 'black', name: 'Black', hex: '#1d1d1f', available: true },
  ],
  ankaraPrints: [
    { id: 'kente', name: 'Kente', image: 'swatchKente', available: true },
    { id: 'zigzag-ankara', name: 'Zigzag Ankara', image: 'swatchZigzag', available: true },
  ],
  products: [
    {
      id: 'ohemaa',
      slug: 'ohemaa-wide-leg-jean',
      name: 'Ohemaa Wide Leg Jean',
      subtitle: 'Kente Hem',
      collection: 'heritage-denim-edition',
      description: 'Wide-leg denim finished with a vibrant Ankara hem. A confident meeting of contemporary silhouette and Ghanaian heritage.',
      story: 'A celebration of elegance, reimagined. Ohemaa brings together a structured wide-leg silhouette and a distinctive Kente finish at the hem, creating a statement that feels familiar, refined and unexpected.',
      price: 750,
      sizes: SIZES,
      photos: [
        { image: 'ohemaaStudio', alt: 'Model in light-blue wide-leg jeans with a Kente hem' },
        { image: 'ohemaaMovement', alt: 'Model mid-step in mid-blue jeans with a Kente hem' },
        { image: 'ohemaaDarkWash', alt: 'Model beside a rail wearing dark-wash jeans with a Kente hem' },
      ],
      featured: true,
      isNew: true,
      sortOrder: 1,
      sellingMode: 'preorder',
      leadTime: LEAD_TIME,
      photoNote: 'Shown in Light Wash with Kente. Yours is made in the denim and print you choose.',
      denimOptions: ALL_DENIMS,
      printOptions: ALL_PRINTS,
      allowCustomRequests: true,
      readyPieces: [],
    },
    {
      id: 'agyeiwaa',
      slug: 'agyeiwaa-wide-leg-jean',
      name: 'Agyeiwaa Wide Leg Jean',
      subtitle: 'Side & Pocket Accent',
      collection: 'heritage-denim-edition',
      description: 'A refined wide-leg jean with a distinctive African textile accent through the side and pocket. Minimal in mood, distinctive in detail.',
      story: 'Where the detail makes the difference. Agyeiwaa uses African textile detailing through the side and pocket to create a refined visual rhythm without overwhelming the silhouette.',
      price: 750,
      sizes: SIZES,
      photos: [
        { image: 'agyeiwaaStudio', alt: 'Model in black wide-leg jeans with an Ankara side stripe and pocket' },
        { image: 'agyeiwaaSidePanel', alt: 'Model in black wide-leg jeans with a Kente side panel' },
      ],
      featured: true,
      isNew: true,
      sortOrder: 2,
      sellingMode: 'preorder',
      leadTime: LEAD_TIME,
      photoNote: 'Shown in Black with Zigzag Ankara. Yours is made in the denim and print you choose.',
      denimOptions: ALL_DENIMS,
      printOptions: ALL_PRINTS,
      allowCustomRequests: true,
      readyPieces: [],
    },
    {
      id: 'side-insert',
      slug: 'african-print-side-insert-wide-leg-jean',
      name: 'African Print Side-Insert Wide Leg Jean',
      subtitle: 'SS26 Design',
      collection: 'heritage-denim-edition',
      description: 'Wide-leg denim with an integrated African-print side insert.',
      story: '',
      price: 750,
      sizes: SIZES,
      photos: [{ image: 'sideInsertStudio', alt: 'Model in indigo wide-leg jeans with an Ankara side insert' }],
      featured: false,
      isNew: true,
      sortOrder: 3,
      sellingMode: 'preorder',
      leadTime: LEAD_TIME,
      photoNote: 'Shown in Dark Indigo with Zigzag Ankara. Yours is made in the denim and print you choose.',
      denimOptions: ALL_DENIMS,
      printOptions: ALL_PRINTS,
      allowCustomRequests: true,
      readyPieces: [],
    },
  ],
};

export const MAX_QUANTITY_PER_LINE = 10;
export const READY_TIMING = 'Ships in 1–3 days';
