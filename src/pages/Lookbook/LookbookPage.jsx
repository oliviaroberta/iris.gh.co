import { Link } from 'react-router-dom';
import Container from '../../components/common/Container';
import SectionHeading from '../../components/common/SectionHeading';
import lookOhemaa from '../../assets/images/waitlist/IMG_4395-Edit.webp';
import lookOhemaaMovement from '../../assets/images/waitlist/IMG_4448-Edit.webp';
import lookAgyeiwaa from '../../assets/images/waitlist/IMG_4525-Edit.webp';
import lookSideInsert from '../../assets/images/waitlist/IMG_4562-Edit.webp';
import lookRail from '../../assets/images/waitlist/2-Edit.webp';
import lookSidePanel from '../../assets/images/waitlist/3-Edit.webp';

const looks = [
  { src: lookOhemaa, caption: 'Ohemaa, Kente hem', alt: 'Model in light-blue wide-leg jeans with a Kente hem', to: '/shop/ohemaa-wide-leg-jean' },
  { src: lookAgyeiwaa, caption: 'Agyeiwaa, side and pocket accent', alt: 'Model in black wide-leg jeans with an African textile side and pocket accent', to: '/shop/agyeiwaa-wide-leg-jean' },
  { src: lookSideInsert, caption: 'African print side insert', alt: 'Model in indigo wide-leg jeans with an African print side insert', to: '/shop/african-print-side-insert-wide-leg-jean' },
  { src: lookRail, caption: 'In the studio', alt: 'Model beside a rail of IRIS jeans in the studio' },
  { src: lookOhemaaMovement, caption: 'Ohemaa in movement', alt: 'Model mid-step in light-blue jeans with a Kente hem', to: '/shop/ohemaa-wide-leg-jean' },
  { src: lookSidePanel, caption: 'Textile in motion', alt: 'Model in black wide-leg jeans with a Kente side panel' },
];

export default function LookbookPage() {
  return <section className="page-section"><Container>
    <SectionHeading eyebrow="Lookbook" title="Heritage Denim Edition, SS26." description="Six looks from the first IRIS collection." />
    <div className="lookbook-gallery">
      {looks.map((look) => {
        const figure = <figure><img src={look.src} alt={look.alt} loading="lazy" /><figcaption>{look.caption}</figcaption></figure>;
        return look.to ? <Link key={look.caption} to={look.to} className="lookbook-gallery__item">{figure}</Link> : <div key={look.caption} className="lookbook-gallery__item">{figure}</div>;
      })}
    </div>
  </Container></section>;
}
