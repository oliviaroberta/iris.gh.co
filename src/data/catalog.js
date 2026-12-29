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
      description: 'The Heritage Denim Edition is where IRIS begins.\n\nCreated for SS26, the collection explores what happens when contemporary women’s denim meets the visual language of African textiles. Rather than treating culture as decoration, we use it as a design element, placing it thoughtfully into hems, side panels and details that become part of the garment’s identity.',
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
      description: 'Light-blue wide-leg denim finished with a vibrant Kente hem. A confident meeting of contemporary silhouette and Ghanaian heritage.',
      story: 'A celebration of elegance, reimagined.\n\nOhemaa introduces a distinctive Kente finish to the hem, creating a subtle meeting point between contemporary denim and Ghanaian heritage.\n\nThe structured wide-leg silhouette keeps the piece effortlessly modern, while the carefully selected Kente detail adds character, colour and cultural depth.\n\nIt is a statement in restraint — familiar, but unexpected.\n\nOhemaa. Made with heritage. Designed for today.',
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
      readyPieces: [],
    },
    {
      id: 'agyeiwaa',
      slug: 'agyeiwaa-wide-leg-jean',
      name: 'Agyeiwaa Wide Leg Jean',
      subtitle: 'Side & Pocket Accent',
      collection: 'heritage-denim-edition',
      description: 'A refined wide-leg jean with a distinctive African textile accent through the side and pocket. Minimal in mood, distinctive in detail.',
      story: 'Where the detail makes the difference.\n\nAgyeiwaa is defined by its considered contrast — a distinctive African textile accent tracing the side and pocket of the piece.\n\nDesigned to be noticed without overwhelming the silhouette, the detail creates a refined visual rhythm that transforms an everyday essential into something unmistakably IRIS.\n\nIt is the kind of detail you discover at first glance, then appreciate even more closely.\n\nAgyeiwaa. Distinctive by design.',
      price: 750,
      sizes: SIZES,
      photos: [
        { image: 'agyeiwaaStudio', alt: 'Model in black wide-leg jeans with an Ankara side stripe and pocket' },
        { image: 'sideInsertStudio', alt: 'Model with arm raised in mid-blue jeans with an Ankara side accent' },
        { image: 'agyeiwaaSidePanel', alt: 'Model in black wide-leg jeans with a Kente side panel' },
      ],
      featured: true,
      isNew: true,
      sortOrder: 2,
      sellingMode: 'preorder',
      leadTime: LEAD_TIME,
      photoNote: 'Shown in Black and Mid Blue with Zigzag Ankara. Yours is made in the denim and print you choose.',
      denimOptions: ALL_DENIMS,
      printOptions: ALL_PRINTS,
      readyPieces: [],
    },
  ],
};

export const MAX_QUANTITY_PER_LINE = 10;
export const READY_TIMING = 'Ships in 1–3 days';
