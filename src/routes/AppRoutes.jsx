import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import WaitlistPage from '../pages/Waitlist/WaitlistPage';
import PrivacyPolicyPage from '../pages/Privacy/PrivacyPolicyPage';
import WishlistPage from '../pages/Wishlist/WishlistPage';
import HomePage from '../pages/Home/HomePage'; import ShopPage from '../pages/Shop/ShopPage'; import ProductPage from '../pages/Product/ProductPage'; import StoryPage from '../pages/Story/StoryPage'; import LookbookPage from '../pages/Lookbook/LookbookPage'; import SizeGuidePage from '../pages/SizeGuide/SizeGuidePage'; import ContactPage from '../pages/Contact/ContactPage'; import CartPage from '../pages/Cart/CartPage'; import NotFoundPage from '../pages/NotFound/NotFoundPage'; import CheckoutPage from '../pages/Checkout/CheckoutPage'; import PolicyPage from '../pages/Policy/PolicyPage';

const prelaunchMode = import.meta.env.VITE_PRELAUNCH_MODE === 'true';

export default function AppRoutes() {
  if (prelaunchMode) {
    return <Routes><Route path="/" element={<WaitlistPage />} /><Route path="/waitlist" element={<WaitlistPage />} /><Route path="/privacy-policy" element={<PrivacyPolicyPage />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
  }

  return <Routes><Route path="/waitlist" element={<WaitlistPage />} /><Route path="/privacy-policy" element={<PrivacyPolicyPage />} /><Route element={<MainLayout />}><Route path="/" element={<HomePage />} /><Route path="/shop" element={<ShopPage />} /><Route path="/shop/:productSlug" element={<ProductPage />} /><Route path="/collections" element={<Navigate to="/shop" replace />} /><Route path="/collections/:collectionSlug" element={<Navigate to="/shop" replace />} /><Route path="/our-story" element={<StoryPage />} /><Route path="/lookbook" element={<LookbookPage />} /><Route path="/size-guide" element={<SizeGuidePage />} /><Route path="/contact" element={<ContactPage />} /><Route path="/cart" element={<CartPage />} /><Route path="/checkout" element={<CheckoutPage />} /><Route path="/shipping-delivery" element={<PolicyPage policy="shipping" />} /><Route path="/returns-exchanges" element={<PolicyPage policy="returns" />} /><Route path="/wishlist" element={<WishlistPage />} /></Route><Route path="*" element={<NotFoundPage />} /></Routes>;
}
