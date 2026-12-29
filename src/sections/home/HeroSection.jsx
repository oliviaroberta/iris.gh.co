import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import Container from '../../components/common/Container';
import campaignOneDesktop from '../../assets/images/home/campaign-1-desktop.webp';
import campaignTwoDesktop from '../../assets/images/home/campaign-2-desktop.webp';
import campaignThreeDesktop from '../../assets/images/home/campaign-3-desktop.webp';
import campaignOneMobile from '../../assets/images/home/campaign-1-mobile.webp';
import campaignTwoMobile from '../../assets/images/home/campaign-2-mobile.webp';
import campaignThreeMobile from '../../assets/images/home/campaign-3-mobile.webp';

const campaignImages = [
  { desktop: campaignOneDesktop, mobile: campaignOneMobile, alt: 'Three women laughing with IRIS shopping bags, wearing IRIS jeans' },
  { desktop: campaignTwoDesktop, mobile: campaignTwoMobile, alt: 'Model seated beside a rail of IRIS jeans, wearing light-blue jeans with a Kente hem' },
  { desktop: campaignThreeDesktop, mobile: campaignThreeMobile, alt: 'Three women wearing IRIS wide-leg jeans with African textile side panels' },
];

export default function HeroSection() {
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const interval = window.setInterval(() => {
      setActiveImage((currentImage) => (currentImage + 1) % campaignImages.length);
    }, 6500);

    return () => window.clearInterval(interval);
  }, []);

  const currentImage = campaignImages[activeImage];

  return (
    <section className="hero-section" style={{ '--hero-image': `url("${currentImage.desktop}")` }}>
      {campaignImages.map((image, index) => (
        <picture key={image.desktop}>
          <source media="(max-width: 700px)" srcSet={image.mobile} />
          <img
            className={`hero-section__media${index === activeImage ? ' hero-section__media--active' : ''}`}
            src={image.desktop}
            alt={index === activeImage ? image.alt : ''}
            aria-hidden={index !== activeImage}
            fetchPriority={index === 0 ? 'high' : 'auto'}
          />
        </picture>
      ))}
      <div className="hero-section__overlay" />

      <Container>
        <div className="hero-section__content">
          <p className="eyebrow">SS26 - Heritage Denim Edition</p>

          <h1>
            <span className="hero-section__title-emphasis">Denim, reimagined</span>
            <span className="hero-section__title-secondary">through culture.</span>
          </h1>

          <p className="hero-section__intro">Discover IRIS, a contemporary women’s denim brand with an unmistakably African soul.</p>

          <Button to="/shop">Discover the collection</Button>
        </div>
      </Container>
    </section>
  );
}
