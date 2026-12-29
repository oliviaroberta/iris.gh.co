import { Outlet, useLocation } from 'react-router-dom';
import AnnouncementBar from './AnnouncementBar';
import Header from './Header';
import ShopFooter from './ShopFooter';

export default function MainLayout() {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const isShopPage = pathname === '/shop';

  return <div className={`site-shell${isShopPage ? ' site-shell--shop' : ''}`}><AnnouncementBar /><div className="site-content"><Header overlay={isHomePage} /><main><Outlet /></main></div><ShopFooter /></div>;
}

