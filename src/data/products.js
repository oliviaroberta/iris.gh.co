// Built-in catalog with its images, used until Sanity loads (and if it cannot be reached).
// Live data comes from CatalogContext; import from here only where live data is not needed.
import { fallbackCatalog } from './catalog';
import { normaliseCatalog } from './catalogModel';
import ohemaaStudio from '../assets/images/waitlist/IMG_4395-Edit.webp';
import ohemaaMovement from '../assets/images/waitlist/IMG_4448-Edit.webp';
import ohemaaDarkWash from '../assets/images/waitlist/2-Edit.webp';
import agyeiwaaStudio from '../assets/images/waitlist/IMG_4525-Edit.webp';
import agyeiwaaSidePanel from '../assets/images/waitlist/3-Edit.webp';
import sideInsertStudio from '../assets/images/waitlist/IMG_4562-Edit.webp';
import swatchKente from '../assets/images/swatches/kente.webp';
import swatchZigzag from '../assets/images/swatches/zigzag-ankara.webp';

const imageFiles = { ohemaaStudio, ohemaaMovement, ohemaaDarkWash, agyeiwaaStudio, agyeiwaaSidePanel, sideInsertStudio, swatchKente, swatchZigzag };

export const resolveLocalImage = (key) => imageFiles[key];
export const builtInCatalog = normaliseCatalog(fallbackCatalog, resolveLocalImage);
export const products = builtInCatalog.products;
