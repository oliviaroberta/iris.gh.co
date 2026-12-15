// Prices, sizes and stock that the payment server trusts.
// The storefront reads these too, so a price only ever lives in one place.
// No image imports here: this file also runs on the server.
// Prices are temporary placeholders pending client confirmation.
// Sanity will replace this file once products are managed there.

export const catalog = {
  'ohemaa-wide-leg-jean': {
    name: 'Ohemaa Wide Leg Jean',
    price: 750,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    inStock: true,
  },
  'agyeiwaa-wide-leg-jean': {
    name: 'Agyeiwaa Wide Leg Jean',
    price: 750,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    inStock: true,
  },
  'african-print-side-insert-wide-leg-jean': {
    name: 'African Print Side-Insert Wide Leg Jean',
    price: 750,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    inStock: true,
  },
};

export const MAX_QUANTITY_PER_LINE = 10;
