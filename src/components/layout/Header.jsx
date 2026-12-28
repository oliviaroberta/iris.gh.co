import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { primaryNavigation } from '../../data/navigation';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { useScrollDirection } from '../../hooks/useScrollDirection';
import logoFull from '../../assets/images/branding/iris-logo-primary.webp';
import MobileMenu from './MobileMenu';
import WishlistDrawer from '../product/WishlistDrawer';

export default function Header({ overlay = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const wishlistButtonRef = useRef(null);
  const closeMenu = useCallback(() => {
    menuButtonRef.current?.focus();
    setMenuOpen(false);
  }, []);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);
  const { direction, isPastTop } = useScrollDirection();
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  useEffect(() => { if (!menuOpen) return undefined; const closeOnEscape = (event) => { if (event.key === 'Escape') closeMenu(); }; window.addEventListener('keydown', closeOnEscape); return () => window.removeEventListener('keydown', closeOnEscape); }, [menuOpen, closeMenu]);
  useEffect(() => { document.body.classList.toggle('mobile-menu-open', menuOpen); return () => document.body.classList.remove('mobile-menu-open'); }, [menuOpen, closeMenu]);
  const classes = `site-header${overlay ? ' site-header--overlay' : ''}${isPastTop ? ' site-header--compact' : ''}${menuOpen ? ' site-header--menu-open' : ''}${direction === 'down' && isPastTop && !menuOpen ? ' site-header--hidden' : ''}`;
  return <header className={classes}>
    <div className="container site-header__inner">
      <Link className="site-header__brand" to="/" aria-label="IRIS home"><img src={logoFull} alt="IRIS rooted in culture" /></Link>
      <nav className="desktop-nav" aria-label="Primary navigation">{primaryNavigation.map((link) => <NavLink key={link.to} to={link.to} end={link.to === '/'}>{link.label}</NavLink>)}</nav>
      <div className="site-header__actions"><Link className="icon-button icon-button--search" to="/shop" aria-label="Search products"><Search /></Link><button ref={wishlistButtonRef} className="icon-button wishlist-button" type="button" aria-label={`Wishlist, ${wishlistCount} saved ${wishlistCount === 1 ? 'piece' : 'pieces'}`} aria-haspopup="dialog" onClick={() => setWishlistOpen(true)}><Heart /><span>{wishlistCount}</span></button><Link className="icon-button cart-button" to="/cart" aria-label={`Cart, ${itemCount} items`}><ShoppingBag /><span>{itemCount}</span></Link><button ref={menuButtonRef} aria-controls="mobile-navigation" className="icon-button mobile-menu-button" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => menuOpen ? closeMenu() : setMenuOpen(true)}>{menuOpen ? <X /> : <Menu />}</button></div>
      <MobileMenu isOpen={menuOpen} links={primaryNavigation} onClose={closeMenu} />
    </div>
    <WishlistDrawer open={wishlistOpen} onClose={closeWishlist} triggerRef={wishlistButtonRef} />
  </header>;
}

