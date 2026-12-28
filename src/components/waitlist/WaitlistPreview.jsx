import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { products } from '../../data/products';
import agyeiwaaPreview from '../../assets/images/waitlist/IMG_4525-Edit.webp';
import ohemaaPreview from '../../assets/images/waitlist/IMG_4395-Edit.webp';
import alternateLookOne from '../../assets/images/waitlist/2-Edit.webp';
import alternateLookTwo from '../../assets/images/waitlist/3-Edit.webp';
import ohemaaDetail from '../../assets/images/waitlist/IMG_4448-Edit.webp';
import agyeiwaaDetail from '../../assets/images/waitlist/IMG_4562-Edit.webp';

// These temporary image arrays can be replaced with the final product photography later.
const previewImages = {
  ohemaa: [ohemaaPreview, alternateLookOne, ohemaaDetail],
  agyeiwaa: [agyeiwaaPreview, alternateLookTwo, agyeiwaaDetail],
};
const previewCopy = {
  ohemaa: { name: 'Ohemaa Wide-Leg Jeans', detail: 'Kente Hem' },
  agyeiwaa: { name: 'Agyeiwaa Wide-Leg Jeans', detail: 'African Print Side & Pocket Details' },
};

export default function WaitlistPreview() {
  const featured = ['ohemaa', 'agyeiwaa'].map((id) => products.find((product) => product.id === id)).filter(Boolean);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const galleryLength = previewImages.ohemaa.length;
  const showGalleryImage = (nextIndex) => setGalleryIndex((nextIndex + galleryLength) % galleryLength);

  useEffect(() => {
    if (galleryPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const interval = window.setInterval(() => setGalleryIndex((current) => (current + 1) % galleryLength), 3000);
    return () => window.clearInterval(interval);
  }, [galleryLength, galleryPaused]);

  return (
    <section className="waitlist-preview" aria-labelledby="preview-title">
      <div className="waitlist-section-heading">
        <p className="waitlist-kicker">Introducing Our First Collection</p>
        <h2 id="preview-title">Heritage Denim Edition</h2>
        <p className="waitlist-season">Drop 1</p>
        <p>A first look at our wide-leg jeans, designed with African print details that bring something special to your everyday style.</p>
      </div>
      <div className="waitlist-preview__grid">
        {featured.map((product) => (
          <article key={product.id}>
            <ProductGallery images={previewImages[product.id]} name={previewCopy[product.id].name} index={galleryIndex} onShow={showGalleryImage} onPause={setGalleryPaused} />
            <h3>{previewCopy[product.id].name}</h3>
            <p>{previewCopy[product.id].detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function ProductGallery({ images, name, index, onShow, onPause }) {
  const touchStart = useRef(null);

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 45) onShow(index + (distance < 0 ? 1 : -1));
    touchStart.current = null;
  };

  return (
    <div
      className="waitlist-preview__image waitlist-preview__image--full waitlist-gallery"
      onMouseEnter={() => onPause(true)}
      onMouseLeave={() => onPause(false)}
      onFocus={() => onPause(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onPause(false); }}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={handleTouchEnd}
    >
      {images.map((image, imageIndex) => (
        <img
          key={image}
          className={imageIndex === index ? 'is-active' : ''}
          src={image}
          alt={imageIndex === index ? `${name}, view ${index + 1} of ${images.length}` : ''}
          aria-hidden={imageIndex === index ? undefined : 'true'}
        />
      ))}
      <button className="waitlist-gallery__arrow waitlist-gallery__arrow--previous" type="button" onClick={() => onShow(index - 1)} aria-label={`Previous ${name} image`}><ChevronLeft aria-hidden="true" /></button>
      <button className="waitlist-gallery__arrow waitlist-gallery__arrow--next" type="button" onClick={() => onShow(index + 1)} aria-label={`Next ${name} image`}><ChevronRight aria-hidden="true" /></button>
      <div className="waitlist-gallery__dots" aria-label={`${name} image selection`}>
        {images.map((image, imageIndex) => <button key={image} type="button" className={imageIndex === index ? 'is-active' : ''} onClick={() => onShow(imageIndex)} aria-label={`Show ${name} image ${imageIndex + 1}`} aria-current={imageIndex === index ? 'true' : undefined} />)}
      </div>
      <span className="sr-only" aria-live="polite">Showing image {index + 1} of {images.length}</span>
    </div>
  );
}
