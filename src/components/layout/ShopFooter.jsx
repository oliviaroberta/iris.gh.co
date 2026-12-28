import { Link } from 'react-router-dom';
import { ArrowUp, Camera, Music2 } from 'lucide-react';
import Container from '../common/Container';
import { footerNavigation } from '../../data/navigation';
import { brand } from '../../data/brand';
import logo from '../../assets/images/branding/iris-logo-primary.webp';

const Facebook = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 22v-9h3l.5-4H14V7c0-1 .3-2 2-2h2V1h-3c-4 0-6 2-6 6v2H6v4h3v9z" /></svg>;
const socialIcons = { Instagram: Camera, Facebook, TikTok: Music2 };
const exploreLinks = [
  { label: 'Shop All', to: '/shop' },
  { label: 'Our Story', to: '/our-story' },
  { label: 'Lookbook', to: '/lookbook' },
  { label: 'Contact', to: '/contact' },
];
const customerCare = footerNavigation.find((group) => group.title === 'Customer Care')?.links || [];

export default function ShopFooter() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="shop-footer">
      <Container className="shop-footer__main">
        <div className="shop-footer__brand">
          <Link to="/" aria-label="IRIS home"><img className="shop-footer__logo" src={logo} alt="IRIS rooted in culture" /></Link>
          <p>{brand.tagline}</p>
          <a className="shop-footer__email" href={`mailto:${brand.email}`}>{brand.email}</a>
        </div>

        <nav className="shop-footer__column" aria-label="Explore">
          <h2>Explore</h2>
          {exploreLinks.map((link) => <Link key={link.label} to={link.to}>{link.label}</Link>)}
        </nav>

        <nav className="shop-footer__column" aria-label="Customer care">
          <h2>Customer Care</h2>
          {customerCare.map((link) => <Link key={link.label} to={link.to}>{link.label}</Link>)}
        </nav>

        <div className="shop-footer__column shop-footer__connect">
          <h2>Connect</h2>
          {brand.socialLinks.map((social) => {
            const Icon = socialIcons[social.label];
            const content = <>{Icon && <Icon size={17} aria-hidden="true" />}<span>{social.label}</span></>;
            return social.href && social.href !== '#'
              ? <a key={social.label} href={social.href}>{content}</a>
              : <span className="shop-footer__social-label" key={social.label}>{content}</span>;
          })}
          <span className="shop-footer__location">{brand.location}</span>
        </div>
      </Container>

      <Container className="shop-footer__rule" />
      <Container className="shop-footer__bottom">
        <nav aria-label="Legal"><Link to="/privacy-policy">Privacy Policy</Link></nav>
        <span>&copy; 2026 {brand.name}. All rights reserved.</span>
        <button type="button" onClick={scrollToTop}>Back to top <ArrowUp aria-hidden="true" size={14} /></button>
      </Container>
    </footer>
  );
}
