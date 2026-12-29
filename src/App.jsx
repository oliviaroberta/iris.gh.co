import { BrowserRouter } from 'react-router-dom';
import ScrollManager from './components/common/ScrollManager';
import { CartProvider } from './context/CartContext';
import { CatalogProvider } from './context/CatalogContext';
import { WishlistProvider } from './context/WishlistContext';
import AppRoutes from './routes/AppRoutes';

function App() {
  return <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><ScrollManager /><CatalogProvider><CartProvider><WishlistProvider><AppRoutes /></WishlistProvider></CartProvider></CatalogProvider></BrowserRouter>;
}

export default App;

