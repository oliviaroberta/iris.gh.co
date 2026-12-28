// One shape for the catalog, whether it came from Sanity or the built-in fallback.
// Shared by the website and the payment server, so both agree on prices and availability.

import { MAX_QUANTITY_PER_LINE, READY_TIMING } from './catalog.js';

export const SANITY_API_VERSION = '2025-02-19';

export const CATALOG_QUERY = `{
  "collections": *[_type == "collection" && defined(slug.current)] | order(sortOrder asc) {
    "slug": slug.current, title, season, description, "image": coverImage.asset->url, "imageAlt": coverImage.alt
  },
  "denimColours": *[_type == "denimColour"] | order(sortOrder asc) {
    "id": _id, name, "hex": swatchColour, "image": swatchImage.asset->url, available
  },
  "ankaraPrints": *[_type == "ankaraPrint"] | order(sortOrder asc) {
    "id": _id, name, description, "image": swatchImage.asset->url, available
  },
  "products": *[_type == "product" && hidden != true && defined(slug.current)] | order(sortOrder asc) {
    "id": _id, "slug": slug.current, name, subtitle, description, story, details, price, sizes,
    featured, isNew, sortOrder, sellingMode, leadTime, photoNote, allowCustomRequests,
    "collection": collection->slug.current,
    "photos": photos[]{ "image": asset->url, alt },
    "denimOptions": denimOptions[]._ref,
    "printOptions": printOptions[]._ref,
    "readyPieces": readyPieces[]{
      "key": _key, "denim": denim._ref, "print": print._ref, price,
      "photos": photos[]{ "image": asset->url, alt },
      "stock": stock[]{ "key": _key, size, quantity }
    }
  }
}`;

const asArray = (value) => (Array.isArray(value) ? value : []);
const isSanityImage = (url) => typeof url === 'string' && url.startsWith('https://cdn.sanity.io/');

// Sanity images are resized on the fly; built-in images are resolved by key.
function imageResolver(resolveKey) {
  return (value, width = 1400) => {
    if (!value) return null;
    if (isSanityImage(value)) return `${value}?w=${width}&auto=format&q=80&fit=max`;
    return resolveKey ? resolveKey(value) || null : value;
  };
}

export function normaliseCatalog(raw, resolveKey) {
  const image = imageResolver(resolveKey);
  const denimColours = asArray(raw?.denimColours)
    .filter((item) => item?.id && item?.name)
    .map((item) => ({ id: item.id, name: item.name, hex: item.hex || '#999999', image: image(item.image, 160), available: item.available !== false }));
  const ankaraPrints = asArray(raw?.ankaraPrints)
    .filter((item) => item?.id && item?.name)
    .map((item) => ({ id: item.id, name: item.name, description: item.description || '', image: image(item.image, 320), available: item.available !== false }));
  const denimById = new Map(denimColours.map((item) => [item.id, item]));
  const printById = new Map(ankaraPrints.map((item) => [item.id, item]));

  const collections = asArray(raw?.collections).filter((item) => item?.slug).map((item) => ({
    id: item.slug,
    slug: item.slug,
    name: item.title,
    title: item.title,
    season: item.season || '',
    description: item.description || '',
    image: image(item.image),
    imageAlt: item.imageAlt || item.title,
    featured: item.featured !== false,
  }));

  const products = asArray(raw?.products).filter((item) => item?.slug && item?.name && Number(item.price) > 0).map((item) => {
    const photos = asArray(item.photos).filter((photo) => photo?.image);
    const images = photos.map((photo) => image(photo.image)).filter(Boolean);
    const imageAlts = photos.map((photo) => photo.alt || item.name);
    const sellingMode = ['preorder', 'ready', 'both'].includes(item.sellingMode) ? item.sellingMode : 'preorder';
    const sizes = asArray(item.sizes).filter(Boolean);
    const price = Number(item.price);

    const denimOptions = asArray(item.denimOptions).map((id) => denimById.get(id)).filter((option) => option?.available);
    const printOptions = asArray(item.printOptions).map((id) => printById.get(id)).filter((option) => option?.available);
    const canPreorder = sellingMode !== 'ready' && denimOptions.length > 0 && printOptions.length > 0 && sizes.length > 0;

    const readyPieces = sellingMode === 'preorder' ? [] : asArray(item.readyPieces).map((piece) => {
      const denim = denimById.get(piece?.denim);
      const print = printById.get(piece?.print);
      if (!piece?.key || !denim || !print) return null;
      const stock = {};
      const stockKeys = {};
      for (const entry of asArray(piece.stock)) {
        if (!entry?.size) continue;
        stock[entry.size] = (stock[entry.size] || 0) + Math.max(0, Math.floor(Number(entry.quantity) || 0));
        if (entry.key && !stockKeys[entry.size]) stockKeys[entry.size] = entry.key;
      }
      const piecePhotos = asArray(piece.photos).filter((photo) => photo?.image);
      return {
        key: piece.key,
        denim,
        print,
        label: `${denim.name} · ${print.name}`,
        price: Number(piece.price) > 0 ? Number(piece.price) : price,
        images: piecePhotos.length ? piecePhotos.map((photo) => image(photo.image)) : images,
        imageAlts: piecePhotos.length ? piecePhotos.map((photo) => photo.alt || item.name) : imageAlts,
        stock,
        stockKeys,
        inStock: Object.values(stock).some((quantity) => quantity > 0),
      };
    }).filter(Boolean);

    const hasReadyStock = readyPieces.some((piece) => piece.inStock);
    return {
      id: item.id || item.slug,
      slug: item.slug,
      name: item.name,
      subtitle: item.subtitle || '',
      category: 'Jeans',
      collection: item.collection || '',
      description: item.description || '',
      story: item.story || '',
      details: asArray(item.details),
      price,
      sizes,
      images,
      imageAlts,
      featured: Boolean(item.featured),
      isNew: item.isNew !== false,
      sortOrder: Number(item.sortOrder) || 0,
      sellingMode,
      leadTime: item.leadTime || 'Ready in 1–2 weeks',
      photoNote: item.photoNote || '',
      allowCustomRequests: item.allowCustomRequests !== false,
      denimOptions,
      printOptions,
      canPreorder,
      readyPieces,
      hasReadyStock,
      inStock: canPreorder || hasReadyStock,
    };
  }).filter((product) => product.images.length);

  return { products, collections, denimColours, ankaraPrints };
}

export function lineId(line) {
  return line.type === 'ready'
    ? `ready::${line.slug}::${line.piece}::${line.size}`
    : `pre::${line.slug}::${line.denim}::${line.print}::${line.size}`;
}

// Checks one bag line against the catalog. Returns { ok, ...details } or { ok: false, error }.
export function resolveLine(catalog, line) {
  const product = catalog.products.find((item) => item.slug === line?.slug);
  if (!product) return { ok: false, code: 'UNKNOWN_PRODUCT', error: 'One of the pieces in your bag is no longer available.' };
  const quantity = Number.parseInt(line.quantity, 10);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_LINE) {
    return { ok: false, error: `You can order between 1 and ${MAX_QUANTITY_PER_LINE} of each piece.` };
  }

  if (line.type === 'ready') {
    const piece = product.readyPieces.find((item) => item.key === line.piece);
    if (!piece) return { ok: false, code: 'UNKNOWN_PIECE', error: `That ${product.name} is no longer available.` };
    const available = piece.stock[line.size] || 0;
    if (available < 1) return { ok: false, code: 'SOLD_OUT', error: `${product.name} (${piece.label}) in size ${line.size} has just sold out.` };
    return {
      ok: true, type: 'ready', product, piece, size: line.size, quantity, available,
      unitPrice: piece.price, label: piece.label, image: piece.images[0], timing: READY_TIMING,
      id: lineId(line), line: { type: 'ready', slug: product.slug, piece: piece.key, size: line.size, quantity },
    };
  }

  if (line.type !== 'preorder') return { ok: false, error: 'Unknown item type.' };
  if (!product.canPreorder) return { ok: false, code: 'PREORDER_CLOSED', error: `${product.name} is not open for pre-order right now.` };
  if (!product.sizes.includes(line.size)) return { ok: false, code: 'INVALID_SIZE', error: `Size ${line.size || '?'} is not available for ${product.name}.` };
  const denim = product.denimOptions.find((item) => item.id === line.denim);
  const print = product.printOptions.find((item) => item.id === line.print);
  if (!denim) return { ok: false, code: 'OPTION_UNAVAILABLE', error: `That denim colour is no longer available for ${product.name}.` };
  if (!print) return { ok: false, code: 'OPTION_UNAVAILABLE', error: `That Ankara print is no longer available for ${product.name}.` };
  return {
    ok: true, type: 'preorder', product, denim, print, size: line.size, quantity,
    unitPrice: product.price, label: `${denim.name} · ${print.name}`, image: product.images[0], timing: product.leadTime,
    id: lineId(line), line: { type: 'preorder', slug: product.slug, denim: denim.id, print: print.id, size: line.size, quantity },
  };
}

// A short line for the order record, e.g. "2 × Ohemaa Wide Leg Jean · Dark Indigo · Kente · M (Pre-order)".
export function describeResolvedLine(resolved) {
  return `${resolved.quantity} × ${resolved.product.name} · ${resolved.label} · ${resolved.size} (${resolved.type === 'ready' ? 'Ready to wear' : 'Pre-order'})`;
}
