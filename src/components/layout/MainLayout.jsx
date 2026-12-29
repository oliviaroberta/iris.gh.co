import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from './AnnouncementBar';
import Header from './Header';
import ShopFooter from './ShopFooter';

export default function MainLayout() {
  const { pathname, hash } = useLocation();

  // New page: start at the top, or at the section named in the link (e.g. /our-story#philosophy).
  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  const isHomePage = pathname === '/';
  const isShopPage = pathname === '/shop';

  return <div className={`site-shell${isShopPage ? ' site-shell--shop' : ''}`}><AnnouncementBar /><div className="site-content"><Header overlay={isHomePage} /><main><Outlet /></main></div><ShopFooter /></div>;
}

