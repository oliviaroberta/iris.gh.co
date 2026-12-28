import type { StructureResolver } from 'sanity/structure'

// Sidebar in the order she'll use it most.
export const structure: StructureResolver = (S) =>
  S.list()
    .title('IRIS')
    .items([
      S.documentTypeListItem('product').title('Styles'),
      S.documentTypeListItem('collection').title('Collections'),
      S.divider(),
      S.documentTypeListItem('ankaraPrint').title('Ankara prints'),
      S.documentTypeListItem('denimColour').title('Denim colours'),
    ])
