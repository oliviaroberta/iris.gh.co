import Button from '../../components/common/Button';
import SectionHeading from '../../components/common/SectionHeading';
import storyImage from '../../assets/images/waitlist/2-Edit.webp';

export default function StoryPreview() { return <section className="home-story-preview"><div className="home-story-preview__grid"><img className="home-story-preview__image" src={storyImage} alt="Model beside a rail of IRIS Heritage Denim Edition jeans" /><div className="home-story-preview__copy"><SectionHeading eyebrow="Our Story" title="Contemporary denim. Rooted in culture." /><div className="home-story-preview__body"><p>IRIS is a contemporary women’s denim brand rooted in African culture. We reimagine everyday denim through modern silhouettes, thoughtful craftsmanship and unexpected African textile details.</p><p>Designed for women who want to express confidence, identity and style without compromise.</p></div><Button to="/our-story">Learn More About Us</Button></div></div></section>; }
 